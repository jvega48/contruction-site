"use client";

import { createContext, useCallback, useContext, useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { DEFAULT_LANG, LANG_COOKIE, LANGS, UI, type Bi, type Lang } from "@/lib/projects/i18n";

type LanguageState = { lang: Lang; setLang: (lang: Lang) => void };

// Outside a provider everything renders in English.
const LanguageContext = createContext<LanguageState>({ lang: DEFAULT_LANG, setLang: () => {} });

export const useLang = () => useContext(LanguageContext);

/**
 * Holds the visitor's language for the Projects section. The server reads the
 * cookie for `initial`, so pages render in the chosen language on first load;
 * switching updates the page in place, with no reload.
 */
export function LanguageProvider({ initial = DEFAULT_LANG, children }: { initial?: Lang; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);
  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      <div lang={lang}>{children}</div>
    </LanguageContext.Provider>
  );
}

/** Renders the text in the current language. */
export function T({ text }: { text: Bi }) {
  return <>{text[useLang().lang]}</>;
}

/** Text split into paragraphs at blank lines, in the current language. */
export function LocalizedParagraphs({ text }: { text: Bi }) {
  const paragraphs = text[useLang().lang]
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </>
  );
}

/** An <img> whose alt text follows the current language. */
export function LocalizedImg({ alt, ...props }: Omit<ComponentProps<"img">, "alt"> & { alt: Bi }) {
  const { lang } = useLang();
  // eslint-disable-next-line @next/next/no-img-element -- served by our own private-storage route
  return <img {...props} alt={alt[lang]} />;
}

const LANG_NAME: Record<Lang, string> = { en: "English", es: "Español" };

/** English / Español switch. Buttons with aria-pressed, so keyboard and screen readers get the state. */
export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label={UI.languageGroup[lang]}
      className={cn("inline-flex rounded-full border border-border bg-card p-1 text-sm shadow-sm", className)}
      data-testid="language-toggle"
    >
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={cn(
            "rounded-full px-3.5 py-1.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
            lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {LANG_NAME[l]}
        </button>
      ))}
    </div>
  );
}
