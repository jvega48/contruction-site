import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminLanguageProvider, AdminLanguageToggle, useT } from "./client";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

function Form() {
  const { t } = useT();
  return (
    <label>
      {t("Name")}
      <input defaultValue="" />
    </label>
  );
}

describe("AdminLanguageToggle", () => {
  it("switches in place and keeps what was typed", () => {
    render(
      <AdminLanguageProvider initial="en">
        <AdminLanguageToggle />
        <Form />
      </AdminLanguageProvider>,
    );
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Unsaved work" } });
    fireEvent.click(screen.getByRole("button", { name: "Español" }));
    expect(screen.getByLabelText("Nombre")).toHaveValue("Unsaved work");
    expect(screen.getByRole("group", { name: "Idioma" })).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("is English outside the admin", () => {
    render(<Form />);
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });
});
