import Link from "next/link";
import { cn } from "@/lib/utils";
import { dateLocale, type AdminLang } from "@/lib/admin-i18n/core";

export { DemoBadge, StatusBadge } from "./badges";
export { STATUS_LABEL } from "./labels";

/** Large, touch-friendly controls for the invoicing screens. */

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";
const variants = {
  primary: "bg-secondary text-secondary-foreground hover:opacity-90",
  dark: "bg-primary text-primary-foreground hover:bg-primary/85",
  outline: "border border-border bg-background hover:bg-muted",
  ghost: "hover:bg-muted",
  danger: "bg-destructive text-white hover:bg-destructive/90",
  dangerOutline: "border border-destructive/40 text-destructive hover:bg-destructive/10",
};
export type BtnVariant = keyof typeof variants;

export function btn(variant: BtnVariant = "outline", className?: string) {
  return cn(base, variants[variant], className);
}

export function Btn({
  variant = "outline",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return <button type="button" className={btn(variant, className)} {...props} />;
}

export function BtnLink({
  variant = "outline",
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: BtnVariant }) {
  return <Link className={btn(variant, className)} {...props} />;
}

export const inputCls =
  "block w-full min-h-11 rounded-lg border border-input bg-background px-3 py-2 text-base sm:text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

export function Field({
  label,
  hint,
  children,
  className,
  htmlFor,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("rounded-xl border bg-card p-4 shadow-xs sm:p-6", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-semibold">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "ok"; children: React.ReactNode }) {
  const tones = {
    info: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-100",
    warn: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100",
    error: "border-destructive/30 bg-destructive/10 text-destructive",
    ok: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  };
  return <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-lg border px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}

/**
 * Template demo records use reserved example domains (RFC 2606), which can
 * never belong to a real customer. They are labelled so staff never mistake
 * them for real customers or real money.
 */
export function isDemoEmail(email: string | null | undefined) {
  return Boolean(email && /(^|[@.])example\.(com|org|net)$/i.test(email.trim()));
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  CASH: "Cash",
  CHECK: "Check",
  BANK_TRANSFER: "Bank transfer",
  ACH: "Bank transfer (ACH)",
  CREDIT_CARD: "Card",
  STRIPE: "Card (Stripe)",
  PAYPAL: "PayPal",
  OTHER: "Other",
};

export const KIND_LABEL: Record<string, string> = {
  MATERIAL: "Material",
  LABOR: "Labor",
  EQUIPMENT: "Equipment",
  OTHER: "Other charge",
};

/** Calendar dates (stored at 12:00 UTC). */
export function fmtDate(d: Date | string | null | undefined, lang: AdminLang = "en") {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T12:00:00Z` : d) : d;
  return date.toLocaleDateString(dateLocale(lang), { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Moments in time (history, payments recorded), in California time. */
export function fmtDateTime(d: Date | string, lang: AdminLang = "en") {
  return new Date(d).toLocaleString(dateLocale(lang), {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Los_Angeles",
  });
}
