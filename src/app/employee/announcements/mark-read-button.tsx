"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { markNotificationRead } from "../actions";

export function MarkReadButton({ notificationId }: { notificationId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => startTransition(() => { markNotificationRead(notificationId); })}
    >
      Mark as read
    </Button>
  );
}
