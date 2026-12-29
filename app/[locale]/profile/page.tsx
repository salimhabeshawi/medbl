import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/favorites";
import { gcToEc } from "@/lib/calendar";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { ProfileView } from "./view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your profile",
  robots: { index: false, follow: false },
};

function internalPath(value: string | null): string | null {
  if (!value) return null;
  const safe = safeRedirectPath(value, "");
  return safe || null;
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[]; notice?: string }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const rawRedirect = Array.isArray(params.redirect)
    ? params.redirect[0]
    : params.redirect;
  const redirectTo = internalPath(rawRedirect ?? null);
  if (!user) {
    const target = redirectTo
      ? `/profile?redirect=${encodeURIComponent(redirectTo)}`
      : "/profile";
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }

  // Fallback target when no ?redirect= param exists: the page the user
  // navigated here from (Referer), else the app home.
  const h = await headers();
  const referer = h.get("referer");
  let cameFrom: string | null = null;
  if (referer) {
    try {
      const u = new URL(referer);
      // Only our own pages: another site's path would be a dead link here.
      if (u.host === h.get("host")) {
        cameFrom = internalPath(u.pathname + u.search);
      }
    } catch {
      cameFrom = null;
    }
  }
  if (cameFrom && /^\/(profile|login|signup|auth)\b/.test(cameFrom)) {
    cameFrom = null;
  }

  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("poet_id")
    .eq("id", user.id)
    .maybeSingle();

  let poet: {
    name_am: string;
    name_en: string | null;
    birth_year: number | null;
    bio: string | null;
  } | null = null;
  if (profile?.poet_id) {
    const { data } = await supabase
      .from("poets")
      .select("name_am, name_en, birth_year, bio")
      .eq("id", profile.poet_id)
      .maybeSingle();
    poet = data;
  }

  const providers = user.app_metadata?.providers;

  return (
    <ProfileView
      initial={{
        nameAm: poet?.name_am ?? "",
        nameEn: poet?.name_en ?? "",
        birthYear:
          poet?.birth_year != null ? String(gcToEc(poet.birth_year)) : "",
        bio: poet?.bio ?? "",
      }}
      email={user.email ?? ""}
      googleOnly={Array.isArray(providers) && providers.length === 1 && providers[0] === "google"}
      redirectTo={redirectTo}
      cameFrom={cameFrom ?? "/home"}
      notice={(await searchParams).notice}
    />
  );
}
