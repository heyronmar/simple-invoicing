import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { InvoiceDocument } from "@/components/invoice-document";
import { PrintToolbar } from "@/components/print-toolbar";
import { getInvoiceByShareToken } from "@/lib/db";

// Public, read-only invoice for the customer. The token in the URL is the only key: no sign-in.
export const metadata: Metadata = { robots: { index: false, follow: false } };

async function SharedInvoice({ params }: { params: PageProps<"/share/[token]">["params"] }) {
  await connection();
  const { token } = await params;
  const invoice = getInvoiceByShareToken(token);
  if (!invoice) notFound();

  return (
    <>
      <PrintToolbar number={invoice.number} client={invoice.to.businessName} />
      <div className="invoice-page px-4 py-8 sm:py-12">
        <InvoiceDocument invoice={invoice} />
      </div>
    </>
  );
}

export default function SharePage(props: PageProps<"/share/[token]">) {
  return (
    <main className="flex-1 bg-muted/60 print:bg-white">
      <Suspense fallback={<div className="mx-auto mt-24 h-[297mm] w-full max-w-[210mm] animate-pulse bg-white" />}>
        <SharedInvoice params={props.params} />
      </Suspense>
    </main>
  );
}
