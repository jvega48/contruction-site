"use client";

import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { draftFollowUpEmail } from "../actions";

type State = { error?: string; email?: string };

export function EmailDrafter({ clientId }: { clientId: string }) {
  const [state, formAction, pending] = useActionState<State>(
    async () => (await draftFollowUpEmail(clientId)) ?? {},
    {}
  );

  return (
    <form action={formAction} className="space-y-2 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">AI Follow-Up Email Draft</h3>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          {pending ? "Drafting..." : "Draft Email"}
        </Button>
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.email && (
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{state.email}</p>
      )}
    </form>
  );
}
