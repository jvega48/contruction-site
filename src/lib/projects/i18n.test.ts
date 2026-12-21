import { describe, expect, it } from "vitest";
import { categoryText, completionText, parseLang, PHOTO_LABEL, projectText } from "./i18n";
import { PROJECT_TRANSLATIONS_ES } from "./translations/es";

describe("portfolio language", () => {
  it("defaults to English for anything but es", () => {
    expect(parseLang(undefined)).toBe("en");
    expect(parseLang("fr")).toBe("en");
    expect(parseLang("es")).toBe("es");
  });

  it("translates photo labels and project types, keeping unknown types", () => {
    expect(PHOTO_LABEL.BEFORE.es).toBe("Antes");
    expect(PHOTO_LABEL.DURING.es).toBe("Durante la construcción");
    expect(PHOTO_LABEL.AFTER.es).toBe("Después");
    expect(categoryText("Remodeling").es).toBe("Remodelación");
    expect(categoryText("Custom Type")).toEqual({ en: "Custom Type", es: "Custom Type" });
  });

  it("formats completion dates in both languages", () => {
    expect(completionText(new Date("2026-03-15T00:00:00Z"))).toEqual({ en: "Completed March 2026", es: "Terminado en marzo de 2026" });
    expect(completionText(null)).toBeNull();
  });

  it("uses Spanish while the English is unchanged and falls back field by field", () => {
    const [id, t] = Object.entries(PROJECT_TRANSLATIONS_ES)[0];
    const live = { id, name: t.source.name, summary: t.source.summary!, description: t.source.description! };
    expect(projectText(live).name).toEqual({ en: t.source.name, es: t.es.name });
    const edited = projectText({ ...live, summary: "Edited in the admin." });
    expect(edited.summary).toEqual({ en: "Edited in the admin.", es: "Edited in the admin." });
    expect(edited.description!.es).toBe(t.es.description);
    expect(projectText({ ...live, id: "no-translation" }).name).toEqual({ en: live.name, es: live.name });
    expect(projectText({ ...live, summary: null }).summary).toBeNull();
  });

  it("has a complete Spanish entry for each of the 15 projects", () => {
    const entries = Object.values(PROJECT_TRANSLATIONS_ES);
    expect(entries).toHaveLength(15);
    for (const { source, es } of entries) {
      for (const f of ["name", "summary", "description"] as const) {
        expect(source[f], f).toBeTruthy();
        expect(es[f], f).toBeTruthy();
        expect(es[f]).not.toBe(source[f]);
      }
    }
  });

  it("keeps the approved wording rules in Spanish too", () => {
    const j = PROJECT_TRANSLATIONS_ES["e5913e4f-f70e-4c58-a93c-1b3dbc4df8b4"];
    expect(j.es.description).toContain("cubiertas nuevas");
    expect(j.es.description).not.toMatch(/piedra/i);
    const m = PROJECT_TRANSLATIONS_ES["c27ae989-7b7f-4acd-bb49-a4bf46285c5e"];
    expect(`${m.es.summary} ${m.es.description}`).not.toMatch(/durader|resistente/i);
  });
});
