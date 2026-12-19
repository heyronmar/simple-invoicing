"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FilePlus, List, LogOut } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

export function AppNav() {
  const router = useRouter();
  const pathname = usePathname();

  async function signOut() {
    await fetch("/api/session", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }

  const link = (href: string) => buttonVariants({ variant: pathname === href ? "secondary" : "ghost", size: "sm" });

  return (
    <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
      <Link href="/" className={link("/")}>
        <FilePlus data-icon="inline-start" /> New invoice
      </Link>
      <Link href="/invoices" className={link("/invoices")}>
        <List data-icon="inline-start" /> Invoices
      </Link>
      <Button variant="ghost" size="sm" onClick={signOut}>
        <LogOut data-icon="inline-start" /> Sign out
      </Button>
    </nav>
  );
}
