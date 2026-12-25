import { createBrowserRouter, type RouteObject } from "react-router";
import { NotFoundPage } from "@/app/NotFoundPage";
import { RootLayout } from "@/app/RootLayout";
import { AppShell } from "@/components/layout/AppShell";
import type { RouteHandle } from "@/components/layout/route-handle";
import { OverviewEntry } from "@/features/onboarding/OverviewEntry";
import { DashboardRail } from "@/features/dashboard/DashboardRail";
import { OverviewTop } from "@/features/dashboard/OverviewTop";
import { DecisionPage } from "@/features/decision/DecisionPage";
import { lazyPage } from "@/app/lazy-page";
import { OnboardingPage } from "@/features/onboarding/OnboardingPage";
import { AssistantPage } from "@/features/assistant/AssistantPage";

type PageRoute = RouteObject & { handle: RouteHandle };

// The overview, the Folgen-Check and the onboarding stay in the main bundle: the core flow starts at once.
// Every other page loads on its first visit.
const plannerPage = lazyPage(
  () =>
    import("@/features/planner/PlannerPage").then(
      (module) => module.PlannerPage,
    ),
  { title: "Studienverlauf", ownHeader: true },
);
const modulesPage = lazyPage(
  () =>
    import("@/features/modules/ModulesPage").then(
      (module) => module.ModulesPage,
    ),
  { title: "Module & Noten", plural: true },
);
const inboxPage = lazyPage(
  () => import("@/features/inbox/InboxPage").then((module) => module.InboxPage),
  { title: "Postfach" },
);
const deadlinesPage = lazyPage(
  () =>
    import("@/features/deadlines/DeadlinesPage").then(
      (module) => module.DeadlinesPage,
    ),
  { title: "Fristen", plural: true },
);
const officesPage = lazyPage(
  () =>
    import("@/features/offices/OfficesPage").then(
      (module) => module.OfficesPage,
    ),
  { title: "Anlaufstellen", plural: true },
);
const settingsPage = lazyPage(
  () =>
    import("@/features/settings/SettingsPage").then(
      (module) => module.SettingsPage,
    ),
  { title: "Einstellungen", plural: true },
);

/** Pages inside the app shell. */
const shellRoutes: PageRoute[] = [
  {
    index: true,
    Component: OverviewEntry,
    handle: {
      title: "Übersicht",
      pageTop: OverviewTop,
      rightRail: DashboardRail,
      ownHeader: true,
    },
  },
  {
    path: "verlauf",
    ...plannerPage,
    handle: { title: "Studienverlauf", ownHeader: true },
  },
  {
    path: "module",
    ...modulesPage,
    handle: { title: "Module & Noten" },
  },
  {
    path: "module/:moduleId",
    ...modulesPage,
    handle: { title: "Module & Noten" },
  },
  { path: "postfach", ...inboxPage, handle: { title: "Postfach" } },
  {
    path: "assistent",
    Component: AssistantPage,
    handle: { title: "Assistent" },
  },
  { path: "fristen", ...deadlinesPage, handle: { title: "Fristen" } },
  {
    path: "anlaufstellen",
    ...officesPage,
    handle: { title: "Anlaufstellen" },
  },
  {
    path: "entscheidung/:examId",
    Component: DecisionPage,
    handle: { title: "Folgen-Check", ownHeader: true },
  },
  {
    path: "einstellungen",
    ...settingsPage,
    handle: { title: "Einstellungen" },
  },
  {
    path: "*",
    Component: NotFoundPage,
    handle: { title: "Seite nicht gefunden" },
  },
];

const onboardingRoute: PageRoute = {
  path: "start",
  Component: OnboardingPage,
  handle: { title: "Onboarding" },
};

// Developer route with all shadcn components. import.meta.env.DEV is false in the production
// build, so the route and its lazily loaded chunk are left out of dist/.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "_ui",
        // Shown while the lazy chunk loads on a direct visit; avoids React Router's warning.
        hydrateFallbackElement: (
          <p className="p-8">Komponenten werden geladen …</p>
        ),
        lazy: async () => {
          const { UiShowcasePage } =
            await import("@/features/dev-ui/UiShowcasePage");
          return { Component: UiShowcasePage };
        },
      },
    ]
  : [];

export const routes: RouteObject[] = [
  {
    path: "/",
    Component: RootLayout,
    children: [
      { Component: AppShell, children: shellRoutes },
      onboardingRoute,
      ...devRoutes,
    ],
  },
];

export const router = createBrowserRouter(routes);
