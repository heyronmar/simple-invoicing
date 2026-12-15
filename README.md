# Simple Invoicing

A small invoicing app: fill in your details and your client's, add line items, and generate a clean, printable invoice.

- **Stack:** Next.js 16 (App Router), Tailwind CSS v4, shadcn/ui, SQLite (Node's built-in `node:sqlite`)
- **Requires:** Node.js 24 or newer, pnpm

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:3000
# or
pnpm build && pnpm start
```

Invoices are stored in `data/invoices.db`, which is created on first use. Set `INVOICE_DB_PATH` to keep it somewhere else.

## How it works

1. **From / Bill to**: your business details and the client's, side by side. Your details are remembered for the next invoice.
2. **Items**: each line has a unit of **Hrs**, **Qty** or **—**. Hrs and Qty multiply by the rate; **—** is a flat amount. Press Enter on the last line to add another.
3. **Totals**: the subtotal, optional tax %, and total update as you type.
4. **Generate invoice** saves the invoice and opens `/invoice/<id>`: an A4 invoice with **Print** and **Download PDF** buttons. Download PDF opens the browser's print dialog; choose **Save as PDF**.

The PDF comes from the same page you see on screen. A print stylesheet in `app/globals.css` (A4 page, preserved colours, repeated table headers, totals kept on one page) makes it match.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/invoices` | Create an invoice. Returns `{ id, number }` |
| `GET` | `/api/invoices` | Recent invoices |
| `GET` | `/api/invoices/:id` | One invoice |
| `PUT` | `/api/invoices/:id` | Update an invoice (keeps its number) |
| `GET` | `/api/settings/from` | Last-used sender details and the next invoice number |

## Project layout

```
app/page.tsx                 invoice form
app/invoice/[id]/page.tsx    printable invoice
app/api/...                  route handlers
components/invoice-form.tsx  form state (useReducer)
components/invoice-document.tsx  the invoice used on screen and in print
lib/db.ts                    SQLite access
lib/totals.ts                line amounts, subtotal, tax, total (used everywhere)
```
