"use client";

import { useActionState } from "react";
import { unstable_rethrow } from "next/navigation";
import type { ActionError } from "@/lib/action-errors";

/**
 * useActionState for server actions. When the connection is lost the call throws, and
 * without this the error page would replace the form and everything typed in it.
 */
export function useFormAction<S extends { error?: ActionError }>(
  action: (previous: S, formData: FormData) => Promise<S>,
) {
  return useActionState(async (previous: S, formData: FormData): Promise<S> => {
    try {
      return await action(previous, formData);
    } catch (error) {
      // Redirects travel as errors.
      unstable_rethrow(error);
      return { error: "connection" } as S;
    }
  }, {} as Awaited<S>);
}

/**
 * ref for a form that stays open after an answer. React resets a form when its action has
 * finished, and Radix selects then jump back to their first value: a moderator's chosen
 * category would be lost with every refused save. React's own handlers are switched off at
 * that moment, so this has to be a native listener, ahead of the ones of the selects.
 */
export function keepValues(form: HTMLFormElement | null) {
  if (!form) return;
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  form.addEventListener("reset", stop, { capture: true });
  return () => form.removeEventListener("reset", stop, { capture: true });
}
