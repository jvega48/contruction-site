"use client";

import { useActionState, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/admin-i18n/client";
import { createChangeOrder, toggleChangeOrderApproval } from "../actions";

type ChangeOrder = { id: string; description: string; amount: unknown; approved: boolean };
type State = { error?: string };

function ApproveToggle({ co, projectId }: { co: ChangeOrder; projectId: string }) {
  const { t } = useT();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant={co.approved ? "outline" : "default"}
      disabled={pending}
      onClick={() => startTransition(() => { toggleChangeOrderApproval(co.id, projectId, !co.approved); })}
    >
      {co.approved ? t("Unapprove") : t("Approve")}
    </Button>
  );
}

export function ChangeOrders({ projectId, changeOrders }: { projectId: string; changeOrders: ChangeOrder[] }) {
  const { t } = useT();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createChangeOrder(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <div className="space-y-3">
      <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-3">
        <input type="hidden" name="projectId" value={projectId} />
        <Input name="description" placeholder={t("Change order description")} required className="flex-1" />
        <Input name="amount" type="number" step="0.01" placeholder={t("Amount")} required className="w-32" />
        <Button type="submit" disabled={pending} size="sm">
          {t("Add")}
        </Button>
        {state.error && <p className="w-full text-xs text-destructive">{t(state.error)}</p>}
      </form>

      <div className="space-y-2">
        {changeOrders.length === 0 && <p className="text-sm text-muted-foreground">{t("No change orders.")}</p>}
        {changeOrders.map((co) => (
          <div key={co.id} className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
            <div>
              <p>{co.description}</p>
              <p className="text-xs text-muted-foreground">${Number(co.amount).toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={co.approved ? "secondary" : "outline"}>{co.approved ? t("Approved##change order") : t("Pending##change order")}</Badge>
              <ApproveToggle co={co} projectId={projectId} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
