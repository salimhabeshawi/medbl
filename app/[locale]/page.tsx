import { notFound } from "next/navigation";
import { MarketingLanding } from "@/components/marketing-landing";
import { isLocale } from "@/lib/locale";
import { logSecurityEvent } from "@/lib/logger";
import { getSiteTotals } from "@/lib/public/data";
import { publicMetadata } from "@/lib/seo/metadata";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/",
  title: "መድብል — የአማርኛ ግጥም መድብል | አማርኛ ግጥሞች ከገጣሚዎቻቸው ጋር",
  description:
    "መድብል የአማርኛ ግጥሞችን ከገጣሚዎቻቸው ጋር የሚያሰባስብ የሥነ ጽሑፍ መድረክ ነው። ግጥምና ቅኔ ያንብቡ፣ በስንኝ ይፈልጉ፣ የራስዎን ያጋሩ። Medbl — Amharic poetry collection.",
});

// proxy.ts sends signed-in readers to /home before this page is reached.
export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  if (!isLocale((await params).locale)) notFound();
  // The page must open even when the database does not answer.
  const totals = await getSiteTotals().catch(() => {
    logSecurityEvent("server_error", { route: "/", reason: "landing totals unavailable" });
    return null;
  });
  return <MarketingLanding totals={totals} />;
}
