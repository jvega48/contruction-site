"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteSetting } from "./actions";

export function DeleteSettingButton({ settingKey }: { settingKey: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="icon-sm"
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(() => { deleteSetting(settingKey); })}
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );
}
