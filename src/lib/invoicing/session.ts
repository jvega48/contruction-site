import { notFound } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { can, ForbiddenError, type InvoicingAction } from "./permissions";

/** Staff session that is allowed `action`; throws for server actions. */
export async function requireInvoicing(action: InvoicingAction) {
  const session = await getAdminSession();
  if (!can(session.dbUser.role, action)) throw new ForbiddenError(action);
  return session;
}

/** For pages and routes: a role without access gets a 404, not a hint that the page exists. */
export async function requireInvoicingPage(action: InvoicingAction) {
  const session = await getAdminSession();
  if (!can(session.dbUser.role, action)) notFound();
  return session;
}
