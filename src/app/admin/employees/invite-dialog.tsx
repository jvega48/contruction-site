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
import { UserPlus } from "lucide-react";
import { useT } from "@/lib/admin-i18n/client";
import { inviteStaffMember } from "./actions";

type State = { error?: string; success?: boolean; message?: string };

export function InviteStaffDialog() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => (await inviteStaffMember(formData)) ?? {},
    {}
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <UserPlus className="mr-1.5 h-4 w-4" />
        {t("Invite Staff")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Invite Staff Member")}</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="space-y-4">
          {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
          {state.success && state.message && (
            <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">{t(state.message)}</p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="fullName">{t("Full name")}</Label>
            <Input id="fullName" name="fullName" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">{t("Email")}</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role">{t("Role")}</Label>
            <Select name="role" defaultValue="EMPLOYEE">
              <SelectTrigger id="role">
                <SelectValue>{(value: string) => t(value)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OFFICE_MANAGER">{t("Office Manager")}</SelectItem>
                <SelectItem value="PROJECT_MANAGER">{t("Project Manager")}</SelectItem>
                <SelectItem value="ESTIMATOR">{t("Estimator")}</SelectItem>
                <SelectItem value="FOREMAN">{t("Foreman")}</SelectItem>
                <SelectItem value="EMPLOYEE">{t("Employee")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t("Inviting...") : t("Send Invite")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
