"use client";

import { useEffect } from "react";

/**
 * The outline of personal and staff lists from their last visit, so that the next
 * visit can show the right skeleton. It lives in this tab's memory only, holds no
 * words (lib/outline.ts), and is dropped when the session changes.
 */
const shapes = new Map<string, unknown>();

export const recallShape = <S,>(id: string): S | undefined => shapes.get(id) as S | undefined;
export const forgetShapes = () => shapes.clear();

export function RememberShape({ id, shape }: { id: string; shape: unknown }) {
  useEffect(() => {
    shapes.set(id, shape);
  }, [id, shape]);
  return null;
}
