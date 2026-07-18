"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { recordPayment } from "../actions";

type State = { error?: string };

export function PaymentForm({ invoiceId }: { invoiceId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await recordPayment(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-3">
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Amount</label>
        <Input name="amount" type="number" step="0.01" required className="w-32" />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Method</label>
        <Select name="method" defaultValue="ACH">
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="STRIPE">Stripe</SelectItem>
            <SelectItem value="PAYPAL">PayPal</SelectItem>
            <SelectItem value="ACH">ACH</SelectItem>
            <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
            <SelectItem value="CASH">Cash</SelectItem>
            <SelectItem value="CHECK">Check</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Input name="reference" placeholder="Reference (optional)" className="w-40" />
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Recording..." : "Record Payment"}
      </Button>
      {state.error && <p className="w-full text-xs text-destructive">{state.error}</p>}
    </form>
  );
}
