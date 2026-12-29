import Link from "next/link";
import { BookOpen, Feather, ShieldCheck } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { LocalizedOwnIntro, T } from "@/components/i18n/localized";
import { PageTitle } from "@/components/skeletonize";
import { Card, CardContent } from "@/components/ui/card";

/** The first step: whose poem is it? */
export function SubmitChoice() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-10 max-w-2xl">
        <PageTitle className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Submit" k="title" />
        </PageTitle>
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

/** Heading of both submission forms. */
export function SubmitFormFrame({
  path,
  poetName,
  children,
}: {
  path: "own" | "other";
  poetName?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <BackLink fallbackHref="/submit"><T ns="Submit" k="selectPath" /></BackLink>
      <div className="mb-10 max-w-2xl">
        <PageTitle className="skeleton-keep mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <T ns="Submit" k={path === "own" ? "myOwnPoem" : "anotherPoetPoem"} />
        </PageTitle>
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">
          {path === "own" ? <LocalizedOwnIntro poetName={poetName} /> : <T ns="Submit" k="subtitle" />}
        </p>
      </div>
      {children}
    </div>
  );
}
