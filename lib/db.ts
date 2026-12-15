import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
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
  globalForDb.__invoiceDb = db;
  return db;
}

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

export function peekNextInvoiceNumber(): string {
  return formatInvoiceNumber(Number(getSetting("next_number") ?? "1"));
}

export function createInvoice(input: InvoiceInput): Invoice {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const next = Number(getSetting("next_number") ?? "1");
    const invoice: Invoice = {
      ...input,
      id: randomUUID(),
      number: formatInvoiceNumber(next),
      createdAt: new Date().toISOString(),
    };
    db.prepare("INSERT INTO invoices (id, number, data, created_at) VALUES (?, ?, ?, ?)").run(
      invoice.id,
      invoice.number,
      JSON.stringify(invoice),
      invoice.createdAt,
    );
    setSetting("next_number", String(next + 1));
    setSetting("last_from", JSON.stringify(input.from));
    db.exec("COMMIT");
    return invoice;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function updateInvoice(id: string, input: InvoiceInput): Invoice | null {
  const existing = getInvoice(id);
  if (!existing) return null;
  const invoice: Invoice = { ...input, id, number: existing.number, createdAt: existing.createdAt };
  getDb().prepare("UPDATE invoices SET data = ? WHERE id = ?").run(JSON.stringify(invoice), id);
  setSetting("last_from", JSON.stringify(input.from));
  return invoice;
}

export function getInvoice(id: string): Invoice | null {
  const row = getDb().prepare("SELECT data FROM invoices WHERE id = ?").get(id) as
    | { data: string }
    | undefined;
  return row ? (JSON.parse(row.data) as Invoice) : null;
}

export function listInvoices(limit = 20): InvoiceSummary[] {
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
