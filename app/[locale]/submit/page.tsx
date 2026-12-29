import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/favorites";
import { SubmitPoemForm } from "@/components/submit-poem-form";
import { OwnPoemForm } from "@/components/own-poem-form";
import { type CategorySelectRecord } from "@/components/category-select";
import { SubmitChoice, SubmitFormFrame } from "./view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Submit a poem",
  robots: { index: false, follow: false },
};

function param(value?: string | string[]): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  const type = param((await searchParams).type);
  if (!user) {
    const target =
      type === "own" || type === "other" ? `/submit?type=${type}` : "/submit";
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }

  const supabase = await createClient();
  const { data: categoryRows } = await supabase
    .from("categories")
    .select("id, name_am, name_en")
    .order("name_am");
  const categories = (categoryRows ?? []) as CategorySelectRecord[];

  if (type === "own") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("poet_id")
      .eq("id", user.id)
      .maybeSingle();
    const poetId = profile?.poet_id;
    if (!poetId) {
      redirect(`/profile?redirect=${encodeURIComponent("/submit?type=own")}`);
    }

    const { data: poet } = await supabase
      .from("poets")
      .select("name_am, name_en")
      .eq("id", poetId)
      .maybeSingle();

    return (
      <SubmitFormFrame path="own" poetName={poet?.name_am ?? poet?.name_en}>
        <OwnPoemForm poetId={poetId} categories={categories} />
      </SubmitFormFrame>
    );
  }

  if (type === "other") {
    // The seeded system "Folk poetry" poet is the default attribution for
    // poems of unknown authorship. Looked up by name (never by a hardcoded id)
    // because ids differ between environments. If the seed is somehow missing,
    // the form simply starts with nothing selected and requires a choice.
    const { data: folkPoet } = await supabase
      .from("poets")
      .select("id, name_am, name_en")
      .eq("name_en", "Folk poetry")
      .maybeSingle();

    return (
      <SubmitFormFrame path="other">
        <SubmitPoemForm categories={categories} defaultPoet={folkPoet ?? null} />
      </SubmitFormFrame>
    );
  }

  return <SubmitChoice />;
}
