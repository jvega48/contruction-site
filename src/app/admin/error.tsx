"use client";

import { useEffect } from "react";
import { Btn } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-2xl font-bold">{t("Something went wrong")}</h1>
      <p className="mb-6 mt-2 text-muted-foreground">{t("Your last action may not have been saved. Try again.")}</p>
      <Btn variant="primary" onClick={reset}>{t("Try again")}</Btn>
    </div>
  );
}
