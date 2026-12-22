"use client";

import { useSyncExternalStore } from "react";
import { useTheme, type Theme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";

const options: { value: Theme; key: string; icon: typeof Sun }[] = [
  { value: "light", key: "light", icon: Sun },
  { value: "dark", key: "dark", icon: Moon },
  { value: "system", key: "device", icon: Monitor },
];

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function ThemeToggle({
  variant = "desktop",
}: {
  variant?: "desktop" | "mobile";
}) {
  const { theme, setTheme } = useTheme();
  const t = useTranslations("Common");
  const mounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const value = theme ?? "system";
  const ActiveIcon =
    !mounted || value === "system"
      ? Monitor
      : value === "dark"
        ? Moon
        : Sun;

  if (variant === "mobile") {
    return (
      <div className="space-y-2 px-4 py-2">
        <p className="text-xs font-medium uppercase text-background/60">
          {t("theme")}
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-background/15 bg-background/5 p-1">
          {options.map((option) => {
            const Icon = option.icon;
            const active = value === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                className={
                  active
                    ? "flex items-center justify-center gap-1.5 rounded-md bg-background px-2 py-2 text-xs font-medium text-foreground"
                    : "flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-medium text-muted-foreground transition hover:bg-background/10"
                }
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {t(option.key)}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          className="rounded-full border-border bg-background text-foreground"
          aria-label={t("theme")}
        >
          <ActiveIcon className="size-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-40 border-border bg-popover"
      >
        <DropdownMenuLabel>{t("theme")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(nextTheme) => {
            if (options.some((option) => option.value === nextTheme)) {
              setTheme(nextTheme as Theme);
            }
          }}
        >
          {options.map((option) => {
            const Icon = option.icon;

            return (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                <Icon className="text-primary" aria-hidden="true" />
                {t(option.key)}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
