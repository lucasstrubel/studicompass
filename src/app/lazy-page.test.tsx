import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lazyPage } from "@/app/lazy-page";

afterEach(() => {
  vi.restoreAllMocks();
});

function renderPage(page: ReturnType<typeof lazyPage>) {
  render(
    <RouterProvider router={createMemoryRouter([{ path: "/", ...page }])} />,
  );
}

const never = () => new Promise<ComponentType>(() => undefined);

describe("lazyPage", () => {
  it("shows the loading state until the page has arrived", async () => {
    let arrive: (page: ComponentType) => void = () => undefined;
    const load = vi.fn(
      () => new Promise<ComponentType>((resolve) => (arrive = resolve)),
    );
    const page = lazyPage(load, { title: "Postfach" });
    // Declaring the route downloads nothing.
    expect(load).not.toHaveBeenCalled();

    renderPage(page);
    expect(
      screen.getByRole("status", { name: "Postfach wird geladen" }),
    ).toBeInTheDocument();

    arrive(() => <p>Nachrichten</p>);
    expect(await screen.findByText("Nachrichten")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("uses the plural and draws the heading only for pages that bring their own", () => {
    renderPage(lazyPage(never, { title: "Fristen", plural: true }));
    expect(
      screen.getByRole("status", { name: "Fristen werden geladen" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();

    renderPage(lazyPage(never, { title: "Studienverlauf", ownHeader: true }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Studienverlauf" }),
    ).toBeInTheDocument();
  });

  it("offers a reload when the page cannot be loaded", async () => {
    // React and React Router report the caught error on the console.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderPage(
      lazyPage(() => Promise.reject(new Error("offline")), {
        title: "Fristen",
        plural: true,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Fristen konnten nicht geladen werden",
    );
    expect(
      screen.getByRole("button", { name: "Seite neu laden" }),
    ).toBeInTheDocument();
  });
});
