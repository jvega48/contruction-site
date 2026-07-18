"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { createInvoiceCheckout } from "./actions";

type State = { error?: string };

export function InvoicePayButton({ invoiceId, amountDue }: { invoiceId: string; amountDue: number }) {
  const [state, formAction, pending] = useActionState<State>(
    async () => (await createInvoiceCheckout(invoiceId)) ?? {},
    {}
  );

  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Redirecting..." : `Pay $${amountDue.toLocaleString()} Now`}
      </Button>
      {state.error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
      )}
    </form>
  );
}
