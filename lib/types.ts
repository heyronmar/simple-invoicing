export type UnitType = "hrs" | "qty" | "none";

export type Party = {
  businessName: string;
  attention: string;
  address: string;
  email: string;
  phone: string;
};

export type LineItem = {
  id: string;
  /** Optional service date, YYYY-MM-DD or "". Missing on invoices saved before dates existed. */
  date?: string;
  description: string;
  unitType: UnitType;
  quantity: number;
  rate: number;
};

export type InvoiceInput = {
  /** Empty on create means "use the next number in sequence". */
  number: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  from: Party;
  to: Party;
  items: LineItem[];
  taxRate: number | null;
  notes: string;
};

export type Invoice = InvoiceInput & {
  id: string;
  number: string;
  createdAt: string;
};

export type InvoiceSummary = {
  id: string;
  number: string;
  client: string;
  total: number;
  currency: string;
  issueDate: string;
};

export const emptyParty = (): Party => ({
  businessName: "",
  attention: "",
  address: "",
  email: "",
  phone: "",
});

export const CURRENCIES = ["NZD", "AUD", "USD", "EUR", "GBP", "CAD", "PHP", "SGD", "JPY", "INR"] as const;
