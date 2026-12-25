import { lazy, Suspense, type ComponentType } from "react";
import { ErrorState } from "@/components/common/ErrorState";
import { PageHeader } from "@/components/common/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";

interface LazyPageOptions {
  /** Title of the page; the loading and error texts use it as well. */
  title: string;
  /** The title is a plural ("Fristen werden geladen"). */
  plural?: boolean;
  /** The page draws its own heading (`ownHeader` of the route), so the states need one too. */
  ownHeader?: boolean;
}

/**
 * A page in its own chunk, downloaded on the first visit. The app shell stays in place meanwhile. If the chunk
 * cannot be loaded (offline, or an open tab after a new deployment), the page offers a reload.
 * Returns the two route fields, to be spread into the route.
 */
export function lazyPage(
  load: () => Promise<ComponentType>,
  { title, plural = false, ownHeader = false }: LazyPageOptions,
) {
  const Page = lazy(() => load().then((component) => ({ default: component })));
  const header = ownHeader ? <PageHeader title={title} /> : null;

  return {
    Component: () => (
      <Suspense
        fallback={
          <>
            {header}
            <Skeleton
              role="status"
              aria-label={`${title} ${plural ? "werden" : "wird"} geladen`}
              className="h-64"
            />
          </>
        }
      >
        <Page />
      </Suspense>
    ),
    ErrorBoundary: () => (
      <>
        {header}
        <ErrorState
          title={`${title} ${plural ? "konnten" : "konnte"} nicht geladen werden`}
          message="Bitte lade die Seite erneut. Deine gespeicherten Einträge bleiben erhalten."
          retryLabel="Seite neu laden"
          onRetry={() => window.location.reload()}
        />
      </>
    ),
  };
}
