import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/favorites";
import { SubmitPoemForm } from "@/components/submit-poem-form";
import { OwnPoemForm } from "@/components/own-poem-form";
import { BookOpen, Feather, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { BackLink } from "@/components/back-link";
import { type CategorySelectRecord } from "@/components/category-select";
import { LocalizedOwnIntro, T } from "@/components/i18n/localized";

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
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <BackLink fallbackHref="/submit"><T ns="Submit" k="selectPath" /></BackLink>
        <div className="mb-10 max-w-2xl">
          <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            <T ns="Submit" k="myOwnPoem" />
          </h1>
          <p className="text-sm leading-7 text-muted-foreground sm:text-base">
            <LocalizedOwnIntro poetName={poet?.name_am ?? poet?.name_en} />
          </p>
        </div>
        <OwnPoemForm poetId={poetId} categories={categories} />
      </div>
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
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <BackLink fallbackHref="/submit"><T ns="Submit" k="selectPath" /></BackLink>
        <div className="mb-10 max-w-2xl">
          <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            <T ns="Submit" k="anotherPoetPoem" />
          </h1>
          <p className="text-sm leading-7 text-muted-foreground sm:text-base">
            <T ns="Submit" k="subtitle" />
          </p>
        </div>
        <SubmitPoemForm
          categories={categories}
          defaultPoet={folkPoet ?? null}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-10 max-w-2xl">
        <h1 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Submit" k="title" />
        </h1>
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">
          <T ns="Submit" k="subtitle" />
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Link href="/submit?type=own">
          <Card className="content-card h-full border-primary/15">
            <CardContent className="space-y-5 p-6">
              <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Feather className="size-5" />
              </div>
              <div>
                <h2 className="mb-2 font-serif text-xl">
                  <T ns="Submit" k="myOwnPoem" />
                </h2>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/submit?type=other">
          <Card className="content-card h-full border-primary/15">
            <CardContent className="space-y-5 p-6">
              <div className="flex size-11 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                <BookOpen className="size-5" />
              </div>
              <div>
                <h2 className="mb-2 font-serif text-xl">
                  <T ns="Submit" k="anotherPoetPoem" />
                </h2>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
      <div className="mt-8 flex items-center gap-3 border-t border-border/70 pt-5 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-secondary" /> <T ns="Submit" k="subtitle" />
      </div>
    </div>
  );
}
