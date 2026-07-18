"use client";

import { useActionState } from "react";

type State = { error?: string };

export function ServerForm({
  action,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<{ error?: string } | void>;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, formAction] = useActionState<State, FormData>(
    async (_prev, formData) => (await action(formData)) ?? {},
    {}
  );

  return (
    <form action={formAction} className={className}>
      {state.error && (
        <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
      )}
      {children}
    </form>
  );
}
