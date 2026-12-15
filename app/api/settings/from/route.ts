import { connection } from "next/server";
import { getLastFrom, peekNextInvoiceNumber } from "@/lib/db";

export async function GET() {
  await connection();
  return Response.json({ from: getLastFrom(), nextNumber: peekNextInvoiceNumber() });
}
