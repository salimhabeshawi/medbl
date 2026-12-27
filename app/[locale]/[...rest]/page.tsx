import { notFound } from "next/navigation";

/** Unknown addresses get the site's own 404 page and a real 404 status. */
export default function UnknownPage() {
  notFound();
}
