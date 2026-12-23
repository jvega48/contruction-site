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
import { createClient } from "./actions";

type State = { error?: string; success?: boolean };

export function NewClientDialog() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createClient(formData);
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
        {t("Add Client")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Add Client / Lead")}</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="space-y-4">
          {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contactName">{t("Contact name")}</Label>
              <Input id="contactName" name="contactName" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">{t("Email")}</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="companyName">{t("Company (optional)")}</Label>
              <Input id="companyName" name="companyName" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">{t("Phone")}</Label>
              <Input id="phone" name="phone" type="tel" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="address">{t("Address")}</Label>
              <Input id="address" name="address" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="source">{t("Source")}</Label>
              <Input id="source" name="source" placeholder={t("Referral, website, etc.")} />
            </div>
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t("Saving...") : t("Save Client")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
