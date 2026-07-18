"use client";

import { useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adjustStock } from "./actions";

export function StockControls({ materialId, quantity }: { materialId: string; quantity: number }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <Button
        size="icon-sm"
        variant="outline"
        disabled={pending}
        onClick={() => startTransition(() => { adjustStock(materialId, -1); })}
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <span className="w-10 text-center text-sm">{quantity}</span>
      <Button
        size="icon-sm"
        variant="outline"
        disabled={pending}
        onClick={() => startTransition(() => { adjustStock(materialId, 1); })}
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
