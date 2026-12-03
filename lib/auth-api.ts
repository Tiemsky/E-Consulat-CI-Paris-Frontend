export type AuthUser = {
  name: string;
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
  message?: string;
  errors?: Record<string, string[]>;
  verification_required?: boolean;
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
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"
).replace(/\/$/, "");

export async function authRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT";
    body?: unknown;
    accessToken?: string | null;
  } = {},
): Promise<ApiEnvelope<T>> {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Client-Type": "web",
        ...(options.accessToken
          ? { Authorization: `Bearer ${options.accessToken}` }
          : {}),
      },
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
    });
  } catch {
    throw new AuthApiError(
      "Le service est momentanément inaccessible. Vérifiez votre connexion puis réessayez.",
      0,
    );
  }

  const payload = (await response.json().catch(() => ({}))) as ApiEnvelope<T>;

  if (!response.ok) {
    const fields = payload.errors ?? {};
    const message = Object.values(fields)[0]?.[0] ?? payload.message;
    throw new AuthApiError(
      message ?? "La demande n’a pas pu aboutir. Réessayez dans un instant.",
      response.status,
      fields,
      payload.verification_required === true,
    );
  }

  return payload;
}

export function firstFieldError(
  error: AuthApiError | null,
  field: string,
): string | undefined {
  return error?.fields[field]?.[0];
}
