"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/admin-i18n/client";
import { upsertSetting } from "./actions";

type State = { error?: string };

export function SettingForm() {
  const { t } = useT();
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
        <label className="text-xs text-muted-foreground">{t("Key")}</label>
        <Input name="key" placeholder={t("company.taxRate")} className="w-52" required />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">{t("Value (text or JSON)")}</label>
        <Input name="value" placeholder="4.5" className="w-52" required />
      </div>
      <Button type="submit" disabled={pending} size="sm">
        {pending ? t("Saving...") : t("Save Setting")}
      </Button>
      {state.error && <p className="w-full text-xs text-destructive">{t(state.error)}</p>}
    </form>
  );
}
