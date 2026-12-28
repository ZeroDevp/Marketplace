import { apiRequest } from "./api";
import { tokenService } from "./token.service";

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: "customer" | "seller" | "admin";
};

let loginPromise: Promise<AuthUser> | null = null;
let refreshPromise: Promise<string> | null = null;
let logoutPromise: Promise<void> | null = null;

let logoutRequested = false;

// Login
export async function login(
  email: string,
  password: string,
): Promise<AuthUser> {
  if (logoutPromise || loginPromise || refreshPromise) {
    throw new Error("Đang xử lý xác thực. Vui lòng thử lại.");
  }

  loginPromise = (async () => {
    const result = await apiRequest<{
      success: boolean;
      data: {
        user: AuthUser;
        accessToken: string;
      };
    }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });

    const { user, accessToken } = result.data;

    if (!user || !accessToken) {
      throw new Error("Phản hồi đăng nhập không hợp lệ.");
    }

    if (logoutPromise) {
      throw new Error("Đăng nhập đã bị hủy vì đang đăng xuất.");
    }

    tokenService.startSession(accessToken);

    logoutRequested = false;

    return user;
  })().finally(() => {
    loginPromise = null;
  });

  return loginPromise;
}

// Register
export async function register(data: {
  fullName: string;
  email: string;
  password: string;
}) {
  const result = await apiRequest<{
    success: boolean;
    data: AuthUser;
  }>("/auth/register", {
    method: "POST",
    body: data,
  });

  return result.data;
}

// Refresh
export async function refresh(): Promise<string> {
  if (logoutRequested || loginPromise) {
    throw new Error("Không thể refresh trong lúc thay đổi phiên đăng nhập.");
  }

  if (!refreshPromise) {
    const sessionVersion = tokenService.getSnapshot().sessionVersion;

    refreshPromise = (async () => {
      try {
        const result = await apiRequest<{
          success: boolean;
          data: {
            accessToken: string;
          };
        }>("/auth/refresh", {
          method: "POST",
        });

        const accessToken = result.data.accessToken;

        if (!accessToken) {
          throw new Error("Access token is missing");
        }

        if (
          logoutRequested ||
          sessionVersion !== tokenService.getSnapshot().sessionVersion
        ) {
          throw new Error("Phiên đăng nhập đã thay đổi.");
        }

        tokenService.setAccessToken(accessToken);

        return accessToken;
      } catch (error) {
        if (sessionVersion === tokenService.getSnapshot().sessionVersion) {
          tokenService.clearAccessToken();
        }

        throw error;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

// Current User
export async function getMe(): Promise<AuthUser> {
  const result = await apiRequest<{
    success: boolean;
    data: AuthUser;
  }>("/users/me", {
    method: "GET",
    requiresAuth: true,
    cache: "no-store",
  });

  return result.data;
}

// Logout
export function logout(): Promise<void> {
  if (logoutPromise) {
    return logoutPromise;
  }

  logoutRequested = true;

  tokenService.clearAccessToken();

  const pendingRefresh = refreshPromise;
  const pendingLogin = loginPromise;

  logoutPromise = (async () => {
    await Promise.allSettled([pendingRefresh, pendingLogin]);

    await apiRequest<{
      success: boolean;
      message: string;
    }>("/auth/logout", {
      method: "POST",
    });
  })().finally(() => {
    tokenService.clearAccessToken();

    logoutPromise = null;
  });

  return logoutPromise;
}
