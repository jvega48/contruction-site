import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminLanguageProvider, AdminLanguageToggle, useT } from "./client";

const { refresh, router } = vi.hoisted(() => {
  const refresh = vi.fn();
  return { refresh, router: { refresh } };
});
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/admin" }));

function Form() {
  const { t } = useT();
  return (
    <label>
      {t("Name")}
      <input defaultValue="" />
    </label>
  );
}

beforeEach(() => {
  refresh.mockClear();
  window.history.replaceState(null, "", "/admin");
  document.cookie = "jlrr-admin-lang=; path=/admin; max-age=0";
});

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

  it("follows a change made in another tab", () => {
    render(
      <AdminLanguageProvider initial="en">
        <Form />
      </AdminLanguageProvider>,
    );
    document.cookie = "jlrr-admin-lang=es; path=/admin";
    fireEvent.focus(window);
    expect(screen.getByLabelText("Nombre")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("is English outside the admin", () => {
    render(<Form />);
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });
});
