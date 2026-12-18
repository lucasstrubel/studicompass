import { expect, test, type Page } from "@playwright/test";

// Security headers and negative criteria (ADR 0009). `vite preview` sends the headers of
// vercel.json, so these tests run under the same Content Security Policy as production.

const SCREENS = [
  "/",
  "/entscheidung/e-pr2-ws26",
  "/verlauf",
  "/fristen",
  "/fristen?ansicht=kalender",
  "/postfach",
  "/module",
  "/module/m-pr2",
  "/assistent",
  "/anlaufstellen",
  "/einstellungen",
];

/** Collects every violation of the policy that the browser reports, in this page and its frames. */
async function recordViolations(page: Page) {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|CSP violation/.test(message.text()))
      violations.push(message.text().slice(0, 200));
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      console.error(
        `CSP violation: ${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  return violations;
}

/** Starts the demo and replaces the stored state by a manipulated one, as someone with access to the device could. */
async function openWithStoredState(
  page: Page,
  path: string,
  changes: Record<string, unknown>,
) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Demo ohne Einrichtung starten" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Away from the app but on its origin: a running app would save its own state over the change.
  await page.goto("/favicon.svg");
  await page.evaluate((changed) => {
    const key = "studicompass:demo";
    const stored = JSON.parse(localStorage.getItem(key) ?? "null") as {
      state: Record<string, unknown>;
    };
    Object.assign(stored.state, changed);
    localStorage.setItem(key, JSON.stringify(stored));
  }, changes);
  await page.goto(path);
  await expect(page.getByRole("main")).toBeVisible();
}

test("every response carries the security headers", async ({ request }) => {
  for (const path of ["/", "/verlauf", "/praesentation/", "/favicon.svg"]) {
    const headers = (await request.get(path)).headers();
    const policy = headers["content-security-policy"];
    expect(policy, path).toContain("default-src 'self'");
    expect(policy, path).toContain("connect-src 'self'");
    expect(policy, path).toContain("frame-ancestors 'self'");
    expect(policy, path).not.toMatch(/script-src[^;]*'unsafe-/);
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("no-referrer");
    expect(headers["permissions-policy"], path).toContain("camera=()");
  }
});

test("the contact for vulnerabilities is published (RFC 9116)", async ({
  request,
}) => {
  const response = await request.get("/.well-known/security.txt");
  expect(response.headers()["content-type"]).toContain("text/plain");
  const text = await response.text();
  expect(text).toMatch(/^Contact: https:\/\//m);
  expect(text).toMatch(/^Expires: \d{4}-\d{2}-\d{2}T/m);
});

test("the app runs under its Content Security Policy without a violation", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const violations = await recordViolations(page);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Demo ohne Einrichtung starten" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const path of SCREENS) {
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
    await page.waitForLoadState("networkidle");
  }
  // The assistant window is loaded on demand.
  await page.goto("/fristen");
  await page.getByRole("button", { name: "Assistent öffnen" }).click();
  await expect(
    page.getByRole("dialog", { name: "Assistent", exact: true }),
  ).toBeVisible();
  expect(violations).toEqual([]);
});

test("the policy stops injected scripts, code from text and foreign requests", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const marks = window as unknown as Record<string, unknown>;
    const script = document.createElement("script");
    script.textContent = "window.injected = true";
    document.body.append(script);
    const image = document.createElement("div");
    image.innerHTML = '<img src="x" onerror="window.handler = true">';
    document.body.append(image);
    // In a timer: the debugging protocol behind page.evaluate lets eval pass in the call itself.
    const evaluated = await new Promise<boolean>((resolve) => {
      setTimeout(() => {
        try {
          globalThis.eval("1");
          resolve(true);
        } catch {
          resolve(false);
        }
      });
    });
    // Asks for the reason: without a policy the request could still fail, e.g. for CORS.
    const foreign = new Promise<string>((resolve) => {
      document.addEventListener("securitypolicyviolation", (event) => {
        if (event.blockedURI.startsWith("https://example.org"))
          resolve(event.violatedDirective);
      });
      setTimeout(() => resolve("not blocked by the policy"), 2000);
    });
    await fetch("https://example.org/", { mode: "no-cors" }).catch(() => null);
    await new Promise((resolve) => setTimeout(resolve, 200));
    return {
      injected: marks.injected === true,
      handler: marks.handler === true,
      evaluated,
      foreign: await foreign,
    };
  });
  expect(result).toEqual({
    injected: false,
    handler: false,
    evaluated: false,
    foreign: "connect-src",
  });
});

test("markup in stored entries is shown as text", async ({ page }) => {
  const markup = '<img src=x onerror="window.ran=1">';
  const entries = {
    courseLinks: {
      "m-pr2": [{ id: "a", label: markup, url: "https://example.org/" }],
    },
    coursework: [
      { id: "b", moduleId: "m-pr2", title: `PVL ${markup}`, status: "open" },
    ],
    moduleNotes: { "m-pr2": `Notiz ${markup}` },
    personalDeadlines: [
      {
        id: "c",
        title: `Termin ${markup}`,
        dueAt: "2027-01-28",
        kind: "other",
      },
    ],
  };
  const ran = () =>
    page.evaluate(() => (window as unknown as { ran?: number }).ran);

  await openWithStoredState(page, "/module/m-pr2", entries);
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: markup })).toBeVisible();
  await expect(main.getByText(`PVL ${markup}`).first()).toBeVisible();
  await expect(main.locator("img[src='x']")).toHaveCount(0);
  expect(await ran()).toBeUndefined();

  await page.goto("/fristen");
  await expect(main.getByText(`Termin ${markup}`).first()).toBeVisible();
  await expect(main.locator("img[src='x']")).toHaveCount(0);
  expect(await ran()).toBeUndefined();
});

test("stored links with another scheme never reach the page", async ({
  page,
}) => {
  await openWithStoredState(page, "/module/m-pr2", {
    courseLinks: {
      "m-pr2": [
        { id: "a", label: "Erlaubt", url: "https://example.org/" },
        { id: "b", label: "Skript", url: "JaVaScRiPt:window.ran=1" },
        { id: "c", label: "Daten", url: "data:text/html,<p>x</p>" },
      ],
    },
    moodleUrls: { "m-pr2": "javascript:window.ran=1" },
  });
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: /Erlaubt/ })).toBeVisible();
  await expect(main.getByText("Skript", { exact: true })).toHaveCount(0);
  await expect(main.getByText("Daten", { exact: true })).toHaveCount(0);
  const schemes = await page
    .locator("a[href]")
    .evaluateAll((links) => [
      ...new Set(
        links.map((link) => new URL((link as HTMLAnchorElement).href).protocol),
      ),
    ]);
  for (const scheme of schemes)
    expect(["http:", "https:", "mailto:"]).toContain(scheme);
});

test("the speaker view of the slides works under the policy", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Presented on a desktop browser");
  const violations = await recordViolations(page);
  await page.goto("/praesentation/#/2");
  await expect(page.locator(".reveal.ready")).toBeAttached();
  const popup = page.waitForEvent("popup");
  await page.keyboard.press("s");
  const speaker = await popup;
  // Filled by the one inline script that vercel.json allows by its hash.
  await expect(
    speaker.locator(".speaker-controls-notes .value"),
  ).not.toBeEmpty();
  expect(violations).toEqual([]);
});
