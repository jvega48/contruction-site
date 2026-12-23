import { common } from "./common";
import { projects } from "./projects";
import { invoiceDetail } from "./invoice-detail";
import { billing } from "./billing";
import { operations } from "./operations";
import { office } from "./office";

/** One file per admin area. Text used in several areas belongs in common. */
export const ES_PARTS = { common, projects, invoiceDetail, billing, operations, office };
export const ES: Record<string, string> = Object.assign({}, ...Object.values(ES_PARTS));
