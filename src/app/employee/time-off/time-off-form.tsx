"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestTimeOff } from "../actions";

type State = { error?: string; success?: boolean };

export function TimeOffForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await requestTimeOff(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-4 rounded-lg border bg-card p-4">
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p className="text-sm text-secondary">Request submitted.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="startDate">Start date</Label>
          <Input id="startDate" name="startDate" type="date" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate">End date</Label>
          <Input id="endDate" name="endDate" type="date" required />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reason">Reason (optional)</Label>
        <Textarea id="reason" name="reason" rows={2} />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Submitting..." : "Request Time Off"}
      </Button>
    </form>
  );
}
