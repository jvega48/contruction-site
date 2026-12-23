import { cache } from "react";
import { cookies } from "next/headers";
import { ADMIN_LANG_COOKIE, parseAdminLang, translate, type AdminLang, type Translate } from "./core";

/** The signed-in employee's admin language, for server components. */
export const getAdminLang = cache(async (): Promise<AdminLang> => parseAdminLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value));

/** `const { t, lang } = await getT();` in admin server components. */
export const getT = cache(async (): Promise<{ t: Translate; lang: AdminLang }> => {
  const lang = await getAdminLang();
  return { lang, t: (text, vars) => translate(lang, text, vars) };
});
