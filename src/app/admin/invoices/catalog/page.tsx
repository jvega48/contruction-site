import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { requireInvoicingPage } from "@/lib/invoicing/session";
import { can } from "@/lib/invoicing/permissions";
import { formatUnitPrice } from "@/lib/invoicing/money";
import { KIND_LABEL, Panel } from "@/components/invoicing/ui";
import { CatalogItemForm, ToggleActive } from "./forms";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Catalog") };
}

export default async function CatalogPage() {
  const { dbUser } = await requireInvoicingPage("invoices.view");
  const { t } = await getT();
  const canEdit = can(dbUser.role, "catalog.edit");
  const items = await prisma.catalogItem.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/admin/invoices" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Invoices")}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{t("Materials and price catalog")}</h1>
        <p className="text-muted-foreground">{t("Saved items fill in an invoice line in one tap. The price can still be changed on each invoice, and editing the catalog never changes invoices already created.")}</p>
      </div>
      {canEdit && (
        <Panel title={t("Add an item")}><CatalogItemForm /></Panel>
      )}
      <Panel title={t("Items ({n})", { n: items.length })}>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No catalog items yet.")}</p>
        ) : (
          <ul className="divide-y">
            {items.map((i) => (
              <li key={i.id} className={`py-3 ${i.active ? "" : "opacity-60"}`}>
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="block font-semibold">{i.name}{!i.active && ` ${t("(inactive)")}`}</span>
                      <span className="block text-sm text-muted-foreground">{[KIND_LABEL[i.kind] && t(KIND_LABEL[i.kind]), i.category, i.sku].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatUnitPrice(i.unitPrice.toString())} / {i.unit}</span>
                  </summary>
                  {canEdit && (
                    <div className="mt-3 space-y-3 rounded-lg border p-3">
                      <CatalogItemForm
                        item={{
                          id: i.id,
                          name: i.name,
                          description: i.description ?? "",
                          kind: i.kind,
                          unit: i.unit,
                          unitPrice: i.unitPrice.toString().replace(/(\.\d\d\d*?)0+$/, "$1"),
                          category: i.category ?? "",
                          sku: i.sku ?? "",
                          active: i.active,
                        }}
                      />
                      <ToggleActive id={i.id} active={i.active} />
                    </div>
                  )}
                </details>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
