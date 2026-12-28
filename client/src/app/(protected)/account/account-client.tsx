"use client";

import Link from "next/link";
import { useAuth } from "@/features/auth/auth.context";

export default function AccountPage() {
  const { user, logout, isLoggingOut } = useAuth();

  if (!user) return null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 text-slate-900 shadow-lg">
        <h1 className="text-2xl font-bold">Tài khoản của tôi</h1>

        <div className="mt-6 space-y-3">
          <p>Họ tên: {user.fullName}</p>
          <p>Email: {user.email}</p>
          <p>Vai trò: {user.role}</p>
        </div>

        <Link
          href="/"
          className="mt-6 block rounded-lg border border-slate-300 px-4 py-3 text-center"
        >
          Về trang chủ
        </Link>

        <button
          type="button"
          onClick={() => {
            void logout().catch(() => {
              // Auth Context sẽ xử lý lỗi.
            });
          }}
          disabled={isLoggingOut}
          className="mt-4 w-full rounded-lg bg-red-600 px-4 py-3 font-semibold text-white disabled:opacity-60"
        >
          Đăng xuất
        </button>
      </section>
    </main>
  );
}
