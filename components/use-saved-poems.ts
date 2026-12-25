"use client";

import { useSyncExternalStore } from "react";
import {
  noSavedPoems,
  readSavedPoems,
  subscribeToSavedPoems,
  type SavedPoem,
} from "@/lib/saved-poems";

/** Live list of the poems saved on this device; empty while server-rendering. */
export function useSavedPoems(): SavedPoem[] {
  return useSyncExternalStore(
    subscribeToSavedPoems,
    readSavedPoems,
    noSavedPoems,
  );
}

function subscribeToConnection(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    subscribeToConnection,
    () => navigator.onLine,
    () => true,
  );
}
