import { redirect } from "next/navigation";
import { ListPagination } from "@/components/list-pagination";
import { QUEUE_PAGE_SIZE, queueHref } from "@/lib/paging";
import { parsePage } from "@/lib/seo/urls";
import { createClient } from "@/lib/supabase/server";
import { firstRelation } from "@/lib/relations";
import type { RepeatMatch } from "@/lib/repeats";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RememberShape } from "@/components/remembered-shape";
import type { CategorySelectRecord } from "@/components/category-select";
import { AlertTriangle } from "lucide-react";
import { LocalizedEmptyState, T } from "@/components/i18n/localized";
import { getSubmitters } from "@/lib/submitters";
import { outlineOf } from "@/lib/outline";
import { QueueFrame, ReviewList, type ReviewItem } from "./view";

export const metadata = { title: "Moderation — submissions" };

type PoetMatch = {
  id: string;
  name_am: string;
  name_en: string | null;
};

export default async function ModerateSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[]; show?: string | string[] }>;
}) {
  const params = await searchParams;
  const page = parsePage(params.page);
  const onlyRepeats = params.show === "repeats";
  const from = (page - 1) * QUEUE_PAGE_SIZE;
  const supabase = await createClient();
  // Oldest first, like the queue itself.
  const { data: repeatRows } = await supabase.rpc("repeats_in_queue");
  const repeatIds = ((repeatRows ?? []) as { id: string }[]).map(({ id }) => id);
  let query = supabase
    .from("poem_submissions")
    .select(
      "id, submitted_by, title, body, source, category_id, tags, created_at, status, poet_id, proposed_poet_name_am, proposed_poet_name_en, proposed_poet_bio, poets(name_am, name_en)",
      { count: "exact" },
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .order("id");
  query = onlyRepeats
    ? query.in("id", repeatIds.slice(from, from + QUEUE_PAGE_SIZE))
    : query.range(from, from + QUEUE_PAGE_SIZE - 1);
  const { data, error, count } = await query;
  const total = onlyRepeats ? repeatIds.length : (count ?? 0);
  // The last card of a page may just have been reviewed.
  if (page > 1 && !data?.length) redirect(queueHref(onlyRepeats, 1));

  if (error) {
    return (
      <QueueFrame onlyRepeats={onlyRepeats}>
        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" />
          <AlertTitle><T ns="Moderate" k="loadSubmissionsError" /></AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      </QueueFrame>
    );
  }

  const submissions = data ?? [];
  const { data: categoryRows } = await supabase
    .from("categories")
    .select("id, name_am, name_en")
    .order("name_en");
  const categories = (categoryRows ?? []) as CategorySelectRecord[];

  // For proposals, fetch the top fuzzy-matched existing poets so the
  // moderator can avoid creating a duplicate registry entry.
  const proposedSubs = submissions.filter((s) => s.proposed_poet_name_am);
  const matchResults = await Promise.all(
    proposedSubs.map((s) =>
      supabase.rpc("match_poets", { p_name: s.proposed_poet_name_am }),
    ),
  );
  const matchesBySubmission = new Map<string, PoetMatch[]>();
  proposedSubs.forEach((s, i) => {
    const { data: matches, error: matchError } = matchResults[i];
    matchesBySubmission.set(
      s.id,
      matchError ? [] : ((matches ?? []) as PoetMatch[]),
    );
  });

  // Published, waiting, rejected, or removed texts that look like these.
  const repeatResults = await Promise.all(
    submissions.map((s) => supabase.rpc("find_repeats", { p_submission_id: s.id })),
  );
  const repeatsBySubmission = new Map(
    submissions.map((s, i) => [s.id, (repeatResults[i].data ?? []) as RepeatMatch[]]),
  );

  const submitters = await getSubmitters(supabase, submissions.map((sub) => sub.submitted_by));

  const reviews = submissions.map((sub): ReviewItem => {
    const poet = firstRelation<{ name_am: string; name_en: string }>(sub.poets);
    return {
      id: sub.id,
      title: sub.title,
      body: sub.body,
      source: sub.source,
      categoryId: sub.category_id,
      tags: Array.isArray(sub.tags) ? sub.tags : null,
      poetId: sub.poet_id,
      poetName: poet ? (poet.name_am ?? poet.name_en ?? null) : null,
      proposal: sub.proposed_poet_name_am
        ? {
            nameAm: sub.proposed_poet_name_am,
            nameEn: sub.proposed_poet_name_en,
            bio: sub.proposed_poet_bio,
          }
        : null,
      matches: matchesBySubmission.get(sub.id) ?? [],
      repeats: repeatsBySubmission.get(sub.id) ?? [],
      createdAt: sub.created_at,
      submitter: submitters.get(sub.submitted_by) ?? null,
    };
  });

  return (
    <QueueFrame count={total} repeats={repeatIds.length} onlyRepeats={onlyRepeats}>
      {onlyRepeats ? null : <RememberShape id="review-queue" shape={outlineOf(reviews.slice(0, 5))} />}
      {reviews.length > 0 ? (
        <>
          <ReviewList items={reviews} categories={categories} />
          <ListPagination
            page={page}
            totalPages={Math.ceil(total / QUEUE_PAGE_SIZE)}
            href={(target) => queueHref(onlyRepeats, target)}
          />
        </>
      ) : (
        <LocalizedEmptyState
          ns="Moderate"
          titleKey="queueClear"
          descKey="queueClearDesc"
        />
      )}
    </QueueFrame>
  );
}
