"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePublicPathname } from "@/components/use-public-pathname";
import { forgetShapes } from "@/components/remembered-shape";
import type { UserRole } from "@/lib/roles";
import { SESSION_COOKIE } from "@/lib/session-hint";

export type SessionUser = { email?: string; role: UserRole; moderationDot: boolean };

type SessionContextValue = {
  /** Null for guests, and until the session has been read. */
  user: SessionUser | null;
  /** Changes whenever the session is read again. Use as a key. */
  version: number;
  isFavorite: (poemId: string) => boolean;
  /** How many cards /favorites shows: liked poems and notices of removed ones. */
  countFavorites: () => number;
  setFavorite: (poemId: string, favorited: boolean) => void;
  /** The reader cleared the notice of a removed poem. */
  forgetNotice: () => void;
  setModerationDot: (dot: boolean) => void;
};

const SessionContext = createContext<SessionContextValue>({
  user: null,
  version: 0,
  isFavorite: () => false,
  countFavorites: () => 0,
  setFavorite: () => {},
  forgetNotice: () => {},
  setModerationDot: () => {},
});

export const useSession = () => useContext(SessionContext);

const hasSessionCookie = () => SESSION_COOKIE.test(document.cookie);

/**
 * Who is reading. Public pages are stored once and shared by everyone, so they
 * hold no account details: this reads them after the page has loaded. Guests
 * cause no request at all.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePublicPathname();
  const [state, setState] = useState<{ user: SessionUser | null; version: number }>({
    user: null,
    version: 0,
  });
  const favorites = useRef(new Set<string>());
  const notices = useRef(0);
  const known = useRef(false);

  useEffect(() => {
    const signedIn = hasSessionCookie();
    const hint = (on: boolean) =>
      document.documentElement.classList.toggle("has-session", on);
    // Another reader may be next: nothing of the last one stays.
    if (!signedIn) forgetShapes();
    // Signing in and out are in-app navigations, so look again on each one.
    if (signedIn === known.current) return;
    known.current = signedIn;
    hint(signedIn);
    let cancelled = false;
    let done = false;
    const load = async () => {
      if (!signedIn) return { user: null, favorites: [], notices: 0 };
      const response = await fetch("/api/me", { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as { user: SessionUser | null; favorites: string[]; notices?: number };
    };
    load()
      .catch(() => {
        // Try again on the next page rather than calling the reader a guest for good.
        known.current = false;
        return { user: null, favorites: [] as string[], notices: 0 };
      })
      .then((session) => {
        if (cancelled) return;
        done = true;
        favorites.current = new Set(session.favorites);
        notices.current = session.notices ?? 0;
        hint(Boolean(session.user));
        setState(({ version }) => ({ user: session.user, version: version + 1 }));
      });
    return () => {
      // Left before the answer arrived: ask again from the next page.
      if (!done) known.current = false;
      cancelled = true;
    };
  }, [pathname]);

  const isFavorite = useCallback((id: string) => favorites.current.has(id), []);
  const countFavorites = useCallback(() => favorites.current.size + notices.current, []);
  const setFavorite = useCallback((id: string, favorited: boolean) => {
    if (favorited) favorites.current.add(id);
    else favorites.current.delete(id);
  }, []);
  const forgetNotice = useCallback(() => {
    notices.current = Math.max(0, notices.current - 1);
  }, []);
  const setModerationDot = useCallback((dot: boolean) => {
    setState((current) =>
      current.user && current.user.moderationDot !== dot
        ? { ...current, user: { ...current.user, moderationDot: dot } }
        : current,
    );
  }, []);

  const value = useMemo(
    () => ({ ...state, isFavorite, countFavorites, setFavorite, forgetNotice, setModerationDot }),
    [state, isFavorite, countFavorites, setFavorite, forgetNotice, setModerationDot],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Lets a moderation page hand the header the totals it was rendered with. */
export function ModerationDotSync({ dot }: { dot: boolean }) {
  const { user, setModerationDot } = useSession();
  const loaded = Boolean(user);
  useEffect(() => {
    if (loaded) setModerationDot(dot);
  }, [dot, loaded, setModerationDot]);
  return null;
}
