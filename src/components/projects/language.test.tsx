import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, LanguageToggle, T } from "./language";
import { UI } from "@/lib/projects/i18n";

function Page({ initial }: { initial?: "en" | "es" }) {
  return (
    <LanguageProvider initial={initial}>
      <LanguageToggle />
      <h1>
        <T text={UI.portfolioTitle} />
      </h1>
    </LanguageProvider>
  );
}

describe("LanguageToggle", () => {
  it("starts in English and switches both ways without a reload", () => {
    document.cookie = "jlrr-lang=; path=/; max-age=0";
    render(<Page />);
    const en = screen.getByRole("button", { name: "English" });
    const es = screen.getByRole("button", { name: "Español" });
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    expect(en).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading")).toHaveTextContent("Our Portfolio");

    fireEvent.click(es);
    expect(es).toHaveAttribute("aria-pressed", "true");
    expect(en).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading")).toHaveTextContent("Nuestro portafolio");
    expect(screen.getByRole("heading").closest("[lang]")).toHaveAttribute("lang", "es");
    expect(document.cookie).toContain("jlrr-lang=es");

    fireEvent.click(en);
    expect(screen.getByRole("heading")).toHaveTextContent("Our Portfolio");
    expect(document.cookie).toContain("jlrr-lang=en");
  });

  it("starts in the saved language", () => {
    render(<Page initial="es" />);
    expect(screen.getByRole("heading")).toHaveTextContent("Nuestro portafolio");
    expect(screen.getByRole("group", { name: "Idioma" })).toBeInTheDocument();
  });
});
