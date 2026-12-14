import { apiRequest } from "./api";
import { tokenService } from "./token.service";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

let refreshPromise: Promise<string> | null = null;

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: "customer" | "seller" | "admin";
};

type AuthResponseData = {
  user?: AuthUser;
  accessToken: string;
} & Partial<AuthUser>;

export async function login(
  email: string,
  password: string,
): Promise<AuthUser> {
  const result = await apiRequest<{
    success: boolean;
    data: AuthResponseData;
  }>("/auth/login", {
    method: "POST",
    body: {
      email,
      password,
    },
  });

  const { user, accessToken } = result.data;

  if (!accessToken) {
    throw new Error("Access token is missing");
  }

  const authUser: AuthUser = user ?? {
    id: result.data.id!,
    fullName: result.data.fullName!,
    email: result.data.email!,
    role: result.data.role!,
  };

  tokenService.setAccessToken(accessToken);

  return authUser;
}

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

export async function refresh(): Promise<string> {
  if (!refreshPromise) {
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

        tokenService.setAccessToken(accessToken);

        return accessToken;
      } catch (error) {
        tokenService.clearAccessToken();
        throw error;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}
