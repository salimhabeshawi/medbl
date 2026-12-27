"use client";

import Link from "next/link";
import { usePublicPathname } from "@/components/use-public-pathname";
import { cn } from "cn";
import { useTranslations } from "next-intl";
import { ModerationDot } from "./moderation-dot";

type LinkDef = {
  href: string;
  labelKey: string;
  dot?: boolean;
  mobileAppOnly?: boolean;
};

function isActive(pathname: string, href: string) {
  if (href === "/home") {
    return pathname === "/home";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav({ links }: { links: LinkDef[] }) {
  const pathname = usePublicPathname();
  const tNav = useTranslations("Nav");

  return (
    <nav className="hidden items-center gap-5 text-sm font-medium text-foreground md:flex lg:gap-7">
      {links.map((link) => {
        const active = isActive(pathname, link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "items-center gap-1.5 transition",
              active ? "text-primary hover:text-primary/80" : "hover:text-primary",
              link.mobileAppOnly
                ? "hidden mobile-app:inline-flex"
                : "inline-flex",
            )}
          >
            {tNav(link.labelKey)}
            {link.dot ? <ModerationDot /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
