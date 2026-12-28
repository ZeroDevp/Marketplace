import type { ReactNode } from "react";
import RequireAuth from "@/features/auth/require-auth";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RequireAuth allowedRoles={["admin"]}>{children}</RequireAuth>;
}
