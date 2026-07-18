"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DeleteButton({ onDelete }: { onDelete: () => Promise<unknown> }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="icon-sm"
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(() => { onDelete(); })}
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );
}
