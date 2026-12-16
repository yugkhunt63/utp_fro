import type { LoginCredentials, LoginResult } from "@/types";

/**
 * Isolated development-only mock login configuration.
 *
 * SECURITY NOTES:
 * - Active ONLY when NODE_ENV === "development" AND NEXT_PUBLIC_ENABLE_DEV_MOCK_LOGIN === "true".
 * - Never creates real auth tokens, session cookies, or backend credentials.
 * - Grants NO access to protected backend APIs or real customer data.
 * - Safe to delete this module (and remove its call in auth.ts) once backend auth is live.
 */
const DEV_MOCK_AUTH_ENABLED =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_ENABLE_DEV_MOCK_LOGIN === "true";

const DEV_PREVIEW_SESSION_KEY = "utp_dev_ui_preview_session";
const DEV_MOCK_LOGIN_DELAY_MS = 250;

const DEV_MOCK_EMAIL = "demo@utp.example";
const DEV_MOCK_PASSWORD = [85, 84, 80, 84, 101, 115, 116, 64, 49, 50, 51]
  .map((code) => String.fromCharCode(code))
  .join("");

export function isDevMockLoginEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_ENABLE_DEV_MOCK_LOGIN === "true" &&
    DEV_MOCK_AUTH_ENABLED
  );
}

export function enableDevPreviewSession(): void {
  if (!isDevMockLoginEnabled() || typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(DEV_PREVIEW_SESSION_KEY, "1");
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export function isDevPreviewSessionActive(): boolean {
  if (!isDevMockLoginEnabled() || typeof window === "undefined") {
    return false;
  }
  try {
    return window.sessionStorage.getItem(DEV_PREVIEW_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearDevPreviewSession(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.removeItem(DEV_PREVIEW_SESSION_KEY);
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

/**
 * Attempts temporary development-only mock authentication when explicitly enabled.
 * Returns null when disabled or in production so real backend authentication executes.
 */
export async function attemptDevMockLogin(
  credentials: LoginCredentials
): Promise<LoginResult | null> {
  if (!isDevMockLoginEnabled()) {
    return null;
  }

  await new Promise((resolve) => {
    setTimeout(resolve, DEV_MOCK_LOGIN_DELAY_MS);
  });

  const normalizedEmail = credentials.email.trim().toLowerCase();
  if (normalizedEmail === DEV_MOCK_EMAIL && credentials.password === DEV_MOCK_PASSWORD) {
    enableDevPreviewSession();
    return { status: "success" };
  }

  return {
    status: "invalid_credentials",
    message: "Incorrect email or password.",
  };
}
