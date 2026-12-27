import type { Metadata } from "next";
import { SavedPoems } from "@/components/saved-poems";

export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata: Metadata = {
  title: "Saved poems",
  robots: { index: false, follow: false },
};

// The service worker stores this page, so it must hold nothing personal: the
// poems themselves come from the device.
export default function SavedPoemsPage() {
  return <SavedPoems />;
}
