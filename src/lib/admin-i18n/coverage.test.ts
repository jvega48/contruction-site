import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { ES, ES_PARTS } from "./es";
import { translate } from "./core";

/**
 * Keeps every admin screen bilingual, including ones added later:
 * 1. no visible English written straight into admin JSX (wrap it in t());
 * 2. every t("…") text has a Spanish entry.
 * For text that must not be translated (brand names, codes), add it to KEEP.
 */
const KEEP = new Set(["J", "CSV", "PDF", "JLRR Construction", "AI", "USD"]);
const TEXT_ATTRS = new Set(["placeholder", "title", "label", "aria-label", "alt", "description", "hint", "pendingLabel", "heading", "subtitle"]);
const ROOTS = ["src/app/admin", "src/components/admin", "src/components/invoicing", "src/components/shared"];
// Shared components that only customer pages use.
const NOT_ADMIN = new Set(["src/components/shared/signature-pad.tsx"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [p.replace(/\\/g, "/")] : [];
  });
}

const wordy = (s: string) => /[A-Za-z]{2}/.test(s) && !KEEP.has(s.trim());

export function scan(only?: string) {
  const raw: string[] = [];
  const missing: string[] = [];
  for (const file of ROOTS.flatMap(files).filter((f) => !NOT_ADMIN.has(f)).filter((f) => !only || new RegExp(only).test(f))) {
    const src = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const at = (n: ts.Node) => `${file}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
    const literal = (n: ts.Node, visit: (n: ts.StringLiteralLike | ts.TemplateExpression) => void): void => {
      if (ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) visit(n);
      else if (ts.isConditionalExpression(n)) [n.whenTrue, n.whenFalse].forEach((x) => literal(x, visit));
      else if (ts.isBinaryExpression(n)) {
        if (n.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) literal(n.left, visit);
        literal(n.right, visit);
      } else if (ts.isParenthesizedExpression(n)) literal(n.expression, visit);
    };
    const flag = (n: ts.StringLiteralLike | ts.TemplateExpression) => {
      const text = ts.isStringLiteralLike(n) ? n.text : [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(" ");
      if (wordy(text)) raw.push(`${at(n)} ${text.trim().slice(0, 80)}`);
    };
    const walk = (n: ts.Node) => {
      if (ts.isJsxText(n) && wordy(n.text)) raw.push(`${at(n)} ${n.text.trim().slice(0, 80)}`);
      if (ts.isJsxExpression(n) && n.expression && !ts.isJsxAttribute(n.parent)) literal(n.expression, flag);
      if (ts.isJsxAttribute(n) && TEXT_ATTRS.has(n.name.getText()) && n.initializer) {
        if (ts.isStringLiteral(n.initializer)) flag(n.initializer);
        else if (ts.isJsxExpression(n.initializer) && n.initializer.expression) literal(n.initializer.expression, flag);
      }
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "t" && n.arguments[0]) {
        literal(n.arguments[0], (a) => {
          if (ts.isTemplateExpression(a)) raw.push(`${at(a)} use t("… {name}", { name }) instead of a template string`);
          else if (!Object.hasOwn(ES, a.text) && translate("es", a.text) === a.text) missing.push(`${at(a)} ${a.text}`);
        });
      }
      ts.forEachChild(n, walk);
    };
    walk(src);
  }
  return { raw, missing };
}

describe("admin language", () => {
  const only = process.env.I18N_ONLY;
  const { raw, missing } = scan(only);
  // I18N_OUT=<file> writes the full list, which test output would shorten.
  if (process.env.I18N_OUT) writeFileSync(process.env.I18N_OUT, [...raw.map((r) => `RAW ${r}`), ...missing.map((m) => `MISSING ${m}`)].join("\n") + "\n");
  it("has no untranslated text on admin screens", () => expect(raw).toEqual([]));
  it("has Spanish for every text used", () => expect(missing).toEqual([]));

  it("never gives one text two different translations", () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const part of Object.values(ES_PARTS))
      for (const [k, v] of Object.entries(part)) {
        if (seen.has(k) && seen.get(k) !== v) clashes.push(`${k}: ${seen.get(k)} / ${v}`);
        seen.set(k, v);
      }
    expect(clashes).toEqual([]);
  });

  it("keeps the same {values} in both languages", () => {
    const vars = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
    expect(Object.entries(ES).filter(([k, v]) => !v.trim() || vars(k) !== vars(v)).map(([k]) => k)).toEqual([]);
  });

  it("translates, fills values, matches finished messages and falls back to English", () => {
    expect(translate("en", "Save changes")).toBe("Save changes");
    expect(translate("es", "Save changes")).toBe("Guardar cambios");
    expect(translate("es", "Enter {n} or more.", { n: 5 })).toBe("Escriba 5 o más.");
    expect(translate("es", "Enter 5 or more.")).toBe("Escriba 5 o más.");
    expect(translate("en", "Open##invoice")).toBe("Open");
    expect(translate("es", "Not in the dictionary")).toBe("Not in the dictionary");
  });
});
