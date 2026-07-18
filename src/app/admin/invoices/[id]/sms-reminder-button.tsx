"use client";

import { useState, useTransition } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendSmsReminder } from "../actions";

export function SmsReminderButton({ invoiceId }: { invoiceId: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await sendSmsReminder(invoiceId);
            setMessage(
              result.success
                ? { type: "success", text: "Reminder sent." }
                : { type: "error", text: result.error ?? "Failed to send." }
            );
          })
        }
      >
        <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
        {pending ? "Sending..." : "Send SMS Reminder"}
      </Button>
      {message && (
        <p className={`text-xs ${message.type === "error" ? "text-destructive" : "text-secondary"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
