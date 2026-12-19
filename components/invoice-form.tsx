"use client";

import { useMemo, useReducer, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Copy, FileText, Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LineItems, type FormItem } from "@/components/line-items";
import { PartyFields } from "@/components/party-fields";
import { TotalsPanel } from "@/components/totals-panel";
import { formatDate, formatMoney } from "@/lib/format";
import { computeTotals } from "@/lib/totals";
import { CURRENCIES, emptyParty, type Invoice, type InvoiceInput, type InvoiceSummary, type Party } from "@/lib/types";

type State = {
  number: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  from: Party;
  to: Party;
  items: FormItem[];
  taxEnabled: boolean;
  taxRate: string;
  notes: string;
  focusId: string | null;
};

type Action =
  | { type: "set"; field: "number" | "issueDate" | "dueDate" | "currency" | "notes" | "taxRate"; value: string }
  | { type: "taxEnabled"; value: boolean }
  | { type: "party"; who: "from" | "to"; field: keyof Party; value: string }
  | { type: "item"; id: string; patch: Partial<FormItem> }
  | { type: "addItem" }
  | { type: "removeItem"; id: string };

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()));
const blankItem = (): FormItem => ({ id: newId(), date: "", description: "", unitType: "qty", quantity: "1", rate: "" });

const toIsoDate = (d: Date) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "set":
      return { ...state, [action.field]: action.value };
    case "taxEnabled":
      return { ...state, taxEnabled: action.value };
    case "party":
      return { ...state, [action.who]: { ...state[action.who], [action.field]: action.value } };
    case "item":
      return {
        ...state,
        items: state.items.map((i) => (i.id === action.id ? { ...blankItem(), ...i, ...action.patch, id: i.id } : i)),
      };
    case "addItem": {
      const item = blankItem();
      return { ...state, items: [...state.items, item], focusId: item.id };
    }
    case "removeItem":
      return { ...state, items: state.items.filter((i) => i.id !== action.id) };
  }
}

function initState(init: {
  invoice: Invoice | null;
  template: Invoice | null;
  lastFrom: Party | null;
  nextNumber: string;
}): State {
  const fresh = newInvoiceState(init.lastFrom, init.nextNumber);
  const inv = init.invoice ?? init.template;
  if (inv) {
    // Editing keeps the invoice's own number and dates; duplicating takes new ones and fresh line ids.
    const copy = !init.invoice;
    return {
      number: copy ? fresh.number : inv.number,
      issueDate: copy ? fresh.issueDate : inv.issueDate,
      dueDate: copy ? fresh.dueDate : inv.dueDate,
      currency: inv.currency,
      from: { ...emptyParty(), ...inv.from },
      to: { ...emptyParty(), ...inv.to },
      items: inv.items.map((i) => ({
        id: copy ? newId() : i.id,
        date: i.date ?? "",
        description: i.description ?? "",
        unitType: i.unitType ?? "qty",
        quantity: String(i.quantity ?? ""),
        rate: String(i.rate ?? ""),
      })),
      taxEnabled: inv.taxRate !== null,
      taxRate: inv.taxRate !== null ? String(inv.taxRate) : "10",
      notes: inv.notes ?? "",
      focusId: null,
    };
  }
  return fresh;
}

function newInvoiceState(lastFrom: Party | null, nextNumber: string): State {
  const today = new Date();
  const due = new Date(today);
  due.setDate(due.getDate() + 14);
  return {
    number: nextNumber,
    issueDate: toIsoDate(today),
    dueDate: toIsoDate(due),
    currency: "NZD",
    from: { ...emptyParty(), ...lastFrom },
    to: emptyParty(),
    items: [blankItem()],
    taxEnabled: false,
    taxRate: "10",
    notes: "",
    focusId: null,
  };
}

type Props = {
  invoice: Invoice | null;
  /** Invoice to copy into a new one (Duplicate). */
  template?: Invoice | null;
  lastFrom: Party | null;
  nextNumber: string;
  recent: InvoiceSummary[];
};

export function InvoiceForm({ invoice, template = null, lastFrom, nextNumber, recent }: Props) {
  const router = useRouter();
  const [state, dispatch] = useReducer(reducer, { invoice, template, lastFrom, nextNumber }, initState);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const taxRate = state.taxEnabled ? Number(state.taxRate) || 0 : null;
  const numericItems = useMemo(
    () => state.items.map((i) => ({ ...i, quantity: Number(i.quantity) || 0, rate: Number(i.rate) || 0 })),
    [state.items],
  );
  const totals = computeTotals(numericItems, taxRate);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const items = numericItems.filter((i) => i.description.trim() || i.rate !== 0 || i.date);
    if (!state.number.trim()) return setError("Please enter an invoice number.");
    if (!state.to.businessName.trim()) return setError("Please enter the client's business name (Bill To).");
    if (items.length === 0) return setError("Add at least one line item with a description or rate.");

    const payload: InvoiceInput = {
      number: state.number.trim(),
      issueDate: state.issueDate,
      dueDate: state.dueDate,
      currency: state.currency,
      from: state.from,
      to: state.to,
      items: items.map((i) => (i.unitType === "none" ? { ...i, quantity: 0 } : i)),
      taxRate,
      notes: state.notes,
    };

    setSubmitting(true);
    try {
      const res = await fetch(invoice ? `/api/invoices/${invoice.id}` : "/api/invoices", {
        method: invoice ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save the invoice.");
      router.push(`/invoice/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the invoice.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6" noValidate>
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div className="grid gap-1.5">
            <Label htmlFor="number">Invoice #</Label>
            <Input
              id="number"
              value={state.number}
              required
              maxLength={50}
              autoComplete="off"
              className="tabular-nums"
              onChange={(e) => dispatch({ type: "set", field: "number", value: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="issueDate">Issue date</Label>
            <Input
              id="issueDate"
              type="date"
              value={state.issueDate}
              required
              onChange={(e) => dispatch({ type: "set", field: "issueDate", value: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="dueDate">Due date</Label>
            <Input
              id="dueDate"
              type="date"
              value={state.dueDate}
              onChange={(e) => dispatch({ type: "set", field: "dueDate", value: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>Currency</Label>
            <Select
              value={state.currency}
              onValueChange={(v) => v && dispatch({ type: "set", field: "currency", value: v as string })}
            >
              <SelectTrigger aria-label="Currency" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <PartyFields
          idPrefix="from"
          title="From"
          description="Your details, all optional. Remembered for next time."
          value={state.from}
          onChange={(field, value) => dispatch({ type: "party", who: "from", field, value })}
        />
        <PartyFields
          idPrefix="to"
          title="Bill to"
          description="Who this invoice is for."
          value={state.to}
          requireName
          onChange={(field, value) => dispatch({ type: "party", who: "to", field, value })}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Items</CardTitle>
          <CardDescription>
            Date is optional. Choose Hrs or Qty to multiply by the rate, or — for a flat amount. Press Enter on the last line to add another.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <LineItems
            items={state.items}
            currency={state.currency}
            focusId={state.focusId}
            onChange={(id, patch) => dispatch({ type: "item", id, patch })}
            onAdd={() => dispatch({ type: "addItem" })}
            onRemove={(id) => dispatch({ type: "removeItem", id })}
          />
          <TotalsPanel
            currency={state.currency}
            {...totals}
            taxEnabled={state.taxEnabled}
            taxRate={state.taxRate}
            onTaxEnabledChange={(value) => dispatch({ type: "taxEnabled", value })}
            onTaxRateChange={(value) => dispatch({ type: "set", field: "taxRate", value })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
          <CardDescription>Payment terms, bank details, or a thank-you note. Optional.</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            aria-label="Notes"
            rows={3}
            placeholder="e.g. Payment due within 14 days. Bank: ..."
            value={state.notes}
            onChange={(e) => dispatch({ type: "set", field: "notes", value: e.target.value })}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
        {error && (
          <p role="alert" className="text-sm text-destructive sm:mr-auto">
            {error}
          </p>
        )}
        {invoice && (
          <Link href={`/invoice/${invoice.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
            Cancel
          </Link>
        )}
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <FileText data-icon="inline-start" />}
          {invoice ? "Save & view invoice" : "Generate invoice"}
        </Button>
      </div>

      {recent.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent invoices</CardTitle>
            <CardDescription>
              Duplicate one to reuse its client and line items.{" "}
              <Link href="/invoices" className="underline underline-offset-4">
                See all invoices
              </Link>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {recent.map((r) => (
                <li key={r.id} className="flex items-center gap-2">
                  <Link
                    href={`/invoice/${r.id}`}
                    className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-md px-2 py-2 hover:bg-muted"
                  >
                    <span className="font-medium tabular-nums">{r.number}</span>
                    <span className="flex-1 truncate text-muted-foreground">{r.client}</span>
                    <span className="hidden text-muted-foreground sm:inline">{formatDate(r.issueDate)}</span>
                    <span className="tabular-nums">{formatMoney(r.total, r.currency)}</span>
                  </Link>
                  <Link
                    href={`/?duplicate=${r.id}`}
                    className={buttonVariants({ variant: "ghost", size: "sm" })}
                    title="New invoice with the same client and items"
                  >
                    <Copy data-icon="inline-start" /> Duplicate
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </form>
  );
}
