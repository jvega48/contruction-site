"use client";

import { useState, useTransition } from "react";
import { ArrowRight } from "lucide-react";
import { CustomerPicker, type PickedCustomer } from "@/components/invoicing/customer-picker";
import { Btn, Field, inputCls, Notice, Panel } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";
import { createInvoiceDraft } from "../actions";

export function NewInvoiceStart({
  branches,
  canAddCustomer,
  preset,
}: {
  branches: { id: string; label: string; address: string }[];
  canAddCustomer: boolean;
  preset: PickedCustomer | null;
}) {
  const { t } = useT();
  const [customer, setCustomer] = useState<PickedCustomer | null>(preset);
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const branch = branches.find((b) => b.id === branchId);

  return (
    <div className="space-y-6">
      <Panel title={t("1. Customer")}>
        <CustomerPicker value={customer} onChange={setCustomer} canAdd={canAddCustomer} />
      </Panel>
      <Panel title={t("2. Branch")} description={t("The branch details print at the top of the invoice.")}>
        {branches.length === 0 ? (
          <Notice tone="warn">{t("No active branch. An administrator must add one in Invoices → Settings.")}</Notice>
        ) : (
          <Field label={t("Issuing branch")} htmlFor="branch" hint={branch?.address}>
            <select id="branch" className={inputCls} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
          </Field>
        )}
      </Panel>
      {error && <Notice tone="error">{t(error)}</Notice>}
      <Btn
        variant="primary"
        className="w-full text-base sm:w-auto sm:px-8"
        disabled={!customer || !branchId || pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await createInvoiceDraft({ clientId: customer!.id, branchId });
            if (r?.error) setError(r.error);
          })
        }
      >
        {pending ? t("Creating…") : t("Continue to invoice details")} <ArrowRight />
      </Btn>
    </div>
  );
}
