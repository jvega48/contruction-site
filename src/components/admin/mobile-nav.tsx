"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { activeNavHref, adminNav } from "@/lib/admin-nav";
import { useT } from "@/lib/admin-i18n/client";
import { cn } from "@/lib/utils";

export function AdminMobileNav() {
  const { t } = useT();
  const pathname = usePathname();
  const current = activeNavHref(pathname);
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger aria-label={t("Open menu")} className="flex h-9 w-9 items-center justify-center rounded-md border lg:hidden">
        <Menu className="h-5 w-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>{t("Admin Console")}</SheetTitle>
        </SheetHeader>
        <nav className="space-y-1 overflow-y-auto p-3">
          {adminNav.map((item, i) => {
            const active = item.href === current;
            const heading =
              item.section && item.section !== adminNav[i - 1]?.section
                ? item.section
                : null;
            return (
              <div key={item.href}>
                {heading && (
                  <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    {t(heading)}
                  </p>
                )}
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                    active && "bg-secondary/15 text-secondary",
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {t(item.label)}
                </Link>
              </div>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
