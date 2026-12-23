import type { Translate } from "@/lib/admin-i18n/core";
import { PROJECT_CATEGORIES } from "@/lib/projects/service";

/** Built-in project types follow the admin language; types that staff typed stay as written. */
export function categoryLabel(t: Translate, category: string | null): string | null {
  return category && (PROJECT_CATEGORIES as readonly string[]).includes(category) ? t(category) : category;
}
