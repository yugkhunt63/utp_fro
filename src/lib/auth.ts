import type {
  ForgotPasswordResult,
  LoginCredentials,
  LoginResult,
  RegisterShopPayload,
  RegisterShopResult,
} from "@/types";
import {
  SHOPKEEPER_API_BASE_URL,
  parseJsonSafe,
  shopkeeperFetch,
} from "./api";
import { attemptDevMockLogin } from "./devMockAuth";

const UNAVAILABLE_MESSAGE = "Unable to connect. Please try again.";

interface ApiErrorBody {
  code?: string;
  message?: string;
}

/**
 * Authenticates a shopkeeper via the shopkeeper API.
 * Never logs credentials or passwords.
 */
export async function loginShopkeeper(
  credentials: LoginCredentials
): Promise<LoginResult> {
  const normalizedEmail = credentials.email.trim();
  if (!normalizedEmail || !credentials.password) {
    return {
      status: "invalid_credentials",
      message: "Incorrect email or password.",
    };
  }

  const devMockResult = await attemptDevMockLogin({
    email: normalizedEmail,
    password: credentials.password,
  });
  if (devMockResult) {
    return devMockResult;
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const response = await shopkeeperFetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: normalizedEmail,
        password: credentials.password,
      }),
    });

    if (response.ok) {
      return { status: "success" };
    }

    const body = await parseJsonSafe<ApiErrorBody>(response);
    if (response.status === 401 || response.status === 403) {
      return {
        status: "invalid_credentials",
        message: body?.message || "Incorrect email or password.",
      };
    }

    return {
      status: "unavailable",
      message: body?.message || UNAVAILABLE_MESSAGE,
    };
  } catch {
    return {
      status: "unavailable",
      message: UNAVAILABLE_MESSAGE,
    };
  }
}

/**
 * Registers a new shopkeeper account via the shopkeeper API.
 * Confirmation password is validated client-side only and never sent or logged.
 */
export async function registerShop(
  payload: RegisterShopPayload
): Promise<RegisterShopResult> {
  const normalizedName = payload.shopName.trim();
  const normalizedAddress = payload.shopAddress.trim();
  const normalizedEmail = payload.email.trim();

  if (
    !normalizedName ||
    !normalizedAddress ||
    !normalizedEmail ||
    !payload.password
  ) {
    return {
      status: "unavailable",
      message: UNAVAILABLE_MESSAGE,
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const response = await shopkeeperFetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopName: normalizedName,
        shopAddress: normalizedAddress,
        email: normalizedEmail,
        password: payload.password,
      }),
    });

    const body = await parseJsonSafe<
      ApiErrorBody & { requiresLogin?: boolean }
    >(response);

    if (response.ok) {
      return {
        status: "success",
        requiresLogin: Boolean(body?.requiresLogin),
      };
    }

    if (response.status === 409 || body?.code === "EMAIL_EXISTS") {
      return {
        status: "email_exists",
        message:
          body?.message || "An account with this email is already registered.",
      };
    }

    return {
      status: "unavailable",
      message: body?.message || UNAVAILABLE_MESSAGE,
    };
  } catch {
    return {
      status: "unavailable",
      message: UNAVAILABLE_MESSAGE,
    };
  }
}

/**
 * Requests a password reset link for a shopkeeper account via the shopkeeper API.
 */
export async function requestPasswordReset(
  email: string
): Promise<ForgotPasswordResult> {
  const normalizedEmail = email.trim();
  if (!normalizedEmail) {
    return {
      status: "unavailable",
      message: "Please enter your email address.",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const response = await shopkeeperFetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalizedEmail }),
    });

    const body = await parseJsonSafe<ApiErrorBody>(response);

    if (response.ok) {
      return {
        status: "success",
        message:
          body?.message ||
          "If an account exists for that email, password reset instructions have been sent.",
      };
    }

    if (response.status === 404 || response.status === 501) {
      return {
        status: "unavailable",
        message:
          body?.message ||
          "Password reset is not enabled on the server yet. Please contact support.",
      };
    }

    return {
      status: "unavailable",
      message: body?.message || UNAVAILABLE_MESSAGE,
    };
  } catch {
    return {
      status: "unavailable",
      message: UNAVAILABLE_MESSAGE,
    };
  }
}
