/** Cards on one page of a moderation queue. */
export const QUEUE_PAGE_SIZE = 20;

export const pageHref = (path: string) => (page: number) => (page > 1 ? `${path}?page=${page}` : path);

/** The review queue, whole or only what looks like a repeat. */
export function queueHref(onlyRepeats: boolean, page: number): string {
  const params = new URLSearchParams();
  if (onlyRepeats) params.set("show", "repeats");
  if (page > 1) params.set("page", String(page));
  return `/moderate/submissions${params.size ? `?${params}` : ""}`;
}
