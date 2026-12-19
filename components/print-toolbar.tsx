"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, Download, List, Pencil, Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = { id: string; number: string; client: string };

export function PrintToolbar({ id, number, client }: Props) {
  // The document title becomes the default file name for "Save as PDF".
  useEffect(() => {
    const previous = document.title;
    document.title = `Invoice ${number}${client ? ` - ${client}` : ""}`;
    return () => {
      document.title = previous;
    };
  }, [number, client]);

  return (
    <div className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-2 px-4 py-3 sm:px-0">
        <Link href="/" className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeft data-icon="inline-start" /> New invoice
        </Link>
        <Link href={`/?edit=${id}`} className={buttonVariants({ variant: "outline" })}>
          <Pencil data-icon="inline-start" /> Edit
        </Link>
        <Link href={`/?duplicate=${id}`} className={buttonVariants({ variant: "outline" })}>
          <Copy data-icon="inline-start" /> Duplicate
        </Link>
        <Link href="/invoices" className={buttonVariants({ variant: "ghost" })}>
          <List data-icon="inline-start" /> Invoices
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer data-icon="inline-start" /> Print
          </Button>
          <Button onClick={() => window.print()} title='In the print dialog, choose "Save as PDF"'>
            <Download data-icon="inline-start" /> Download PDF
          </Button>
        </div>
      </div>
      <p className="mx-auto max-w-[210mm] px-4 pb-2 text-xs text-muted-foreground sm:px-0">
        Download PDF opens the print dialog. Choose <strong>Save as PDF</strong> as the destination.
      </p>
    </div>
  );
}
