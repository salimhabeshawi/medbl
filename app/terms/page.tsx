import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { TermsContent } from "@/components/terms-content";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: locale === "en" ? "Terms of Service" : "የአገልግሎት ውሎች" };
}

export default function TermsPage() {
  return <TermsContent />;
}
