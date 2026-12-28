import { tokenService } from "./token.service";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured");
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);

    this.name = "ApiError";
    this.status = status;
  }
}

type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: HeadersInit;
  cache?: RequestCache;

  requiresAuth?: boolean;
  retryOn401?: boolean;
};

type TokenSnapshot = ReturnType<typeof tokenService.getSnapshot>;

async function fetchOnce<T>(
  endpoint: string,
  options: ApiRequestOptions,
  accessToken: string | null,
): Promise<T> {
  const { method = "GET", body, headers, cache } = options;

  const requestHeaders = new Headers(headers);

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (accessToken) {
    requestHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: requestHeaders,
    credentials: "include",

    cache: options.requiresAuth ? "no-store" : cache,

    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof result?.message === "string"
        ? result.message
        : `Request failed with status ${response.status}`,
    );
  }

  return result as T;
}

function assertSameSession(snapshot: TokenSnapshot): void {
  const current = tokenService.getSnapshot();

  if (snapshot.sessionVersion !== current.sessionVersion) {
    throw new ApiError(401, "Phiên đăng nhập đã thay đổi.");
  }
}

async function sendProtected<T>(
  endpoint: string,
  options: ApiRequestOptions,
  snapshot: TokenSnapshot,
): Promise<T> {
  assertSameSession(snapshot);

  if (!snapshot.accessToken) {
    throw new ApiError(401, "Authentication required");
  }

  const result = await fetchOnce<T>(endpoint, options, snapshot.accessToken);

  assertSameSession(snapshot);

  return result;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  // Public API không tự động Refresh.
  if (!options.requiresAuth) {
    return fetchOnce<T>(endpoint, options, null);
  }

  // Access Token trong memory chỉ được dùng ở trình duyệt.
  if (typeof window === "undefined") {
    throw new Error("Protected API requests must run in the browser");
  }

  const initial = tokenService.getSnapshot();

  if (!initial.accessToken) {
    throw new ApiError(401, "Authentication required");
  }

  const retryOn401 = options.retryOn401 ?? (options.method ?? "GET") === "GET";

  // Request lần đầu.
  try {
    return await sendProtected<T>(endpoint, options, initial);
  } catch (error) {
    assertSameSession(initial);

    if (!(error instanceof ApiError) || error.status !== 401 || !retryOn401) {
      throw error;
    }
  }

  // Refresh nếu Access Token chưa được request khác cập nhật.
  if (tokenService.getSnapshot().tokenVersion === initial.tokenVersion) {
    const { refresh } = await import("./auth.service");

    assertSameSession(initial);

    if (tokenService.getSnapshot().tokenVersion === initial.tokenVersion) {
      await refresh();
    }
  }

  assertSameSession(initial);

  const latest = tokenService.getSnapshot();

  // Retry tối đa một lần.
  try {
    return await sendProtected<T>(endpoint, options, latest);
  } catch (error) {
    assertSameSession(latest);

    if (
      error instanceof ApiError &&
      error.status === 401 &&
      tokenService.getSnapshot().tokenVersion === latest.tokenVersion
    ) {
      tokenService.clearAccessToken();
    }

    throw error;
  }
}

export async function getProducts() {
  return apiRequest("/products", {
    method: "GET",
    cache: "no-store",
  });
}
