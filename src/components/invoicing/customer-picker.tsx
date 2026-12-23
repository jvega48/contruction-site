"use client";

import { useEffect, useState } from "react";
import { Search, UserPlus, X } from "lucide-react";
import { searchCustomers } from "@/app/admin/customers/actions";
import { useT } from "@/lib/admin-i18n/client";
import { CustomerForm } from "./customer-form";
import { Btn, inputCls } from "./ui";

export type PickedCustomer = { id: string; label: string; serviceAddress: string | null };
type Row = PickedCustomer & { detail: string };

/** Search existing customers, or add a new one without leaving the invoice. */
export function CustomerPicker({
  value,
  onChange,
  canAdd,
}: {
  value: PickedCustomer | null;
  onChange: (c: PickedCustomer | null) => void;
  canAdd: boolean;
}) {
  const { t } = useT();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (value) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      const r = await searchCustomers(query);
      if (!cancelled) {
        setRows(r);
        setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, value]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-secondary/50 bg-secondary/5 p-3">
        <div>
          <p className="text-xs font-medium uppercase text-muted-foreground">{t("Customer")}</p>
          <p className="font-semibold">{value.label}</p>
        </div>
        <Btn onClick={() => onChange(null)} aria-label={t("Change customer")}><X /> {t("Change")}</Btn>
      </div>
    );
  }

  if (adding) {
    return (
      <div className="rounded-lg border p-4">
        <p className="mb-3 font-semibold">{t("New customer")}</p>
        <CustomerForm
          compact
          onSaved={(c) => {
            setAdding(false);
            onChange(c);
          }}
          onCancel={() => setAdding(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            className={`${inputCls} pl-9`}
            placeholder={t("Search customers by name, business, phone or email")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t("Search customers")}
          />
        </div>
        {canAdd && (
          <Btn variant="dark" onClick={() => setAdding(true)}><UserPlus /> {t("Add new customer")}</Btn>
        )}
      </div>
      <div className="max-h-80 overflow-y-auto rounded-lg border">
        {loading && !rows && <p className="p-4 text-sm text-muted-foreground">{t("Loading…")}</p>}
        {rows?.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">
            {query ? t("No customers match.") : t("No customers yet.")} {canAdd && t("Use “Add new customer”.")}
          </p>
        )}
        <ul className="divide-y">
          {rows?.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => onChange(r)} className="block min-h-11 w-full px-4 py-3 text-left hover:bg-muted">
                <span className="block font-medium">{r.label}</span>
                {r.detail && <span className="block truncate text-xs text-muted-foreground">{r.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
