function normalizeUrl(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  return trimmed && trimmed.length > 0 ? trimmed.replace(/\/+$/, "") : undefined;
}

/**
 * Shared fallback base URL for backend API requests, read from NEXT_PUBLIC_API_URL.
 * Undefined when the environment variable is unset or empty.
 */
export const API_BASE_URL: string | undefined = normalizeUrl(
  process.env.NEXT_PUBLIC_API_URL
);

/**
 * Customer-facing API base URL, read from NEXT_PUBLIC_CUSTOMER_API_URL
 * (falling back to NEXT_PUBLIC_API_URL if unset).
 */
export const CUSTOMER_API_BASE_URL: string | undefined =
  normalizeUrl(process.env.NEXT_PUBLIC_CUSTOMER_API_URL) ?? API_BASE_URL;

/**
 * Shopkeeper-facing API base URL, read from NEXT_PUBLIC_SHOPKEEPER_API_URL
 * (falling back to NEXT_PUBLIC_API_URL if unset).
 */
export const SHOPKEEPER_API_BASE_URL: string | undefined =
  normalizeUrl(process.env.NEXT_PUBLIC_SHOPKEEPER_API_URL) ?? API_BASE_URL;

export function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Configure NEXT_PUBLIC_API_URL before making API requests."
    );
  }
  return API_BASE_URL;
}

export function getCustomerApiBaseUrl(): string {
  if (!CUSTOMER_API_BASE_URL) {
    throw new Error(
      "NEXT_PUBLIC_CUSTOMER_API_URL or NEXT_PUBLIC_API_URL is not set."
    );
  }
  return CUSTOMER_API_BASE_URL;
}

export function getShopkeeperApiBaseUrl(): string {
  if (!SHOPKEEPER_API_BASE_URL) {
    throw new Error(
      "NEXT_PUBLIC_SHOPKEEPER_API_URL or NEXT_PUBLIC_API_URL is not set."
    );
  }
  return SHOPKEEPER_API_BASE_URL;
}

export async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Executes an authenticated shopkeeper API request using SHOPKEEPER_API_BASE_URL
 * and HttpOnly session cookies.
 */
export function shopkeeperFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const baseUrl = getShopkeeperApiBaseUrl();
  return fetch(`${baseUrl}${path}`, {
    ...init,
    credentials: "include",
  });
}

/**
 * Executes a public customer API request using CUSTOMER_API_BASE_URL
 * without shopkeeper credentials.
 */
export function customerFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const baseUrl = getCustomerApiBaseUrl();
  return fetch(`${baseUrl}${path}`, {
    ...init,
    credentials: "omit",
  });
}
