"use client";

import { createContext, useContext } from "react";

/** What the staff layout already knows, for the loading states below it. */
type Staff = {
  isSuperAdmin: boolean;
  /** Null when the totals could not be read. */
  pendingSubmissions: number | null;
  openReports: number | null;
};

const StaffContext = createContext<Staff>({
  isSuperAdmin: false,
  pendingSubmissions: null,
  openReports: null,
});

export const useStaff = () => useContext(StaffContext);

export function StaffProvider({ value, children }: { value: Staff; children: React.ReactNode }) {
  return <StaffContext value={value}>{children}</StaffContext>;
}
