"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMoney } from "@/lib/format";
import { lineAmount } from "@/lib/totals";
import type { UnitType } from "@/lib/types";

export type FormItem = {
  id: string;
  date: string;
  description: string;
  unitType: UnitType;
  quantity: string;
  rate: string;
};

const UNIT_ITEMS: Record<UnitType, string> = { hrs: "Hrs", qty: "Qty", none: "—" };

type Props = {
  items: FormItem[];
  currency: string;
  focusId: string | null;
  onChange: (id: string, patch: Partial<FormItem>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
};

export function LineItems({ items, currency, focusId, onChange, onAdd, onRemove }: Props) {
  const onEnter = (isLast: boolean) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (isLast) onAdd();
    }
  };

  return (
    <div className="grid gap-2">
      <div className="hidden grid-cols-[9.5rem_1fr_6.5rem_6rem_8rem_7rem_2rem] gap-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground md:grid">
        <span>Date</span>
        <span>Description</span>
        <span>Unit</span>
        <span className="text-right">Hrs / Qty</span>
        <span className="text-right">Rate</span>
        <span className="text-right">Amount</span>
        <span className="sr-only">Remove</span>
      </div>

      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const noUnit = item.unitType === "none";
        return (
          <div
            key={item.id}
            className="grid grid-cols-2 gap-2 rounded-lg border p-3 md:grid-cols-[9.5rem_1fr_6.5rem_6rem_8rem_7rem_2rem] md:items-center md:border-0 md:p-0"
          >
            <Input
              aria-label={`Line ${index + 1} date (optional)`}
              className="col-span-2 md:col-span-1"
              type="date"
              value={item.date ?? ""}
              onChange={(e) => onChange(item.id, { date: e.target.value })}
              onKeyDown={onEnter(isLast)}
            />
            <Input
              aria-label={`Line ${index + 1} description`}
              className="col-span-2 md:col-span-1"
              placeholder="Description of work or product"
              value={item.description ?? ""}
              autoFocus={item.id === focusId}
              onChange={(e) => onChange(item.id, { description: e.target.value })}
              onKeyDown={onEnter(isLast)}
            />
            <Select
              items={UNIT_ITEMS}
              value={item.unitType}
              onValueChange={(v) => v && onChange(item.id, { unitType: v as UnitType })}
            >
              <SelectTrigger aria-label={`Line ${index + 1} unit`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(UNIT_ITEMS) as UnitType[]).map((u) => (
                  <SelectItem key={u} value={u}>
                    {UNIT_ITEMS[u]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              aria-label={`Line ${index + 1} ${noUnit ? "quantity (not used)" : UNIT_ITEMS[item.unitType]}`}
              className="text-right tabular-nums"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder={noUnit ? "—" : "0"}
              disabled={noUnit}
              value={noUnit ? "" : (item.quantity ?? "")}
              onChange={(e) => onChange(item.id, { quantity: e.target.value })}
              onKeyDown={onEnter(isLast)}
            />
            <Input
              aria-label={`Line ${index + 1} ${noUnit ? "amount" : "rate"}`}
              className="text-right tabular-nums"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder={noUnit ? "Amount" : "Rate"}
              value={item.rate ?? ""}
              onChange={(e) => onChange(item.id, { rate: e.target.value })}
              onKeyDown={onEnter(isLast)}
            />
            <div className="flex items-center justify-end text-sm font-medium tabular-nums">
              {formatMoney(lineAmount({ unitType: item.unitType, quantity: Number(item.quantity), rate: Number(item.rate) }), currency)}
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove line ${index + 1}`}
                disabled={items.length === 1}
                onClick={() => onRemove(item.id)}
              >
                <Trash2 />
              </Button>
            </div>
          </div>
        );
      })}

      <div>
        <Button type="button" variant="outline" onClick={onAdd}>
          <Plus data-icon="inline-start" /> Add line
        </Button>
      </div>
    </div>
  );
}
