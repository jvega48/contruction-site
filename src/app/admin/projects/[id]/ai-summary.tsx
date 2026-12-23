"use client";

import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/admin-i18n/client";
import { generateProjectSummary } from "../actions";

type State = { error?: string; summary?: string };

export function AiSummary({ projectId }: { projectId: string }) {
  const { t } = useT();
  const [state, formAction, pending] = useActionState<State>(
    async () => (await generateProjectSummary(projectId)) ?? {},
    {}
  );

  return (
    <form action={formAction} className="space-y-2 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t("AI Project Summary")}</h3>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          {pending ? t("Generating...") : t("Generate Summary")}
        </Button>
      </div>
      {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
      {state.summary && <p className="text-sm text-muted-foreground">{state.summary}</p>}
    </form>
  );
}
