import { connection } from "next/server";
import { DuplicateInvoiceNumberError, getInvoice, updateInvoice } from "@/lib/db";
import { invoiceInputSchema } from "@/lib/schema";

export async function GET(_req: Request, ctx: RouteContext<"/api/invoices/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const invoice = getInvoice(id);
  if (!invoice) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(invoice);
}

export async function PUT(request: Request, ctx: RouteContext<"/api/invoices/[id]">) {
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = invoiceInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid invoice" }, { status: 400 });
  }
  try {
    const invoice = updateInvoice(id, parsed.data);
    if (!invoice) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ id: invoice.id, number: invoice.number });
  } catch (err) {
    if (err instanceof DuplicateInvoiceNumberError) return Response.json({ error: err.message }, { status: 409 });
    throw err;
  }
}
