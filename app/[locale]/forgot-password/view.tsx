import { AddressNotice } from "@/components/action-error";
import { ForgotPasswordCard } from "@/components/recovery-forms";

/** Shared by the page and its loading state. */
export function ForgotPasswordView({ error }: { error?: string }) {
  return <ForgotPasswordCard notice={<AddressNotice code={error} tone="info" />} />;
}
