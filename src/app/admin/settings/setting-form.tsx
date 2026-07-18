"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { upsertSetting } from "./actions";

type State = { error?: string };

export function SettingForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await upsertSetting(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-3">
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Key</label>
        <Input name="key" placeholder="company.taxRate" className="w-52" required />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Value (text or JSON)</label>
        <Input name="value" placeholder="4.5" className="w-52" required />
      </div>
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Saving..." : "Save Setting"}
      </Button>
      {state.error && <p className="w-full text-xs text-destructive">{state.error}</p>}
    </form>
  );
}
