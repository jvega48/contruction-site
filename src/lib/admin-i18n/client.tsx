"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ADMIN_LANG_COOKIE, ADMIN_LANGS, parseAdminLang, translate, type AdminLang, type Translate } from "./core";

type State = { lang: AdminLang; setLang: (lang: AdminLang) => void };
// Outside the admin (for example a shared component on a customer page) everything stays in English.
const AdminLanguageContext = createContext<State>({ lang: "en", setLang: () => {} });

/** `const { t, lang } = useT();` in admin client components. */
export function useT(): { t: Translate; lang: AdminLang } {
  const { lang } = useContext(AdminLanguageContext);
  return useMemo(() => ({ lang, t: (text, vars) => translate(lang, text, vars) }), [lang]);
}

/** Browser messages such as "Please fill out this field" in the admin language. */
function validityMessage(el: HTMLInputElement, t: Translate): string {
  const v = el.validity;
  if (v.valueMissing) return el.type === "checkbox" ? t("Check this box to continue.") : el.tagName === "SELECT" ? t("Choose an option.") : t("Fill in this field.");
  if (v.typeMismatch) return el.type === "email" ? t("Enter a valid email address.") : el.type === "url" ? t("Enter a valid web address.") : t("Check this value.");
  if (v.tooShort) return t("Use at least {n} characters.", { n: el.minLength });
  if (v.rangeUnderflow) return t("Enter {n} or more.", { n: el.min });
  if (v.rangeOverflow) return t("Enter {n} or less.", { n: el.max });
  return t("Check this value.");
}

/**
 * Holds the language for the whole admin portal. Switching updates client
 * components in place and refreshes the server-rendered parts without a page
 * reload, so text typed into forms is kept.
 */
export function AdminLanguageProvider({ initial, children }: { initial: AdminLang; children: React.ReactNode }) {
  const router = useRouter();
  const [lang, setState] = useState<AdminLang>(initial);
  const setLang = useCallback(
    (next: AdminLang) => {
      document.cookie = `${ADMIN_LANG_COOKIE}=${next}; path=/admin; max-age=31536000; samesite=lax`;
      setState(next);
      router.refresh();
    },
    [router],
  );

  // The choice may have been changed in another tab. Follow it, so one screen never mixes languages.
  const pathname = usePathname();
  useEffect(() => {
    const sync = () => {
      const saved = new RegExp(`(?:^|; )${ADMIN_LANG_COOKIE}=(\\w+)`).exec(document.cookie);
      if (!saved || parseAdminLang(saved[1]) === lang) return;
      setState(parseAdminLang(saved[1]));
      router.refresh();
    };
    sync();
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [lang, pathname, router]);

  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang;
    const t: Translate = (text, vars) => translate(lang, text, vars);
    const onInvalid = (e: Event) => {
      const el = e.target as HTMLInputElement;
      if (el.validity.customError) return;
      el.setCustomValidity(validityMessage(el, t));
      const clear = () => {
        el.setCustomValidity("");
        el.removeEventListener("input", clear);
        el.removeEventListener("change", clear);
        el.removeEventListener("blur", clear);
      };
      el.addEventListener("input", clear);
      el.addEventListener("change", clear);
      el.addEventListener("blur", clear);
    };
    document.addEventListener("invalid", onInvalid, true);
    return () => {
      document.documentElement.lang = previous;
      document.removeEventListener("invalid", onInvalid, true);
    };
  }, [lang]);

  return <AdminLanguageContext.Provider value={useMemo(() => ({ lang, setLang }), [lang, setLang])}>{children}</AdminLanguageContext.Provider>;
}

const LANG_NAME: Record<AdminLang, string> = { en: "English", es: "Español" };

export function AdminLanguageToggle({ className }: { className?: string }) {
  const { lang, setLang } = useContext(AdminLanguageContext);
  const { t } = useT();
  return (
    <div role="group" aria-label={t("Language")} data-testid="admin-language-toggle" className={cn("inline-flex rounded-full border bg-background p-0.5 text-xs", className)}>
      {ADMIN_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => l !== lang && setLang(l)}
          className={cn(
            "min-h-8 flex-1 rounded-full px-3 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {LANG_NAME[l]}
        </button>
      ))}
    </div>
  );
}
