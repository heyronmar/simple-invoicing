"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { formatMoney } from "@/lib/format";

type Props = {
  currency: string;
  subtotal: number;
  tax: number;
  total: number;
  taxEnabled: boolean;
  taxRate: string;
  onTaxEnabledChange: (v: boolean) => void;
  onTaxRateChange: (v: string) => void;
};

export function TotalsPanel(p: Props) {
  return (
    <div className="ml-auto grid w-full max-w-sm gap-3 text-sm">
      <div className="flex justify-between">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="tabular-nums">{formatMoney(p.subtotal, p.currency)}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Switch id="tax-enabled" checked={p.taxEnabled} onCheckedChange={p.onTaxEnabledChange} />
          <Label htmlFor="tax-enabled" className="font-normal text-muted-foreground">
            Add tax
          </Label>
          {p.taxEnabled && (
            <div className="flex items-center gap-1">
              <Input
                aria-label="Tax rate percent"
                className="h-7 w-20 text-right tabular-nums"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="any"
                value={p.taxRate ?? ""}
                onChange={(e) => p.onTaxRateChange(e.target.value)}
              />
              <span className="text-muted-foreground">%</span>
            </div>
          )}
        </div>
        <span className="tabular-nums">{p.taxEnabled ? formatMoney(p.tax, p.currency) : "—"}</span>
      </div>
      <Separator />
      <div className="flex justify-between text-base font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{formatMoney(p.total, p.currency)}</span>
      </div>
    </div>
  );
}
