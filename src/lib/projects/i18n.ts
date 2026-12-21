/**
 * English/Spanish text for the public Projects section. Client-safe: no
 * database imports. English is the default and the fallback for anything
 * that has no Spanish yet.
 */
import type { PhotoCategoryValue } from "./photo-categories";
import { PROJECT_TRANSLATIONS_ES, type ProjectTextFields } from "./translations/es";

export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";
/** Remembers the visitor's choice across project pages and visits. Not sensitive. */
export const LANG_COOKIE = "jlrr-lang";

export function parseLang(value: string | null | undefined): Lang {
  return value === "es" ? "es" : DEFAULT_LANG;
}

/** A piece of text in both languages. */
export type Bi = { en: string; es: string };
export const bi = (en: string, es?: string | null): Bi => ({ en, es: es || en });

export const UI = {
  portfolioTitle: bi("Our Portfolio", "Nuestro portafolio"),
  portfolioIntro: (company: string) => bi(`Completed projects by ${company}.`, `Proyectos realizados por ${company}.`),
  categoriesNav: bi("Project categories", "Categorías de proyectos"),
  all: bi("All", "Todos"),
  noneInCategory: bi("No published projects in this category.", "No hay proyectos publicados en esta categoría."),
  seeAll: bi("See all projects", "Ver todos los proyectos"),
  emptyTitle: bi("Our project gallery has not been published yet", "Nuestra galería de proyectos aún no se ha publicado"),
  emptyBody: bi(
    "To ask about our work or discuss your own project, get in touch with us directly.",
    "Para preguntar sobre nuestro trabajo o platicar sobre su proyecto, comuníquese directamente con nosotros.",
  ),
  allProjects: bi("All projects", "Todos los proyectos"),
  beforeAfter: bi("Before & After", "Antes y después"),
  before: bi("Before", "Antes"),
  after: bi("After", "Después"),
  during: bi("During construction", "Durante la construcción"),
  morePhotos: bi("More photos", "Más fotos"),
  photos: bi("Photos", "Fotos"),
  scope: bi("Scope of work", "Alcance del trabajo"),
  materials: bi("Materials and services", "Materiales y servicios"),
  photoCount: (n: number) => bi(`${n} photos`, `${n} fotos`),
  languageGroup: bi("Language", "Idioma"),
} as const;

export const PHOTO_LABEL: Record<PhotoCategoryValue, Bi> = {
  BEFORE: UI.before,
  AFTER: UI.after,
  DURING: UI.during,
  OTHER: bi("Other", "Otra"),
};

/** Spanish names for the admin's project types. Unknown types stay as typed. */
const CATEGORY_ES: Record<string, string> = {
  residential: "Residencial",
  commercial: "Comercial",
  roofing: "Techos",
  remodeling: "Remodelación",
  renovation: "Renovación",
  "new construction": "Construcción nueva",
  concrete: "Concreto",
  industrial: "Industrial",
  repairs: "Reparaciones",
  other: "Otro",
};

export function categoryText(category: string): Bi {
  return bi(category, CATEGORY_ES[category.trim().toLowerCase()]);
}

export function completionText(d: Date | null): Bi | null {
  if (!d) return null;
  const fmt = (locale: string) => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
  return bi(`Completed ${fmt("en-US")}`, `Terminado en ${fmt("es-US")}`);
}

type LiveText = { id: string; name: string; summary: string | null; description: string | null };
export type ProjectText = { name: Bi; summary: Bi | null; description: Bi | null };

/**
 * A project's text in both languages. Each Spanish field is used only while
 * the live English still matches the text it was translated from; otherwise
 * that field shows in English. The English is never changed.
 */
export function projectText(project: LiveText, translations = PROJECT_TRANSLATIONS_ES): ProjectText {
  const entry = translations[project.id];
  const pick = (field: keyof ProjectTextFields, live: string | null): Bi | null => {
    if (!live) return null;
    const fresh = entry && entry.source[field] === live ? entry.es[field] : undefined;
    return bi(live, fresh);
  };
  return {
    name: pick("name", project.name)!,
    summary: pick("summary", project.summary),
    description: pick("description", project.description),
  };
}
