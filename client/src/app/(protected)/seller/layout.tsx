import type { ReactNode } from "react";
import RequireAuth from "@/features/auth/require-auth";

export default function SellerLayout({ children }: { children: ReactNode }) {
  return <RequireAuth allowedRoles={["seller"]}>{children}</RequireAuth>;
}
