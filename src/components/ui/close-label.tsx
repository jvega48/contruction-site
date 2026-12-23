"use client"

import { useT } from "@/lib/admin-i18n/client"

/** "Close" in the admin language (always English outside the admin). */
export function CloseLabel() {
  return <>{useT().t("Close")}</>
}
