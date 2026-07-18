"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendMessage } from "./actions";

type State = { error?: string; success?: boolean };

export function MessageForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await sendMessage(formData);
      if (result.success) {
        formRef.current?.reset();
      }
      return result;
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="flex items-end gap-3">
      <Textarea
        name="body"
        placeholder="Message your project manager..."
        rows={2}
        required
        className="flex-1"
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Sending..." : "Send"}
      </Button>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
