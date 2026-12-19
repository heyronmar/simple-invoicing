import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { InvoiceDocument } from "@/components/invoice-document";
import { PrintToolbar } from "@/components/print-toolbar";
import { getInvoice, getShareToken } from "@/lib/db";

async function InvoiceView({ params }: { params: PageProps<"/invoice/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const invoice = getInvoice(id);
  if (!invoice) notFound();

  return (
    <>
      <PrintToolbar
        number={invoice.number}
        client={invoice.to.businessName}
        admin={{ id: invoice.id, sharePath: `/share/${getShareToken(invoice.id)}` }}
      />
      <div className="invoice-page px-4 py-8 sm:py-12">
        <InvoiceDocument invoice={invoice} />
      </div>
    </>
  );
}

export default function InvoicePage(props: PageProps<"/invoice/[id]">) {
  return (
    <main className="flex-1 bg-muted/60 print:bg-white">
      <Suspense fallback={<div className="mx-auto mt-24 h-[297mm] w-full max-w-[210mm] animate-pulse bg-white" />}>
        <InvoiceView params={props.params} />
      </Suspense>
    </main>
  );
}
