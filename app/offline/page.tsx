import type { Metadata } from "next";
import { OfflineNotice } from "@/components/offline-notice";

export const metadata: Metadata = {
  title: "You are offline",
  robots: { index: false, follow: false },
};

// Stored by the service worker and shown when a page cannot be reached.
export default function OfflinePage() {
  return <OfflineNotice />;
}
