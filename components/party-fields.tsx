"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Party } from "@/lib/types";

type Props = {
  idPrefix: string;
  title: string;
  description: string;
  value: Party;
  /** Whether the business name is required. */
  requireName?: boolean;
  onChange: (field: keyof Party, value: string) => void;
};

export function PartyFields({ idPrefix, title, description, value, requireName = false, onChange }: Props) {
  const field = (name: keyof Party) => ({
    id: `${idPrefix}-${name}`,
    name: `${idPrefix}.${name}`,
    value: value[name] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(name, e.target.value),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor={`${idPrefix}-businessName`}>
            Business name {requireName && <span className="text-destructive">*</span>}
          </Label>
          <Input {...field("businessName")} placeholder="Acme Pty Ltd" autoComplete="organization" required={requireName} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${idPrefix}-attention`}>Attention to</Label>
          <Input {...field("attention")} placeholder="Jane Smith" autoComplete="name" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${idPrefix}-address`}>Address</Label>
          <Textarea {...field("address")} placeholder={"123 Example Street\nCity, State 0000"} rows={3} autoComplete="street-address" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor={`${idPrefix}-email`}>Email</Label>
            <Input {...field("email")} type="email" placeholder="billing@example.com" autoComplete="email" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${idPrefix}-phone`}>Phone</Label>
            <Input {...field("phone")} type="tel" placeholder="+1 555 000 0000" autoComplete="tel" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
