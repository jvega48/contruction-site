"use client";

import { useActionState, useRef } from "react";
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
import { useT } from "@/lib/admin-i18n/client";
import { createScheduleEntry } from "./actions";

type State = { error?: string; success?: boolean };
type Option = { id: string; name: string };

export function ScheduleForm({
  projects,
  employees,
  equipment,
}: {
  projects: Option[];
  employees: Option[];
  equipment: Option[];
}) {
  const { t } = useT();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createScheduleEntry(formData);
      if (result.success) formRef.current?.reset();
      return result;
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-4 rounded-lg border bg-card p-4">
      {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="projectId">{t("Project")}</Label>
          <Select name="projectId" required>
            <SelectTrigger id="projectId">
              <SelectValue placeholder={t("Select project")} />
            </SelectTrigger>
            <SelectContent>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="employeeId">{t("Employee (optional)")}</Label>
          <Select name="employeeId">
            <SelectTrigger id="employeeId">
              <SelectValue placeholder={t("Unassigned")} />
            </SelectTrigger>
            <SelectContent>
              {employees.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="equipmentId">{t("Equipment (optional)")}</Label>
          <Select name="equipmentId">
            <SelectTrigger id="equipmentId">
              <SelectValue placeholder={t("None")} />
            </SelectTrigger>
            <SelectContent>
              {equipment.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div />
        <div className="space-y-1.5">
          <Label htmlFor="startsAt">{t("Starts at")}</Label>
          <Input id="startsAt" name="startsAt" type="datetime-local" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endsAt">{t("Ends at")}</Label>
          <Input id="endsAt" name="endsAt" type="datetime-local" required />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notes">{t("Notes")}</Label>
        <Input id="notes" name="notes" />
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("Scheduling...") : t("Add to Schedule")}
      </Button>
    </form>
  );
}
