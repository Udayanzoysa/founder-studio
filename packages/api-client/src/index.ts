export type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  idempotencyKey?: string;
};

const apiBase = "/api/v1";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? await response.json() : undefined;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.code ?? "request_failed",
      payload?.message ?? "The request could not be completed. Please try again.",
      payload?.fieldErrors,
    );
  }
  if (!isJson && response.status !== 204) {
    throw new ApiError(response.status, "unexpected_response", "The API returned an unexpected response.");
  }
  return payload as T;
}

async function send(path: string, init: RequestInit) {
  try {
    return await fetch(apiBase + path, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(0, "network_error", "Could not connect to the studio API. Please try again.");
  }
}

async function csrfToken(signal?: AbortSignal) {
  const response = await send("/auth/csrf/", { method: "GET", signal });
  return (await parseResponse<{ csrfToken: string }>(response)).csrfToken;
}

async function request<T>(path: string, options: RequestOptions, form?: FormData): Promise<T> {
  const { method = "GET", body, signal, idempotencyKey } = options;
  const headers = new Headers({ Accept: "application/json" });
  if (method !== "GET") headers.set("X-CSRFToken", await csrfToken(signal));
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  if (!form && body !== undefined) headers.set("Content-Type", "application/json");
  const response = await send(path.startsWith("/") ? path : "/" + path, {
    method,
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    headers,
    signal,
  });
  return parseResponse<T>(response);
}

export function api<T>(path: string, options: RequestOptions = {}) {
  return request<T>(path, options);
}

export function apiUpload<T>(path: string, form: FormData, options: Omit<RequestOptions, "body"> = {}) {
  return request<T>(path, { method: "POST", ...options }, form);
}

export function newIdempotencyKey() {
  return crypto.randomUUID();
}
