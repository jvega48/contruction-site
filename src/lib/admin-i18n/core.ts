/**
 * Admin portal language (English / Español) for employees.
 *
 * The English text is the key: `t("Save changes")`. Spanish lives in ./es/*.ts.
 * - Values: `t("{n} photos", { n: 3 })`.
 * - Same English, different Spanish: add a note after "##", e.g. `t("Open##invoice")`.
 *   The note is never shown.
 * - Server actions keep returning plain English messages. The screen shows them
 *   with `t(message)`: entries with {placeholders} also match text that is
 *   already filled in ("Keep this under 160 characters.").
 *
 * This is for interface text only. Never pass project text, names, notes or
 * anything else a person typed through t(), and never store its result.
 */
import { ES } from "./es";

export const ADMIN_LANGS = ["en", "es"] as const;
export type AdminLang = (typeof ADMIN_LANGS)[number];
export const ADMIN_LANG_COOKIE = "jlrr-admin-lang";
export const parseAdminLang = (v: string | null | undefined): AdminLang => (v === "es" ? "es" : "en");

export type Vars = Record<string, string | number>;
export type Translate = (text: string, vars?: Vars) => string;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

let patterns: { re: RegExp; names: string[]; es: string }[] | null = null;
function matchPattern(text: string): string | null {
  patterns ??= Object.entries(ES)
    .filter(([k]) => /\{\w+\}/.test(k) && /[A-Za-z]{2}/.test(k.replace(/\{\w+\}/g, "")))
    .sort(([a], [b]) => b.replace(/\{\w+\}/g, "").length - a.replace(/\{\w+\}/g, "").length)
    .map(([k, es]) => {
      const names: string[] = [];
      const re = k
        .replace(/##.*$/, "")
        .split(/(\{\w+\})/)
        .map((part) => {
          const m = /^\{(\w+)\}$/.exec(part);
          if (!m) return escape(part);
          names.push(m[1]);
          return "([\\s\\S]+?)";
        })
        .join("");
      return { re: new RegExp(`^${re}$`), names, es };
    });
  for (const p of patterns) {
    const m = p.re.exec(text);
    if (m) return fill(p.es, Object.fromEntries(p.names.map((n, i) => [n, ES[m[i + 1]] ?? m[i + 1]])));
  }
  return null;
}

export function translate(lang: AdminLang, text: string, vars?: Vars): string {
  if (lang === "es") {
    const es = Object.hasOwn(ES, text) ? ES[text] : null;
    if (es !== null) return fill(es, vars);
    if (!vars) {
      const m = matchPattern(text);
      if (m !== null) return m;
    }
  }
  return fill(text.replace(/##.*$/, ""), vars);
}

/** Locale for dates in the admin. Money keeps US formatting in both languages. */
export const dateLocale = (lang: AdminLang) => (lang === "es" ? "es-US" : "en-US");
