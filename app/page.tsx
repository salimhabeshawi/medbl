import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/favorites";
import { MarketingLanding } from "@/components/marketing-landing";

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string }>;
}) {
  const { code, next } = await searchParams;

  if (code) {
    const callbackParams = new URLSearchParams({ code });
    if (next) callbackParams.set("next", next);
    redirect(`/auth/callback?${callbackParams.toString()}`);
  }

  const user = await getCurrentUser();
  if (user) {
    redirect("/home");
  }

  return <MarketingLanding />;
}
