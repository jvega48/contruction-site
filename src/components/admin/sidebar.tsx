"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { logout } from "@/app/auth/actions";
import { activeNavHref, adminNav } from "@/lib/admin-nav";
import { AdminLanguageToggle, useT } from "@/lib/admin-i18n/client";
import { cn } from "@/lib/utils";

export function AdminSidebar({ name, role }: { name: string; role: string }) {
  const { t } = useT();
  const pathname = usePathname();
  const current = activeNavHref(pathname);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r bg-card">
      <div className="flex h-16 items-center gap-2 border-b px-5 font-bold">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          J
        </span>
        {t("Admin Console")}
      </div>

      <div className="border-b p-3">
        <AdminLanguageToggle className="flex" />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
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
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                  active &&
                    "bg-secondary/15 text-secondary hover:bg-secondary/15 hover:text-secondary",
                )}
              >
                <item.icon className="h-4 w-4" />
                {t(item.label)}
              </Link>
            </div>
          );
        })}
      </nav>

      <div className="border-t p-3">
        <div className="mb-2 px-3 text-sm">
          <p className="truncate font-medium">{name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {t(role.replace("_", " "))}
          </p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            {t("Sign Out")}
          </button>
        </form>
      </div>
    </aside>
  );
}
