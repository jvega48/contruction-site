import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "./badge";

describe("Badge", () => {
  it("renders its children", () => {
    render(<Badge>Overdue</Badge>);
    expect(screen.getByText("Overdue")).toBeInTheDocument();
  });

  it("applies the destructive variant classes", () => {
    render(<Badge variant="destructive">Overdue</Badge>);
    expect(screen.getByText("Overdue")).toHaveClass("bg-destructive/10");
  });

  it("applies the outline variant classes", () => {
    render(<Badge variant="outline">Draft</Badge>);
    expect(screen.getByText("Draft")).toHaveClass("border-border");
  });
});
