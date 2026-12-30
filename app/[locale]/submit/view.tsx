import Link from "next/link";
import { BookOpen, Feather } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { LocalizedOwnIntro, T } from "@/components/i18n/localized";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Card, CardContent } from "@/components/ui/card";

/** The first step: whose poem is it? */
export function SubmitChoice() {
  return (
    <PageShell width="page">
      <PageHeader title={<T ns="Submit" k="title" />} intro={<T ns="Submit" k="subtitle" />} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/submit?type=own">
          <Card className="content-card h-full border border-border py-0 shadow-none ring-0">
            <CardContent className="flex items-center gap-4 p-5 sm:p-6">
              <Feather className="size-6 shrink-0 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-semibold">
                <T ns="Submit" k="myOwnPoem" />
              </h2>
            </CardContent>
          </Card>
        </Link>
        <Link href="/submit?type=other">
          <Card className="content-card h-full border border-border py-0 shadow-none ring-0">
            <CardContent className="flex items-center gap-4 p-5 sm:p-6">
              <BookOpen className="size-6 shrink-0 text-secondary" aria-hidden="true" />
              <h2 className="text-lg font-semibold">
                <T ns="Submit" k="anotherPoetPoem" />
              </h2>
            </CardContent>
          </Card>
        </Link>
      </div>
    </PageShell>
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
    <PageShell width="text">
      <BackLink fallbackHref="/submit"><T ns="Submit" k="selectPath" /></BackLink>
      <PageHeader
        title={
          <span className="skeleton-keep">
            <T ns="Submit" k={path === "own" ? "myOwnPoem" : "anotherPoetPoem"} />
          </span>
        }
        intro={path === "own" ? <LocalizedOwnIntro poetName={poetName} /> : <T ns="Submit" k="subtitle" />}
      />
      {children}
    </PageShell>
  );
}
