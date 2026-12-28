"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/auth.context";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const { user, status, login, logout, isLoggingOut, logoutError } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading || status === "loading" || isLoggingOut || logoutError) {
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      await login(email.trim(), password);

      setPassword("");
      setShowPassword(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi, vui lòng thử lại.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    setError("");

    try {
      await logout();
    } catch {
      // Lỗi đăng xuất đã được lưu trong Auth Context.
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-slate-900">Đăng nhập</h1>

          <p className="mt-2 text-sm text-slate-500">
            Đăng nhập vào tài khoản Marketplace của bạn
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email
            </label>

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="example@gmail.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Mật khẩu
            </label>

            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 pr-16 text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
              >
                {showPassword ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={
              isLoading ||
              status === "loading" ||
              isLoggingOut ||
              Boolean(logoutError)
            }
            className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "loading"
              ? "Đang kiểm tra phiên..."
              : isLoading
                ? "Đang đăng nhập..."
                : "Đăng nhập"}
          </button>
        </form>

        {/* Login success */}
        {user && (
          <div
            role="status"
            className="mt-6 rounded-lg bg-green-50 p-4 text-sm text-green-700"
          >
            <p className="font-semibold">Bạn đã đăng nhập!</p>

            <p className="mt-2">Xin chào: {user.fullName}</p>
            <p>Email: {user.email}</p>
            <p>Vai trò: {user.role}</p>
          </div>
        )}
        {/* Logout */}
        {(user || isLoggingOut || logoutError) && (
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut || isLoading}
            className="mt-4 w-full rounded-lg bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoggingOut
              ? "Đang đăng xuất..."
              : logoutError
                ? "Thử đăng xuất lại"
                : "Đăng xuất"}
          </button>
        )}

        {logoutError && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600"
          >
            {logoutError}
          </p>
        )}
      </section>
    </main>
  );
}
