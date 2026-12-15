import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { computeTotals, lineAmount } from "@/lib/totals";
import type { Invoice, Party } from "@/lib/types";

function PartyBlock({ label, party }: { label: string; party: Party }) {
  const isEmpty = Object.values(party).every((v) => !v?.trim());
  if (isEmpty) return <div aria-hidden />;
  // Without a business name, the contact name becomes the heading.
  const heading = party.businessName || party.attention;
  const showAttn = Boolean(party.businessName && party.attention);
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{label}</p>
      {heading && <p className="text-[15px] font-semibold text-neutral-900">{heading}</p>}
      {showAttn && <p className="text-neutral-700">Attn: {party.attention}</p>}
      {party.address && <p className="whitespace-pre-line text-neutral-700">{party.address}</p>}
      {(party.email || party.phone) && (
        <div className="mt-1 text-neutral-600">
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
  const hasDates = invoice.items.some((i) => i.date);

  return (
    <article className="invoice-paper mx-auto w-full max-w-[210mm] bg-white text-[12px] leading-normal text-neutral-800 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_12px_40px_-12px_rgba(0,0,0,0.18)] ring-1 ring-black/5 print:max-w-none print:shadow-none print:ring-0">
      {/* Print frame: @page margin is 0 (hides the browser's date/URL), so these
          spacer rows repeat on every printed page to provide top/bottom margins. */}
      <table className="w-full border-collapse">
        <thead className="print-spacer" aria-hidden>
          <tr>
            <td className="h-[12mm] p-0" />
          </tr>
        </thead>
        <tfoot className="print-spacer" aria-hidden>
          <tr>
            <td className="h-[12mm] p-0" />
          </tr>
        </tfoot>
        <tbody>
          <tr>
            <td className="p-0 align-top">
              <div className="h-2 bg-neutral-900 print:mx-[14mm]" aria-hidden />
              <div className="px-[14mm] pt-[10mm] pb-[12mm] print:pt-[8mm] print:pb-0">
                {/* Header */}
                <header className="flex items-start justify-between gap-8">
                  <div>
                    <h1 className="text-[30px] font-bold leading-none tracking-tight text-neutral-900">Invoice</h1>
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
                <section className="mt-8 grid grid-cols-2 gap-8 border-t border-neutral-200 pt-5">
                  <PartyBlock label="From" party={invoice.from} />
                  <PartyBlock label="Bill to" party={invoice.to} />
                </section>

                {/* Items */}
                <table className="invoice-items mt-6 w-full border-collapse">
                  <thead>
                    <tr className="bg-neutral-100 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-600">
                      {hasDates && <th className="w-24 py-2 pl-3 pr-2 text-left">Date</th>}
                      <th className={`py-2 pr-2 text-left ${hasDates ? "pl-2" : "pl-3"}`}>Description</th>
                      {hasUnits && <th className="w-20 px-2 py-2 text-right">Hrs / Qty</th>}
                      <th className="w-24 px-2 py-2 text-right">Rate</th>
                      <th className="w-28 py-2 pl-2 pr-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item) => {
                      const none = item.unitType === "none";
                      return (
                        <tr key={item.id} className="border-b border-neutral-200 align-top">
                          {hasDates && (
                            <td className="whitespace-nowrap py-2 pl-3 pr-2 tabular-nums text-neutral-700">
                              {item.date ? formatDate(item.date) : ""}
                            </td>
                          )}
                          <td className={`whitespace-pre-line py-2 pr-2 text-neutral-900 ${hasDates ? "pl-2" : "pl-3"}`}>
                            {item.description || "—"}
                          </td>
                          {hasUnits && (
                            <td className="px-2 py-2 text-right tabular-nums text-neutral-700">
                              {none ? "" : (
                                <>
                                  {formatNumber(item.quantity)}{" "}
                                  <span className="text-neutral-400">{UNIT_LABEL[item.unitType]}</span>
                                </>
                              )}
                            </td>
                          )}
                          <td className="px-2 py-2 text-right tabular-nums text-neutral-700">{none ? "" : money(item.rate)}</td>
                          <td className="py-2 pl-2 pr-3 text-right font-medium tabular-nums text-neutral-900">
                            {money(lineAmount(item))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="invoice-totals mt-5 flex justify-end">
                  <dl className="w-64 text-[12.5px]">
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
                    <div className="mt-1.5 flex items-baseline justify-between rounded-md bg-neutral-900 px-3 py-2 text-white">
                      <dt className="font-medium">Total due</dt>
                      <dd className="text-[15px] font-semibold tabular-nums">{money(total)}</dd>
                    </div>
                  </dl>
                </div>

                {invoice.notes && (
                  <section className="invoice-notes mt-7">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Notes</p>
                    <p className="whitespace-pre-line text-neutral-700">{invoice.notes}</p>
                  </section>
                )}

                <footer className="mt-7 border-t border-neutral-200 pt-3 text-center text-[11px] text-neutral-400">
                  Thank you for your business.
                </footer>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}
