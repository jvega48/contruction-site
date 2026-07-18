"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createEmployeeRecord } from "./actions";

type State = { error?: string };
type StaffUser = { id: string; fullName: string };

export function NewEmployeeForm({ staff }: { staff: StaffUser[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createEmployeeRecord(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-3">
      <Select name="userId">
        <SelectTrigger className="w-56">
          <SelectValue placeholder="Select staff member" />
        </SelectTrigger>
        <SelectContent>
          {staff.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.fullName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input name="title" placeholder="Job title" className="w-40" />
      <Input name="hourlyRate" type="number" step="0.01" placeholder="Hourly rate" className="w-32" />
      <Input name="hireDate" type="date" className="w-40" />
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Saving..." : "Add Employee Record"}
      </Button>
      {state.error && <p className="w-full text-xs text-destructive">{state.error}</p>}
    </form>
  );
}
