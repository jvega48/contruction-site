"use client";

import { useActionState, useState, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SignaturePad } from "@/components/shared/signature-pad";
import { respondToEstimate } from "./actions";

type State = { error?: string; success?: boolean };

export function ApproveRejectEstimate({ estimateId }: { estimateId: string }) {
  const [open, setOpen] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [approved, setApproved] = useState(false);
  const [approving, startApprove] = useTransition();

  const [rejectState, rejectAction, rejectPending] = useActionState<State>(
    async () => (await respondToEstimate(estimateId, false)) ?? {},
    {}
  );

  function handleSign(dataUrl: string) {
    startApprove(async () => {
      const result = await respondToEstimate(estimateId, true, dataUrl);
      if (result?.error) {
        setApproveError(result.error);
      } else {
        setApproved(true);
        setOpen(false);
      }
    });
  }

  if (approved || rejectState.success) {
    return (
      <p className="rounded-md bg-accent px-4 py-3 text-sm text-accent-foreground">
        You have {approved ? "approved" : "rejected"} this estimate.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-3">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger nativeButton={false} render={<Button className="flex-1" disabled={rejectPending} />}>
            Approve Estimate
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Sign to Approve</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Draw your signature below to approve this estimate and authorize work to begin.
            </p>
            <SignaturePad onSave={handleSign} onCancel={() => setOpen(false)} />
            {approving && <p className="text-sm text-muted-foreground">Submitting...</p>}
          </DialogContent>
        </Dialog>
        <form action={rejectAction} className="flex-1">
          <Button type="submit" variant="outline" className="w-full" disabled={rejectPending}>
            {rejectPending ? "Rejecting..." : "Reject"}
          </Button>
        </form>
      </div>
      {(approveError || rejectState.error) && (
        <p className="text-sm text-destructive">{approveError ?? rejectState.error}</p>
      )}
    </div>
  );
}
