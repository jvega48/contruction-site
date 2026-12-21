import { cookies } from "next/headers";
import { LanguageProvider } from "@/components/projects/language";
import { LANG_COOKIE, parseLang } from "@/lib/projects/i18n";

/**
 * Shared by the portfolio list and project pages, so the English/Español
 * choice stays in place while moving between them. The cookie lets a full
 * page load start in the chosen language.
 */
export default async function PortfolioLayout({ children }: { children: React.ReactNode }) {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return <LanguageProvider initial={lang}>{children}</LanguageProvider>;
}
