"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useAuth } from "./auth.context";
import type { AuthUser } from "@/services/auth.service";

type RequireAuthProps = {
  children: ReactNode;
  allowedRoles?: readonly AuthUser["role"][];
};

export default function RequireAuth({
  children,
  allowedRoles,
}: RequireAuthProps) {
  const router = useRouter();

  const { user, status, isLoggingOut } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated" && !isLoggingOut) {
      router.replace("/login");
    }
  }, [status, isLoggingOut, router]);

  // Chờ khôi phục phiên hoặc hoàn tất Logout.
  if (status === "loading" || isLoggingOut) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Đang kiểm tra phiên đăng nhập...</p>
      </main>
    );
  }

  // Chưa đăng nhập.
  if (status !== "authenticated" || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Đang chuyển đến trang đăng nhập...</p>
      </main>
    );
  }

  // Đã đăng nhập nhưng không có quyền phù hợp.
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-100 p-6 text-slate-900">
        <h1 className="text-5xl font-bold text-red-600">403</h1>

        <p className="mt-4">Bạn không có quyền truy cập khu vực này.</p>

        <Link
          href="/account"
          className="mt-6 rounded-lg bg-slate-900 px-4 py-3 text-white"
        >
          Quay về tài khoản
        </Link>
      </main>
    );
  }

  // Xác thực và phân quyền thành công.
  return <>{children}</>;
}
