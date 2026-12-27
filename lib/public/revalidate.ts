import "server-only";
import { refresh, updateTag } from "next/cache";
import { PUBLIC_TAG } from "@/lib/public/client";

/**
 * Call from a server action after a change to anything published (a poem, a
 * poet, a category). Drops every cached public page and refreshes the caller.
 */
export function publicContentChanged() {
  updateTag(PUBLIC_TAG);
  refresh();
}

/** Call from a server action that only changed the caller's own data. */
export function ownDataChanged() {
  refresh();
}
