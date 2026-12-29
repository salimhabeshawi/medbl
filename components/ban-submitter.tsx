"use client";

import { UserX } from "lucide-react";
import { useTranslations } from "next-intl";
import { banMember } from "@/app/[locale]/moderate/(staff)/actions";
import { ModerationDialog } from "@/components/moderation-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Submitter } from "@/lib/removal";

/** Bans the member who sent a poem in. Nothing for poems without one, or from staff. */
export function BanSubmitter({ submitter }: { submitter: Submitter | null }) {
  const t = useTranslations("Removal");
  if (!submitter) return null;
  if (submitter.banned) return <Badge variant="destructive">{t("submitterBanned")}</Badge>;
  return (
    <ModerationDialog
      trigger={
        <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive">
          <UserX aria-hidden="true" />
          {t("ban")}
        </Button>
      }
      title={t("banTitle")}
      description={t("banDesc")}
      confirmLabel={t("ban")}
      destructive
      reasonLabel={t("banReason")}
      option={
        submitter.poems > 0
          ? { label: t("banOption", { count: submitter.poems }), hint: t("banOptionHint") }
          : undefined
      }
      onConfirm={({ reason, option }) =>
        banMember({ userId: submitter.id, reason, removePoems: option })
      }
      done={(count) => (count > 0 ? t("bannedWithPoems", { count }) : t("banned"))}
    />
  );
}
