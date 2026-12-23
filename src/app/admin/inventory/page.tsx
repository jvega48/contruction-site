import { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { getT } from "@/lib/admin-i18n/server";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { NewMaterialDialog } from "./new-material-dialog";
import { StockControls } from "./stock-controls";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Inventory") };
}

export default async function AdminInventoryPage() {
  await getAdminSession();
  const { t } = await getT();

  const materials = await prisma.material.findMany({ orderBy: { name: "asc" } });
  const lowStock = materials.filter((m) => m.quantity <= m.reorderLevel);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t("Inventory")}</h1>
          <p className="text-muted-foreground">{t("Materials, stock levels, and suppliers.")}</p>
        </div>
        <NewMaterialDialog />
      </div>

      {lowStock.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {lowStock.length > 1
            ? t("{n} materials are at or below reorder level.", { n: lowStock.length })
            : t("{n} material is at or below reorder level.", { n: lowStock.length })}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">{t("Material")}</th>
              <th className="p-3">{t("Supplier")}</th>
              <th className="p-3">{t("Unit Cost")}</th>
              <th className="p-3">{t("Stock")}</th>
              <th className="p-3">{t("Reorder Level")}</th>
            </tr>
          </thead>
          <tbody>
            {materials.map((material) => (
              <tr key={material.id} className="border-b last:border-0">
                <td className="p-3 font-medium">{material.name}</td>
                <td className="p-3 text-muted-foreground">{material.supplier ?? "—"}</td>
                <td className="p-3">${Number(material.unitCost).toFixed(2)} / {material.unit}</td>
                <td className="p-3">
                  <StockControls materialId={material.id} quantity={material.quantity} />
                </td>
                <td className="p-3">
                  {material.quantity <= material.reorderLevel ? (
                    <Badge variant="destructive">{material.reorderLevel}</Badge>
                  ) : (
                    material.reorderLevel
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
