"use client";

import { usePathname } from "next/navigation";
import { publicPathname } from "@/lib/locale";

/** usePathname() for the address the reader sees. Always use this one. */
export const usePublicPathname = () => publicPathname(usePathname());
