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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useT } from "@/lib/admin-i18n/client";
import { createEquipment } from "./actions";

type State = { error?: string; success?: boolean };

export function NewEquipmentDialog() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createEquipment(formData);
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
        {t("Add Equipment")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Add Equipment")}</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="space-y-4">
          {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="name">{t("Name")}</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="type">{t("Type")}</Label>
            <Select name="type" defaultValue="TOOL">
              <SelectTrigger id="type">
                <SelectValue>{(value: string) => t(value)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="VEHICLE">{t("Vehicle")}</SelectItem>
                <SelectItem value="HEAVY_EQUIPMENT">{t("Heavy Equipment")}</SelectItem>
                <SelectItem value="TOOL">{t("Tool")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="serialNumber">{t("Serial number")}</Label>
            <Input id="serialNumber" name="serialNumber" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nextServiceAt">{t("Next service date")}</Label>
            <Input id="nextServiceAt" name="nextServiceAt" type="date" />
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t("Saving...") : t("Add Equipment")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
