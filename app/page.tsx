import { Suspense } from "react";
import { connection } from "next/server";
import { AppNav } from "@/components/app-nav";
import { InvoiceForm } from "@/components/invoice-form";
import { getInvoice, getLastFrom, listInvoices, peekNextInvoiceNumber } from "@/lib/db";

async function FormLoader({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection();
  const { edit, duplicate } = await searchParams;
  const invoice = typeof edit === "string" ? getInvoice(edit) : null;
  const template = !invoice && typeof duplicate === "string" ? getInvoice(duplicate) : null;

  return (
    <InvoiceForm
      key={invoice?.id ?? (template ? `copy-${template.id}` : "new")}
      invoice={invoice}
      template={template}
      lastFrom={getLastFrom()}
      nextNumber={peekNextInvoiceNumber()}
      recent={listInvoices(10)}
    />
  );
}

function FormSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true">
      <div className="h-20 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-80 animate-pulse rounded-xl bg-muted" />
        <div className="h-80 animate-pulse rounded-xl bg-muted" />
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

export default function Home(props: PageProps<"/">) {
  return (
    <main className="flex-1 bg-muted/40">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Simple Invoicing</h1>
            <p className="text-muted-foreground">Fill in the details, add your items, and generate a printable invoice.</p>
          </div>
          <AppNav />
        </header>
        <Suspense fallback={<FormSkeleton />}>
          <FormLoader searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
