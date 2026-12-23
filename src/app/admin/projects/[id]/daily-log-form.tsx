"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/admin-i18n/client";
import { createDailyLog } from "../actions";

type State = { error?: string };

export function DailyLogForm({ projectId }: { projectId: string }) {
  const { t } = useT();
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
        <Input name="weather" placeholder={t("Weather (optional)")} className="w-48" />
        <Button type="submit" disabled={pending} size="sm">
          {pending ? t("Saving...") : t("Add Log")}
        </Button>
      </div>
      <Textarea name="notes" placeholder={t("Today's progress notes...")} rows={2} required />
      {state.error && <p className="text-xs text-destructive">{t(state.error)}</p>}
    </form>
  );
}
