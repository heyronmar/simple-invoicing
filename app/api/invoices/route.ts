import { connection } from "next/server";
import { z } from "zod";
import { createInvoice, DuplicateInvoiceNumberError, listInvoices } from "@/lib/db";
import { invoiceInputSchema } from "@/lib/schema";

export async function GET() {
  await connection();
  return Response.json(listInvoices());
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = invoiceInputSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return Response.json(
      { error: first?.message ?? "Invalid invoice", issues: z.flattenError(parsed.error) },
      { status: 400 },
    );
  }
  try {
    const invoice = createInvoice(parsed.data);
    return Response.json({ id: invoice.id, number: invoice.number }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicateInvoiceNumberError) return Response.json({ error: err.message }, { status: 409 });
    throw err;
  }
}
