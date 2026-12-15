import { z } from "zod";

const str = (max = 500) => z.string().trim().max(max).default("");

export const partySchema = z.object({
  businessName: str(200),
  attention: str(200),
  address: str(1000),
  email: str(200),
  phone: str(100),
});

export const lineItemSchema = z.object({
  id: z.string().min(1).max(100),
  description: str(1000),
  unitType: z.enum(["hrs", "qty", "none"]),
  quantity: z.coerce.number().finite().min(0).max(1e9),
  rate: z.coerce.number().finite().min(-1e12).max(1e12),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");

export const invoiceInputSchema = z.object({
  issueDate: isoDate,
  dueDate: isoDate.or(z.literal("")).default(""),
  currency: z.string().regex(/^[A-Z]{3}$/),
  from: partySchema.refine((p) => p.businessName.length > 0, {
    message: "Your business name is required",
    path: ["businessName"],
  }),
  to: partySchema.refine((p) => p.businessName.length > 0, {
    message: "Client business name is required",
    path: ["businessName"],
  }),
  items: z.array(lineItemSchema).min(1, "Add at least one line item").max(500),
  taxRate: z.coerce.number().finite().min(0).max(100).nullable().default(null),
  notes: str(5000),
});
