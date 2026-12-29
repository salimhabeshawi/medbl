"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { cn } from "cn";
import { T } from "@/components/i18n/localized";
import { LoadingSpinner } from "@/components/loading-spinner";

/*
 * Loading states are never drawn by hand. A loading.tsx shows the page's own view:
 *
 *   <LoadingView>          the whole loading state: inert, and skipped by screen readers
 *     <Frame>              what is already known (heading, toolbar), shown as it is
 *       <Blank>            the real components with outlined data (lib/outline.ts)
 *
 * Because it is the same view, a change to the page changes its skeleton too.
 */
const LoadingContext = createContext(false);

/** True inside a loading state. For components that would fetch, count, or track. */
export const useIsLoadingView = () => useContext(LoadingContext);

export function LoadingView({ children }: { children: React.ReactNode }) {
  return (
    <LoadingContext value={true}>
      <span role="status" className="sr-only">
        <T ns="Common" k="loading" />
      </span>
      <div inert aria-hidden="true" data-nosnippet="" data-loading-view="" className="contents">
        {children}
      </div>
    </LoadingContext>
  );
}

/**
 * Draws everything inside as grey shapes: text as bars, icons and buttons as blocks
 * (.skeletonize in globals.css). Parts marked `skeleton-keep` stay readable.
 */
export function Blank({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <LoadingContext value={true}>
      <div inert aria-hidden="true" className={cn("skeletonize", className)}>
        {children}
      </div>
    </LoadingContext>
  );
}

/** For what must happen once per page: structured data, view counting. */
export function NotWhileLoading({ children }: { children: React.ReactNode }) {
  return useIsLoadingView() ? null : children;
}

/** The page's h1. A loading state is streamed before the page, so it must not add a second one. */
export function PageTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return useIsLoadingView() ? (
    <div className={cn("font-serif", className)}>{children}</div>
  ) : (
    <h1 className={className}>{children}</h1>
  );
}

/** For content whose amount nobody can know yet. Never invent cards instead. */
export function LoadingBlock({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground",
        className,
      )}
    >
      <LoadingSpinner className="size-5 text-primary" />
      <T ns="Common" k="loading" />
    </p>
  );
}

const SlotContext = createContext<React.ReactNode>(null);

/**
 * loading.tsx receives no params, but the layout above it does. The layout hands the
 * skeleton down with this, and loading.tsx is only `LayoutSkeleton`.
 */
export function SkeletonSlot({ skeleton, children }: { skeleton: React.ReactNode; children: React.ReactNode }) {
  return <SlotContext value={skeleton}>{children}</SlotContext>;
}

export function LayoutSkeleton() {
  return <LoadingView>{useContext(SlotContext)}</LoadingView>;
}

const never = () => () => {};

/**
 * Around the loading state of a stored page. Its HTML arrives complete, so there the
 * skeleton would only be stray letters for search engines. In-app navigation shows it;
 * the HTML only keeps the footer in its place.
 */
export function StoredPageLoading({ children }: { children: React.ReactNode }) {
  const navigating = useSyncExternalStore(never, () => true, () => false);
  return navigating ? children : <div className="min-h-dvh" />;
}

export function StoredLayoutSkeleton() {
  return (
    <StoredPageLoading>
      <LayoutSkeleton />
    </StoredPageLoading>
  );
}
