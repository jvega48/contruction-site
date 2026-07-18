"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createDailyLog } from "../actions";

type State = { error?: string };

export function DailyLogForm({ projectId }: { projectId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createDailyLog(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-2 rounded-lg border bg-card p-3">
      <input type="hidden" name="projectId" value={projectId} />
      <div className="flex gap-2">
        <Input name="weather" placeholder="Weather (optional)" className="w-48" />
        <Button type="submit" disabled={pending} size="sm">
          {pending ? "Saving..." : "Add Log"}
        </Button>
      </div>
      <Textarea name="notes" placeholder="Today's progress notes..." rows={2} required />
      {state.error && <p className="text-xs text-destructive">{state.error}</p>}
    </form>
  );
}
