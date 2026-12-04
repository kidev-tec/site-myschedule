/**
 * fetch wrapper da Admin API — Bearer token Firebase, sem Axios (PLAN §5).
 * Nunca registra token/Authorization/resposta no console.
 */
import type { IdTokenResult } from "firebase/auth";

import { adminEnv } from "./env";

export const API_BASE = () => adminEnv().apiBaseUrl ?? "";

export class ApiError extends Error {
  status: number;
  code: string | null;
  constructor(status: number, message: string, code: string | null = null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type TokenGetter = () => Promise<IdTokenResult | null>;
export type Area = "admin" | "customer";

/**
 * Um login para cada área: o painel (/v1/admin/*) e o cliente (o resto).
 * A escolha é pelo endereço da chamada, então uma aba de cliente nunca troca
 * o login usado pelo painel (e vice-versa).
 */
const getters: Record<Area, TokenGetter> = {
  admin: async () => null,
  customer: async () => null,
};

/** Injetado pelos stores (evita ciclo de import firebase ⇄ api). */
export function setTokenGetter(fn: TokenGetter, area: Area = "admin") {
  getters[area] = fn;
}

export const areaOf = (path: string): Area =>
  path.startsWith("/v1/admin") ? "admin" : "customer";

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await getters[areaOf(path)]();
  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token.token}`;
  const res = await fetch(`${API_BASE()}${path}`, { ...init, headers });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      (body.error as string) ?? `erro ${res.status}`,
      // ex.: "price_changed" no pagamento; sem code, repete o erro
      (body.code as string) ?? (body.error as string) ?? null,
    );
  }
  return body as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
};
