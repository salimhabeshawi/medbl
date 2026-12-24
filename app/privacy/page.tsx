import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { PrivacyContent } from "@/components/privacy-content";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: locale === "en" ? "Privacy Policy" : "የግላዊነት መመሪያ" };
}

export default function PrivacyPage() {
  return <PrivacyContent />;
}
