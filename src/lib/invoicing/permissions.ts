/**
 * Who may do what in invoicing. Checked on the server in every action and
 * route; the UI only hides what a role can't use.
 */
export type InvoicingAction =
  | "invoices.view"
  | "invoices.edit" // create and edit drafts, photos, issue, duplicate, revise, share
  | "payments.record" // record and reverse payments
  | "invoices.void"
  | "customers.edit"
  | "catalog.edit"
  | "settings.edit" // branches, numbering, defaults
  | "projects.view" // project administration (staff only)
  | "projects.edit" // create/edit projects, upload photos, link invoices
  | "projects.publish"; // publish, unpublish, archive on the public website

const MATRIX: Record<InvoicingAction, readonly string[]> = {
  "invoices.view": ["ADMINISTRATOR", "OFFICE_MANAGER", "PROJECT_MANAGER", "ESTIMATOR"],
  "invoices.edit": ["ADMINISTRATOR", "OFFICE_MANAGER", "ESTIMATOR"],
  "payments.record": ["ADMINISTRATOR", "OFFICE_MANAGER"],
  "invoices.void": ["ADMINISTRATOR", "OFFICE_MANAGER"],
  "customers.edit": ["ADMINISTRATOR", "OFFICE_MANAGER", "ESTIMATOR"],
  "catalog.edit": ["ADMINISTRATOR", "OFFICE_MANAGER"],
  "settings.edit": ["ADMINISTRATOR"],
  "projects.view": ["ADMINISTRATOR", "OFFICE_MANAGER", "PROJECT_MANAGER", "ESTIMATOR"],
  "projects.edit": ["ADMINISTRATOR", "OFFICE_MANAGER", "PROJECT_MANAGER"],
  "projects.publish": ["ADMINISTRATOR", "OFFICE_MANAGER"],
};

export function can(role: string, action: InvoicingAction): boolean {
  return MATRIX[action].includes(role);
}

export class ForbiddenError extends Error {
  constructor(action: InvoicingAction) {
    super(`Your role is not allowed to do this (${action}).`);
  }
}
