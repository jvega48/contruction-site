"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/admin-i18n/client";

type LineItem = { description: string; quantity: number; unitPrice: number };

export function LineItemsEditor({ initial }: { initial?: LineItem[] }) {
  const { t } = useT();
  const [items, setItems] = useState<LineItem[]>(
    initial && initial.length > 0 ? initial : [{ description: "", quantity: 1, unitPrice: 0 }]
  );

  function update(index: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function remove(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name="lineItems" value={JSON.stringify(items)} />
      {items.map((item, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <Input
            placeholder={t("Description")}
            value={item.description}
            onChange={(e) => update(i, { description: e.target.value })}
            className="w-full sm:w-auto sm:flex-1"
          />
          <Input
            type="number"
            placeholder={t("Qty")}
            value={item.quantity}
            onChange={(e) => update(i, { quantity: Number(e.target.value) })}
            className="w-20 max-sm:flex-1"
          />
          <Input
            type="number"
            step="0.01"
            placeholder={t("Unit price##estimate")}
            value={item.unitPrice}
            onChange={(e) => update(i, { unitPrice: Number(e.target.value) })}
            className="w-28 max-sm:flex-1"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => remove(i)}
            disabled={items.length === 1}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setItems((prev) => [...prev, { description: "", quantity: 1, unitPrice: 0 }])}
      >
        <Plus className="mr-1 h-3.5 w-3.5" />
        {t("Add Line Item")}
      </Button>
    </div>
  );
}
