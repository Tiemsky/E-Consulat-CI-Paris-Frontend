export type AuthUser = {
  name: string;
  first_name?: string | null;
  last_name?: string | null;
  email: string;
  email_verified: boolean;
  role: string;
};

export type AuthSession = {
  user: AuthUser;
  access_token: string;
  token_type: "Bearer";
  expires_in: string;
  refresh_expires_in: string;
  remember_me: boolean;
};

export type ApiEnvelope<T> = {
  data?: T;
  meta?: {
    current_page?: number;
    last_page?: number;
    total?: number;
    per_page?: number;
  };
  message?: string;
  errors?: Record<string, string[]>;
  verification_required?: boolean;
};

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type RequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  accessToken?: string | null;
  /** Appelé avec les en-têtes de réponse (ex. pour renouveler la session avant expiration). */
  onResponseHeaders?: (headers: Headers) => void;
};

export class AuthApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fields: Record<string, string[]> = {},
    public readonly verificationRequired = false,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002/api/v1"
).replace(/\/$/, "");

function preferredLocale(): string {
  if (typeof window === "undefined") return "fr";
  try {
    return window.localStorage.getItem("econsulat:locale") === "en" ? "en" : "fr";
  } catch {
    return "fr";
  }
}

export async function authRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        "X-Client-Type": "web",
        "Accept-Language": preferredLocale(),
        ...(options.accessToken
          ? { Authorization: `Bearer ${options.accessToken}` }
          : {}),
      },
      ...(options.body === undefined
        ? {}
        : { body: options.body instanceof FormData ? options.body : JSON.stringify(options.body) }),
    });
  } catch {
    throw new AuthApiError(
      "Le service est momentanément inaccessible. Vérifiez votre connexion puis réessayez.",
      0,
    );
  }

  options.onResponseHeaders?.(response.headers);

  const payload = (await response.json().catch(() => ({}))) as ApiEnvelope<T>;

  if (!response.ok) {
    const fields = payload.errors ?? {};
    const message =
      response.status === 429
        ? preferredLocale() === "en"
          ? "Too many requests. Please wait a minute and try again."
          : "Trop de requêtes. Patientez une minute puis réessayez."
        : (Object.values(fields)[0]?.[0] ?? payload.message);
    throw new AuthApiError(
      message ?? "La demande n’a pas pu aboutir. Réessayez dans un instant.",
      response.status,
      fields,
      payload.verification_required === true,
    );
  }

  return payload;
}

export async function authDownload(
  path: string,
  accessToken: string,
  options: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<Blob> {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/pdf, application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-Client-Type": "web",
        "Accept-Language": preferredLocale(),
        ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
  } catch {
    throw new AuthApiError(
      "Le service est momentanément inaccessible. Vérifiez votre connexion puis réessayez.",
      0,
    );
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ApiEnvelope<unknown>;
    const message = Object.values(payload.errors ?? {})[0]?.[0] ?? payload.message;
    throw new AuthApiError(
      message ?? "Le document n’a pas pu être téléchargé. Réessayez dans un instant.",
      response.status,
      payload.errors ?? {},
    );
  }

  return response.blob();
}

export function firstFieldError(
  error: AuthApiError | null,
  field: string,
): string | undefined {
  return error?.fields[field]?.[0];
}
