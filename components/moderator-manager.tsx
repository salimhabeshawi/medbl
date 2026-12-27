"use client";

import {
  useCallback,
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { ChevronsUpDown, UserMinus, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  addModerator,
  removeModerator,
  searchUsers,
} from "@/app/[locale]/moderate/(owner)/admins/actions";
import { LocalizedDate } from "@/components/i18n/localized";
import { LoadingSpinner } from "@/components/loading-spinner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { AdminError, AdminUser, ModeratorRow } from "@/lib/admin-users";

const SEARCH_DEBOUNCE_MS = 250;

type PendingChange = { kind: "add" | "remove"; row: ModeratorRow };

function poetName(row: { poet_name_am: string | null; poet_name_en: string | null }) {
  return row.poet_name_am || row.poet_name_en;
}

function RoleBadge({ role }: { role: ModeratorRow["role"] }) {
  const t = useTranslations("Moderate");
  if (role === "super_admin") return <Badge>{t("roleSuperAdmin")}</Badge>;
  if (role === "member") return <Badge variant="outline">{t("roleMember")}</Badge>;
  return <Badge variant="secondary">{t("roleModerator")}</Badge>;
}

export function ModeratorManager({ moderators }: { moderators: ModeratorRow[] }) {
  const t = useTranslations("Moderate");
  const [change, setChange] = useState<PendingChange | null>(null);
  const [pending, startTransition] = useTransition();
  // Falls back to the server's list when the transition ends, which is what
  // rolls an optimistic change back after an error.
  const [rows, applyChange] = useOptimistic(
    moderators,
    (current: ModeratorRow[], { kind, row }: PendingChange) =>
      kind === "add"
        ? [...current.filter((item) => item.id !== row.id), row]
        : current.filter((item) => item.id !== row.id),
  );

  function confirm() {
    if (!change) return;
    const { kind, row } = change;
    startTransition(async () => {
      applyChange(change);
      setChange(null);
      let error: AdminError | null = "failed";
      try {
        const result = await (kind === "add" ? addModerator(row.id) : removeModerator(row.id));
        error = result.ok ? null : result.error;
      } catch {
        // Network failure, or access was lost: reported below.
      }
      if (error) toast.error(t(`adminError_${error}`));
      else toast.success(t(kind === "add" ? "adminAdded" : "adminRemoved", { email: row.email }));
    });
  }

  return (
    <>
      <UserSearch
        staffIds={new Set(rows.map((row) => row.id))}
        busy={pending}
        onAdd={(user) =>
          setChange({
            kind: "add",
            row: {
              id: user.id,
              email: user.email,
              role: "moderator",
              last_sign_in_at: user.last_sign_in_at,
              poet_name_am: user.poet_name_am,
              poet_name_en: user.poet_name_en,
              reviews_done: 0,
              moderator_since: null,
            },
          })
        }
      />

      <h3 className="mt-10 mb-4 text-lg font-semibold">{t("currentModerators")}</h3>
      <ul className="flex flex-col gap-3" aria-busy={pending || undefined}>
        {rows.map((row) => (
          <li key={row.id}>
            <Card className="border-border shadow-none">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar>
                    <AvatarFallback className="bg-secondary text-secondary-foreground">
                      {row.email[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{row.email}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <RoleBadge role={row.role} />
                      {poetName(row) ? <span>{poetName(row)}</span> : null}
                    </div>
                  </div>
                </div>
                <dl className="grid grid-cols-3 gap-4 text-sm sm:w-80">
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("moderatorSince")}</dt>
                    <dd>{row.moderator_since ? <LocalizedDate iso={row.moderator_since} /> : "–"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("lastSignIn")}</dt>
                    <dd>{row.last_sign_in_at ? <LocalizedDate iso={row.last_sign_in_at} /> : "–"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("reviewsDone")}</dt>
                    <dd className="tabular-nums">{row.reviews_done}</dd>
                  </div>
                </dl>
                <div className="sm:w-28 sm:text-right">
                  {row.role === "super_admin" ? null : (
                    <Button
                      type="button"
                      variant="destructive"
                      className="w-full sm:w-auto"
                      disabled={pending}
                      aria-label={t("removeModeratorNamed", { email: row.email })}
                      onClick={() => setChange({ kind: "remove", row })}
                    >
                      {pending ? <LoadingSpinner /> : <UserMinus aria-hidden="true" />}
                      {t("removeModerator")}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      {rows.every((row) => row.role === "super_admin") ? (
        <p className="mt-4 text-sm text-muted-foreground">{t("noModerators")}</p>
      ) : null}

      <AlertDialog open={change !== null} onOpenChange={(open) => !open && setChange(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t(change?.kind === "remove" ? "removeModeratorTitle" : "addModeratorTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(change?.kind === "remove" ? "removeModeratorDesc" : "addModeratorDesc", {
                email: change?.row.email ?? "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant={change?.kind === "remove" ? "destructive" : "default"}
              onClick={confirm}
            >
              {t(change?.kind === "remove" ? "removeModerator" : "addModerator")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function UserSearch({
  staffIds,
  busy,
  onAdd,
}: {
  staffIds: Set<string>;
  busy: boolean;
  onAdd: (user: AdminUser) => void;
}) {
  const t = useTranslations("Moderate");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<AdminError | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async (value: string) => {
    // Only the newest request may update the list.
    const ticket = ++latest.current;
    let next: { users: AdminUser[]; error: AdminError | null };
    try {
      const result = await searchUsers(value);
      next = result.ok ? { users: result.users, error: null } : { users: [], error: result.error };
    } catch {
      next = { users: [], error: "failed" };
    }
    if (ticket !== latest.current) return;
    setUsers(next.users);
    setError(next.error);
    setLoading(false);
  }, []);

  const term = query.trim();
  const tooShort = term.length === 1;

  useEffect(() => {
    if (!open || tooShort) return;
    const timer = setTimeout(() => void load(term), term ? SEARCH_DEBOUNCE_MS : 0);
    return () => clearTimeout(timer);
  }, [open, term, tooShort, load]);

  function blockedReason(user: AdminUser): string | null {
    if (user.role === "super_admin") return t("blockedSuperAdmin");
    if (staffIds.has(user.id)) return t("blockedAlready");
    if (user.is_banned) return t("blockedBanned");
    return null;
  }

  let message: string | null = null;
  if (tooShort) message = t("searchTooShort");
  else if (error) message = t(`adminError_${error}`);
  else if (!loading && users.length === 0) message = t("searchEmpty");

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setLoading(true);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="h-11 w-full max-w-xl justify-between bg-card px-3 font-normal text-muted-foreground"
        >
          <span className="flex min-w-0 items-center gap-2">
            <UserPlus className="text-primary" aria-hidden="true" />
            <span className="truncate">{t("searchTrigger")}</span>
          </span>
          <ChevronsUpDown aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(36rem,calc(100vw-2rem))] p-0"
      >
        <Command shouldFilter={false} label={t("searchTrigger")}>
          <CommandInput
            value={query}
            onValueChange={(value) => {
              setQuery(value);
              setLoading(value.trim().length !== 1);
            }}
            placeholder={t("searchPlaceholder")}
            icon={loading ? <LoadingSpinner /> : undefined}
          />
          <CommandList aria-busy={loading || undefined}>
            {message ? (
              <p
                role={error ? "alert" : "status"}
                className="px-4 py-8 text-center text-sm text-muted-foreground"
              >
                {message}
              </p>
            ) : (
              <CommandGroup heading={term ? t("searchResults") : t("recentUsers")}>
                {users.map((user) => {
                  const blocked = blockedReason(user);
                  return (
                    <CommandItem
                      key={user.id}
                      value={user.id}
                      disabled={blocked !== null || busy}
                      onSelect={() => {
                        setOpen(false);
                        onAdd(user);
                      }}
                    >
                      <Avatar className="shrink-0">
                        <AvatarFallback className="bg-secondary text-secondary-foreground">
                          {user.email[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{user.email}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {poetName(user) ? <>{poetName(user)} · </> : null}
                          {t("joined")} <LocalizedDate iso={user.created_at} />
                          {user.last_sign_in_at ? (
                            <> · {t("lastSignIn")} <LocalizedDate iso={user.last_sign_in_at} /></>
                          ) : null}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <RoleBadge role={user.role} />
                          {blocked}
                        </div>
                      </div>
                      {/* The row itself is the control; this shows what it does. */}
                      <span
                        className={
                          blocked
                            ? "shrink-0 text-xs text-muted-foreground opacity-60"
                            : "shrink-0 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground"
                        }
                      >
                        {t("addModerator")}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
