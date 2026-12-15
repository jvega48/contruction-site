"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mainNav, company } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** showPortal: whether sign-in is configured, so the Client Portal link leads somewhere. */
export function Header({ showPortal }: { showPortal: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            J
          </span>
          <span className="text-lg">{company.name}</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {mainNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={cn(
                "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                pathname === item.href && "text-foreground"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <a
            href={company.phoneHref}
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <Phone className="h-4 w-4" />
            {company.phone}
          </a>
          {showPortal && (
            <Button variant="outline" nativeButton={false} render={<Link href="/auth/login" />}>
              Client Portal
            </Button>
          )}
          <Button
            className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
            nativeButton={false} render={<Link href="/contact" />}
          >
            Request Quote
          </Button>
        </div>

        <button
          className="p-2 lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t bg-background lg:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                  pathname === item.href && "bg-muted text-foreground"
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 px-3">
              <a
                href={company.phoneHref}
                className="flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium"
              >
                <Phone className="h-4 w-4" aria-hidden />
                Call {company.phone}
              </a>
              {showPortal && (
                <Button variant="outline" nativeButton={false} render={<Link href="/auth/login" />}>
                  Client Portal
                </Button>
              )}
              <Button
                className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
                nativeButton={false} render={<Link href="/contact" />}
              >
                Request Quote
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
