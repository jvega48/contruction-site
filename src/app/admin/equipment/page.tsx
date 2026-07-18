import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { NewEquipmentDialog } from "./new-equipment-dialog";
import { EquipmentStatusSelect } from "./status-select";

export const metadata: Metadata = { title: "Equipment" };

const typeLabel: Record<string, string> = {
  VEHICLE: "Vehicle",
  HEAVY_EQUIPMENT: "Heavy Equipment",
  TOOL: "Tool",
};

export default async function AdminEquipmentPage() {
  await getAdminSession();

  const equipment = await prisma.equipment.findMany({ orderBy: { name: "asc" } });
  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Equipment</h1>
          <p className="text-muted-foreground">Vehicles, heavy equipment, and tools.</p>
        </div>
        <NewEquipmentDialog />
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Type</th>
              <th className="p-3">Serial #</th>
              <th className="p-3">Next Service</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {equipment.map((item) => {
              const serviceDue = item.nextServiceAt && item.nextServiceAt < now;
              return (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{item.name}</td>
                  <td className="p-3">{typeLabel[item.type]}</td>
                  <td className="p-3 text-muted-foreground">{item.serialNumber ?? "—"}</td>
                  <td className="p-3">
                    {item.nextServiceAt ? (
                      <Badge variant={serviceDue ? "destructive" : "outline"}>
                        {item.nextServiceAt.toLocaleDateString()}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="p-3">
                    <EquipmentStatusSelect equipmentId={item.id} status={item.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
