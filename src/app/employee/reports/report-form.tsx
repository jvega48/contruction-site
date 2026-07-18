"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { submitDailyReport } from "../actions";

type State = { error?: string; success?: boolean };
type Project = { id: string; name: string };

export function ReportForm({ projects }: { projects: Project[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await submitDailyReport(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-3 rounded-lg border bg-card p-4">
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p className="text-sm text-secondary">Report submitted.</p>}
      <div className="flex gap-2">
        <Select name="projectId" required>
          <SelectTrigger className="flex-1">
            <SelectValue placeholder="Select project" />
          </SelectTrigger>
          <SelectContent>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input name="weather" placeholder="Weather (optional)" className="w-40" />
      </div>
      <Textarea name="notes" placeholder="What did you work on today?" rows={3} required />
      <Button type="submit" disabled={pending}>
        {pending ? "Submitting..." : "Submit Report"}
      </Button>
    </form>
  );
}
