import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import type { Invoice, InvoiceInput, InvoiceSummary, Party } from "./types";
import { computeTotals } from "./totals";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.INVOICE_DB_PATH ?? path.join(DATA_DIR, "invoices.db");

const globalForDb = globalThis as unknown as { __invoiceDb?: DatabaseSync };

function getDb(): DatabaseSync {
  if (globalForDb.__invoiceDb) return globalForDb.__invoiceDb;
  mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      number TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  // Share links: an unguessable token per invoice, added to older databases and backfilled.
  const columns = db.prepare("PRAGMA table_info(invoices)").all() as { name: string }[];
  if (!columns.some((c) => c.name === "share_token")) {
    db.exec("ALTER TABLE invoices ADD COLUMN share_token TEXT");
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS invoices_share_token ON invoices (share_token)");
  const missing = db.prepare("SELECT id FROM invoices WHERE share_token IS NULL").all() as { id: string }[];
  const setToken = db.prepare("UPDATE invoices SET share_token = ? WHERE id = ?");
  for (const { id } of missing) setToken.run(newShareToken(), id);
  globalForDb.__invoiceDb = db;
  return db;
}

const newShareToken = () => randomBytes(18).toString("base64url");

function getSetting(key: string): string | undefined {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row?.value;
}

function setSetting(key: string, value: string) {
  getDb()
    .prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .run(key, value);
}

const formatInvoiceNumber = (n: number) => `INV-${String(n).padStart(4, "0")}`;

export class DuplicateInvoiceNumberError extends Error {
  constructor(number: string) {
    super(`Invoice number ${number} is already used by another invoice.`);
  }
}

function assertNumberFree(number: string, exceptId?: string) {
  const row = getDb()
    .prepare("SELECT id FROM invoices WHERE number = ? COLLATE NOCASE AND id IS NOT ?")
    .get(number, exceptId ?? null);
  if (row) throw new DuplicateInvoiceNumberError(number);
}

/** Moves the sequence past a typed number such as INV-0007, so the next suggestion is INV-0008. Never moves it back. */
function advanceSequencePast(number: string) {
  const digits = /(\d+)$/.exec(number)?.[1];
  const next = Number(getSetting("next_number") ?? "1");
  if (digits && Number(digits) + 1 > next) setSetting("next_number", String(Number(digits) + 1));
}

function inTransaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function peekNextInvoiceNumber(): string {
  return formatInvoiceNumber(Number(getSetting("next_number") ?? "1"));
}

export function createInvoice(input: InvoiceInput): Invoice {
  return inTransaction(() => {
    const number = input.number || peekNextInvoiceNumber();
    assertNumberFree(number);
    const invoice: Invoice = { ...input, number, id: randomUUID(), createdAt: new Date().toISOString() };
    getDb()
      .prepare("INSERT INTO invoices (id, number, data, created_at, share_token) VALUES (?, ?, ?, ?, ?)")
      .run(invoice.id, invoice.number, JSON.stringify(invoice), invoice.createdAt, newShareToken());
    advanceSequencePast(number);
    setSetting("last_from", JSON.stringify(input.from));
    return invoice;
  });
}

export function updateInvoice(id: string, input: InvoiceInput): Invoice | null {
  return inTransaction(() => {
    const existing = getInvoice(id);
    if (!existing) return null;
    const number = input.number || existing.number;
    assertNumberFree(number, id);
    const invoice: Invoice = { ...input, number, id, createdAt: existing.createdAt };
    getDb()
      .prepare("UPDATE invoices SET number = ?, data = ? WHERE id = ?")
      .run(invoice.number, JSON.stringify(invoice), id);
    advanceSequencePast(number);
    setSetting("last_from", JSON.stringify(input.from));
    return invoice;
  });
}

export function getInvoice(id: string): Invoice | null {
  const row = getDb().prepare("SELECT data FROM invoices WHERE id = ?").get(id) as
    | { data: string }
    | undefined;
  return row ? (JSON.parse(row.data) as Invoice) : null;
}

/** Newest first; all of them when no limit is given. */
/** The secret token for an invoice's public, read-only share link. */
export function getShareToken(id: string): string | null {
  const row = getDb().prepare("SELECT share_token FROM invoices WHERE id = ?").get(id) as
    | { share_token: string }
    | undefined;
  return row?.share_token ?? null;
}

export function getInvoiceByShareToken(token: string): Invoice | null {
  const row = getDb().prepare("SELECT data FROM invoices WHERE share_token = ?").get(token) as
    | { data: string }
    | undefined;
  return row ? (JSON.parse(row.data) as Invoice) : null;
}

export function listInvoices(limit = -1): InvoiceSummary[] {
  const rows = getDb()
    .prepare("SELECT data FROM invoices ORDER BY created_at DESC LIMIT ?")
    .all(limit) as { data: string }[];
  return rows.map(({ data }) => {
    const inv = JSON.parse(data) as Invoice;
    return {
      id: inv.id,
      number: inv.number,
      client: inv.to.businessName,
      total: computeTotals(inv.items, inv.taxRate).total,
      currency: inv.currency,
      issueDate: inv.issueDate,
    };
  });
}

export function getLastFrom(): Party | null {
  const raw = getSetting("last_from");
  return raw ? (JSON.parse(raw) as Party) : null;
}
