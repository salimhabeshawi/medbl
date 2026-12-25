"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

const className =
  "mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline";

/**
 * True when the previous history entry is a page of this site. document.referrer
 * only describes the last full page load, so it misses in-app navigation: in
 * the installed app it is always empty. It stays as the fallback for browsers
 * without the Navigation API, whose entries are same-origin by definition.
 */
function hasInAppHistory(): boolean {
  const { navigation } = window as Window & {
    navigation?: { canGoBack: boolean };
  };
  if (navigation) return navigation.canGoBack;
  return (
    window.history.length > 1 &&
    document.referrer !== "" &&
    new URL(document.referrer).origin === window.location.origin
  );
}

export function BackLink({
  fallbackHref,
  children,
}: {
  fallbackHref: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (hasInAppHistory()) {
      event.preventDefault();
      router.back();
    }
  }

  return (
    <Link href={fallbackHref} onClick={handleClick} className={className}>
      <ArrowLeft className="size-4" aria-hidden="true" />
      <span>{children}</span>
    </Link>
  );
}

export function StaticBackLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={className}>
      <ArrowLeft className="size-4" aria-hidden="true" />
      <span>{children}</span>
    </Link>
  );
}
