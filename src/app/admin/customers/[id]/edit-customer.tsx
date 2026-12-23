"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { useT } from "@/lib/admin-i18n/client";
import { CustomerForm, type CustomerFormValues } from "@/components/invoicing/customer-form";
import { Btn, Panel } from "@/components/invoicing/ui";

export function EditCustomer({ id, initial }: { id: string; initial: CustomerFormValues }) {
  const { t } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!open) return <Btn onClick={() => setOpen(true)}><Pencil /> {t("Edit customer")}</Btn>;
  return (
    <Panel title={t("Edit customer")} className="w-full">
      <CustomerForm
        customerId={id}
        initial={initial}
        onSaved={() => {
          setOpen(false);
          router.refresh();
        }}
        onCancel={() => setOpen(false)}
      />
    </Panel>
  );
}
