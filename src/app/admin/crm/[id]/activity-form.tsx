"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useT } from "@/lib/admin-i18n/client";
import { addCrmActivity } from "../actions";

type State = { error?: string; success?: boolean };

export function ActivityForm({ clientId }: { clientId: string }) {
  const { t } = useT();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await addCrmActivity(formData);
      if (result.success) formRef.current?.reset();
      return result;
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-3 rounded-lg border bg-card p-4">
      <input type="hidden" name="clientId" value={clientId} />
      <div className="flex flex-wrap gap-3">
        <Select name="type" defaultValue="note">
          <SelectTrigger className="min-w-36">
            <SelectValue>{(value: string) => t(value)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="call">{t("Call")}</SelectItem>
            <SelectItem value="email">{t("Email")}</SelectItem>
            <SelectItem value="meeting">{t("Meeting")}</SelectItem>
            <SelectItem value="note">{t("Note")}</SelectItem>
            <SelectItem value="follow_up">{t("Follow-up")}</SelectItem>
          </SelectContent>
        </Select>
        <Button type="submit" disabled={pending}>
          {pending ? t("Saving...") : t("Log Activity")}
        </Button>
      </div>
      <Textarea name="notes" placeholder={t("What happened?")} rows={2} required />
      {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
    </form>
  );
}
