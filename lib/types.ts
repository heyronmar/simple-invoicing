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
  description: string;
  unitType: UnitType;
  quantity: number;
  rate: number;
};

export type InvoiceInput = {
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

export const CURRENCIES = ["USD", "EUR", "GBP", "AUD", "CAD", "NZD", "PHP", "SGD", "JPY", "INR"] as const;
