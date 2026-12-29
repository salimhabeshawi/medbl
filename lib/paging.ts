/** Cards on one page of a moderation queue. */
export const QUEUE_PAGE_SIZE = 20;

export const pageHref = (path: string) => (page: number) => (page > 1 ? `${path}?page=${page}` : path);
