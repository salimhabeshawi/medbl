"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";
import { T } from "@/components/i18n/localized";
import { PoemActions } from "@/components/poem-actions";
import { ReportPoem } from "@/components/report-poem";
import { useSession } from "@/components/session-provider";
import { useIsLoadingView } from "@/components/skeletonize";
import { LoadingSpinner } from "@/components/loading-spinner";

type ReaderState = { favorited: boolean; favoriteCount: number; reported: boolean };

const ReaderContext = createContext<{ state: ReaderState | null; settled: boolean }>({
  state: null,
  settled: false,
});

/**
 * What the signed-in reader has done with this poem. The page itself is stored
 * once for everyone, so this is read separately, and only for signed-in readers.
 */
export function PoemReaderProvider({
  poemId,
  children,
}: {
  poemId: string;
  children: React.ReactNode;
}) {
  const { user } = useSession();
  const loading = useIsLoadingView();
  const signedIn = Boolean(user) && !loading;
  const [state, setState] = useState<ReaderState | null>(null);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetch(`/api/poems/${poemId}/me`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((next: ReaderState | null) => {
        if (cancelled) return;
        setState(next);
        setSettled(true);
      });
    return () => {
      cancelled = true;
    };
  }, [poemId, signedIn]);

  return (
    <ReaderContext.Provider value={signedIn ? { state, settled } : { state: null, settled: false }}>
      {children}
    </ReaderContext.Provider>
  );
}

type PoemProps = Pick<
  React.ComponentProps<typeof PoemActions>,
  "poemId" | "poemNumber" | "poemSlug" | "title" | "body" | "poetNameAm"
>;

/** The heart at the top of the poem page. */
export function PoemHeart({ favoriteCount, ...poem }: PoemProps & { favoriteCount: number }) {
  const { user, version, isFavorite } = useSession();
  const { state } = useContext(ReaderContext);
  const favorited = state?.favorited ?? isFavorite(poem.poemId);

  return (
    <PoemActions
      // Starts again once the reader's own like is known.
      key={`${version}-${state ? "read" : "stored"}`}
      {...poem}
      initialFavorited={favorited}
      initialFavoriteCount={state?.favoriteCount ?? Math.max(favoriteCount, favorited ? 1 : 0)}
      canFavorite={Boolean(user)}
      showFavoriteCount
      showCopyShare={false}
    />
  );
}

/** "Report poem", or the way to sign in first. */
export function PoemReport({ poemId, loginHref }: { poemId: string; loginHref: string }) {
  const { user } = useSession();
  const { state, settled } = useContext(ReaderContext);

  if (user) {
    return settled ? (
      <ReportPoem poemId={poemId} alreadyReported={Boolean(state?.reported)} />
    ) : (
      <div className="flex h-5 items-center text-muted-foreground">
        <LoadingSpinner className="size-4" />
      </div>
    );
  }
  return (
    <p className="guest-only text-xs text-muted-foreground">
      <Link href={loginHref} prefetch={false} rel="nofollow" className="underline hover:text-primary">
        <T ns="Poems" k="loginToReport" />
      </Link>
    </p>
  );
}
