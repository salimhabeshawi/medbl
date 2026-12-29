"use client";

import { useSearchParams } from "next/navigation";

/** loading.tsx receives no search params; this picks the part that fits the address. */
export function ParamSwitch({
  name,
  cases,
  fallback,
}: {
  name: string;
  cases: Record<string, React.ReactNode>;
  fallback: React.ReactNode;
}) {
  const value = useSearchParams().get(name) ?? "";
  return Object.hasOwn(cases, value) ? cases[value] : fallback;
}
