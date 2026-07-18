"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { verifyMfaChallenge } from "./actions";

type State = { error?: string };

export function ChallengeForm({ factorId, redirectTo }: { factorId: string; redirectTo: string }) {
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => (await verifyMfaChallenge(formData)) ?? {},
    {}
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="factorId" value={factorId} />
      <input type="hidden" name="redirectTo" value={redirectTo} />
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <div className="space-y-1.5">
        <Label htmlFor="code">Authentication code</Label>
        <Input id="code" name="code" inputMode="numeric" maxLength={6} placeholder="123456" required />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Verifying..." : "Verify"}
      </Button>
    </form>
  );
}
