import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { computeTotals, lineAmount } from "@/lib/totals";
import type { Invoice, Party } from "@/lib/types";

function PartyBlock({ label, party }: { label: string; party: Party }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{label}</p>
      <p className="text-[15px] font-semibold text-neutral-900">{party.businessName}</p>
      {party.attention && <p className="text-neutral-700">Attn: {party.attention}</p>}
      {party.address && <p className="whitespace-pre-line text-neutral-700">{party.address}</p>}
      {(party.email || party.phone) && (
        <div className="mt-1.5 text-neutral-600">
          {party.email && <p className="break-all">{party.email}</p>}
          {party.phone && <p>{party.phone}</p>}
        </div>
      )}
    </div>
  );
}

const UNIT_LABEL = { hrs: "hrs", qty: "qty", none: "" } as const;

export function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  const { subtotal, tax, total } = computeTotals(invoice.items, invoice.taxRate);
  const money = (n: number) => formatMoney(n, invoice.currency);
  const hasUnits = invoice.items.some((i) => i.unitType !== "none");

  return (
    <article className="invoice-paper mx-auto w-full max-w-[210mm] bg-white text-[12.5px] leading-relaxed text-neutral-800 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_12px_40px_-12px_rgba(0,0,0,0.18)] ring-1 ring-black/5 print:max-w-none print:shadow-none print:ring-0">
      <div className="h-2 bg-neutral-900" aria-hidden />
      <div className="px-[14mm] pt-[12mm] pb-[14mm] print:px-0 print:pt-[6mm] print:pb-0">
        {/* Header */}
        <header className="flex items-start justify-between gap-8">
          <div>
            <h1 className="text-[34px] font-bold leading-none tracking-tight text-neutral-900">Invoice</h1>
            <p className="mt-2 font-medium tabular-nums text-neutral-500">{invoice.number}</p>
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-right">
            <dt className="text-neutral-500">Issue date</dt>
            <dd className="font-medium text-neutral-900">{formatDate(invoice.issueDate)}</dd>
            {invoice.dueDate && (
              <>
                <dt className="text-neutral-500">Due date</dt>
                <dd className="font-medium text-neutral-900">{formatDate(invoice.dueDate)}</dd>
              </>
            )}
            <dt className="text-neutral-500">Amount due</dt>
            <dd className="font-semibold tabular-nums text-neutral-900">{money(total)}</dd>
          </dl>
        </header>

        {/* Parties, side by side */}
        <section className="mt-10 grid grid-cols-2 gap-10 border-y border-neutral-200 py-6">
          <PartyBlock label="From" party={invoice.from} />
          <PartyBlock label="Bill to" party={invoice.to} />
        </section>

        {/* Items */}
        <table className="invoice-items mt-8 w-full border-collapse">
          <thead>
            <tr className="bg-neutral-100 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-600">
              <th className="py-2.5 pl-3 pr-2 text-left">Description</th>
              {hasUnits && <th className="w-24 px-2 py-2.5 text-right">Hrs / Qty</th>}
              <th className="w-28 px-2 py-2.5 text-right">Rate</th>
              <th className="w-32 py-2.5 pl-2 pr-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => {
              const none = item.unitType === "none";
              return (
                <tr key={item.id} className="border-b border-neutral-200 align-top">
                  <td className="whitespace-pre-line py-3 pl-3 pr-2 text-neutral-900">{item.description || "—"}</td>
                  {hasUnits && (
                    <td className="px-2 py-3 text-right tabular-nums text-neutral-700">
                      {none ? "" : (
                        <>
                          {formatNumber(item.quantity)}{" "}
                          <span className="text-neutral-400">{UNIT_LABEL[item.unitType]}</span>
                        </>
                      )}
                    </td>
                  )}
                  <td className="px-2 py-3 text-right tabular-nums text-neutral-700">{none ? "" : money(item.rate)}</td>
                  <td className="py-3 pl-2 pr-3 text-right font-medium tabular-nums text-neutral-900">
                    {money(lineAmount(item))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Totals */}
        <div className="invoice-totals mt-6 flex justify-end">
          <dl className="w-72 text-[13px]">
            <div className="flex justify-between px-3 py-1.5">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd className="tabular-nums">{money(subtotal)}</dd>
            </div>
            {invoice.taxRate !== null && (
              <div className="flex justify-between px-3 py-1.5">
                <dt className="text-neutral-500">Tax ({formatNumber(invoice.taxRate)}%)</dt>
                <dd className="tabular-nums">{money(tax)}</dd>
              </div>
            )}
            <div className="mt-2 flex items-baseline justify-between rounded-md bg-neutral-900 px-3 py-2.5 text-white">
              <dt className="font-medium">Total due</dt>
              <dd className="text-[16px] font-semibold tabular-nums">{money(total)}</dd>
            </div>
          </dl>
        </div>

        {invoice.notes && (
          <section className="invoice-notes mt-10">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Notes</p>
            <p className="whitespace-pre-line text-neutral-700">{invoice.notes}</p>
          </section>
        )}

        <footer className="mt-12 border-t border-neutral-200 pt-4 text-center text-[11px] text-neutral-400">
          Thank you for your business.
        </footer>
      </div>
    </article>
  );
}
