"use client";

import { useActionState, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { useT } from "@/lib/admin-i18n/client";
import { createMaterial } from "./actions";

type State = { error?: string; success?: boolean };

export function NewMaterialDialog() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createMaterial(formData);
      if (result.success) {
        formRef.current?.reset();
        setOpen(false);
      }
      return result;
    },
    {}
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus className="mr-1.5 h-4 w-4" />
        {t("Add Material")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Add Material")}</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="space-y-4">
          {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("Name")}</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unit">{t("Unit")}</Label>
              <Input id="unit" name="unit" placeholder={t("board, sheet, ft...")} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unitCost">{t("Unit cost ($)")}</Label>
              <Input id="unitCost" name="unitCost" type="number" step="0.01" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quantity">{t("Quantity")}</Label>
              <Input id="quantity" name="quantity" type="number" defaultValue={0} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reorderLevel">{t("Reorder level")}</Label>
              <Input id="reorderLevel" name="reorderLevel" type="number" defaultValue={0} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="supplier">{t("Supplier")}</Label>
              <Input id="supplier" name="supplier" />
            </div>
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t("Saving...") : t("Add Material")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
