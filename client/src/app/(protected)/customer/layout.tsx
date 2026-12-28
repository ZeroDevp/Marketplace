import type { ReactNode } from "react";
import RequireAuth from "@/features/auth/require-auth";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <RequireAuth allowedRoles={["customer"]}>{children}</RequireAuth>;
}
