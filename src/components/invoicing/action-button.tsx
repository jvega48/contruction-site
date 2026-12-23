"use client";

import { useState, useTransition } from "react";
import { useT } from "@/lib/admin-i18n/client";
import { btn, type BtnVariant } from "./ui";

/** Runs a server action from a button and shows its error, if any. */
export function ActionButton({
  action,
  children,
  variant = "outline",
  className,
  pendingLabel,
}: {
  action: () => Promise<{ error?: string } | void>;
  children: React.ReactNode;
  variant?: BtnVariant;
  className?: string;
  pendingLabel?: string;
}) {
  const { t } = useT();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        className={btn(variant, className)}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await action();
            if (r && r.error) setError(r.error);
          })
        }
      >
        {pending && pendingLabel ? pendingLabel : children}
      </button>
      {error && <span role="alert" className="mt-1 max-w-xs text-xs text-destructive">{t(error)}</span>}
    </span>
  );
}
