import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Copy, Eye, Pencil } from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listInvoices } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";

async function InvoiceTable() {
  await connection();
  const invoices = listInvoices();

  if (invoices.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No invoices yet.{" "}
        <Link href="/" className="underline underline-offset-4">
          Create your first one
        </Link>
        .
      </p>
    );
  }

  const action = buttonVariants({ variant: "ghost", size: "sm" });
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-muted-foreground">
          <tr className="border-b">
            <th className="px-2 py-2 font-medium">Invoice #</th>
            <th className="px-2 py-2 font-medium">Client</th>
            <th className="px-2 py-2 font-medium">Issued</th>
            <th className="px-2 py-2 text-right font-medium">Total</th>
            <th className="px-2 py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {invoices.map((inv) => (
            <tr key={inv.id}>
              <td className="px-2 py-2 font-medium tabular-nums">{inv.number}</td>
              <td className="max-w-64 truncate px-2 py-2">{inv.client}</td>
              <td className="whitespace-nowrap px-2 py-2 text-muted-foreground">{formatDate(inv.issueDate)}</td>
              <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{formatMoney(inv.total, inv.currency)}</td>
              <td className="whitespace-nowrap px-2 py-1 text-right">
                <Link href={`/invoice/${inv.id}`} className={action}>
                  <Eye data-icon="inline-start" /> View
                </Link>
                <Link href={`/?edit=${inv.id}`} className={action}>
                  <Pencil data-icon="inline-start" /> Edit
                </Link>
                <Link href={`/?duplicate=${inv.id}`} className={action} title="New invoice with the same client and items">
                  <Copy data-icon="inline-start" /> Duplicate
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <main className="flex-1 bg-muted/40">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
            <p className="text-muted-foreground">Every invoice you have created, newest first.</p>
          </div>
          <AppNav />
        </header>
        <Card>
          <CardContent>
            <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-muted" />}>
              <InvoiceTable />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
