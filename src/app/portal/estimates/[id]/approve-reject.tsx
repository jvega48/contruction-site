"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { respondToEstimate } from "./actions";

type State = { error?: string; success?: boolean };

export function ApproveRejectEstimate({ estimateId }: { estimateId: string }) {
  const [approveState, approveAction, approvePending] = useActionState<State>(
    async () => (await respondToEstimate(estimateId, true)) ?? {},
    {}
  );
  const [rejectState, rejectAction, rejectPending] = useActionState<State>(
    async () => (await respondToEstimate(estimateId, false)) ?? {},
    {}
  );

  const error = approveState.error ?? rejectState.error;
  const success = approveState.success ? "approved" : rejectState.success ? "rejected" : null;

  if (success) {
    return (
      <p className="rounded-md bg-accent px-4 py-3 text-sm text-accent-foreground">
        You have {success} this estimate.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-3">
        <form action={approveAction} className="flex-1">
          <Button type="submit" className="w-full" disabled={approvePending || rejectPending}>
            {approvePending ? "Approving..." : "Approve Estimate"}
          </Button>
        </form>
        <form action={rejectAction} className="flex-1">
          <Button type="submit" variant="outline" className="w-full" disabled={approvePending || rejectPending}>
            {rejectPending ? "Rejecting..." : "Reject"}
          </Button>
        </form>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
