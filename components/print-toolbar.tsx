"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, Link2, List, Pencil, Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = {
  number: string;
  client: string;
  /** Signed-in view: edit/duplicate links and the customer share link. Omitted on the public share page. */
  admin?: { id: string; sharePath: string };
};

export function PrintToolbar({ number, client, admin }: Props) {
  const [copied, setCopied] = useState(false);

  // The document title becomes the default file name for "Save as PDF".
  useEffect(() => {
    const previous = document.title;
    document.title = `Invoice ${number}${client ? ` - ${client}` : ""}`;
    return () => {
      document.title = previous;
    };
  }, [number, client]);

  async function copyShareLink() {
    if (!admin) return;
    await navigator.clipboard.writeText(new URL(admin.sharePath, window.location.origin).toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-2 px-4 py-3 sm:px-0">
        {admin && (
          <>
            <Link href="/" className={buttonVariants({ variant: "ghost" })}>
              <ArrowLeft data-icon="inline-start" /> New invoice
            </Link>
            <Link href={`/?edit=${admin.id}`} className={buttonVariants({ variant: "outline" })}>
              <Pencil data-icon="inline-start" /> Edit
            </Link>
            <Link href={`/?duplicate=${admin.id}`} className={buttonVariants({ variant: "outline" })}>
              <Copy data-icon="inline-start" /> Duplicate
            </Link>
            <Link href="/invoices" className={buttonVariants({ variant: "ghost" })}>
              <List data-icon="inline-start" /> Invoices
            </Link>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          {admin && (
            <Button variant="outline" onClick={copyShareLink} title="Read-only link you can send to the customer">
              {copied ? <Check data-icon="inline-start" /> : <Link2 data-icon="inline-start" />}
              {copied ? "Link copied" : "Copy share link"}
            </Button>
          )}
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
