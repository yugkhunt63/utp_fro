import type {
  DashboardOverviewData,
  FetchDashboardOverviewResult,
  FetchOrderPreviewResult,
  FetchOrdersResult,
  FetchShopProfileResult,
  LogoutResult,
  OrdersDashboardData,
  ShopOrder,
  ShopProfileData,
  UploadPreviewKind,
  UploadPreviewStatus,
} from "@/types";
import {
  SHOPKEEPER_API_BASE_URL,
  parseJsonSafe,
  shopkeeperFetch,
} from "./api";

const PROFILE_UNAVAILABLE_MESSAGE =
  "Unable to load shop profile. Please check the backend connection and try again.";

const QUEUE_UNAVAILABLE_MESSAGE =
  "Live orders endpoint is not available yet. Once your backend implements the orders API, live orders will appear here automatically.";

const HISTORY_UNAVAILABLE_MESSAGE =
  "Order history endpoint is not available yet. Completed and cancelled orders will appear here once connected to the backend.";

const PREVIEW_UNAVAILABLE_MESSAGE =
  "Document preview is currently unavailable for this order.";

const LOGOUT_UNAVAILABLE_MESSAGE =
  "Unable to complete server logout right now. Please try again.";

interface ApiErrorBody {
  message?: string;
}

/**
 * Returns true ONLY during local development so developers can inspect the
 * dashboard layout without bypassing production authentication.
 */
export function isDevUiPreviewAllowed(): boolean {
  return process.env.NODE_ENV === "development";
}

/**
 * Fetches the authenticated shopkeeper's shop profile from GET /api/auth/me.
 */
export async function fetchShopProfile(): Promise<FetchShopProfileResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: PROFILE_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/auth/me", { method: "GET" });

    if (response.status === 401 || response.status === 403) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<
      {
        shop?: Partial<ShopProfileData> & {
          name?: string;
          address?: string;
          slug?: string;
        };
        shopName?: string;
        shopAddress?: string;
        email?: string;
        shopSlug?: string;
        customerUploadUrl?: string;
        currencyCode?: string;
      } & ApiErrorBody
    >(response);

    if (!response.ok || !body) {
      return {
        status: "unavailable",
        message: body?.message || PROFILE_UNAVAILABLE_MESSAGE,
      };
    }

    const source = body.shop ?? body;
    const shopName =
      ("shopName" in source ? source.shopName : undefined) ??
      ("name" in source ? source.name : undefined) ??
      body.shopName ??
      "";

    if (!shopName.trim()) {
      return {
        status: "unavailable",
        message: PROFILE_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "success",
      profile: {
        shopName: shopName.trim(),
        shopAddress:
          ("shopAddress" in source ? source.shopAddress : undefined) ??
          ("address" in source ? source.address : undefined) ??
          body.shopAddress ??
          null,
        email: body.email ?? source.email ?? null,
        shopSlug:
          ("shopSlug" in source ? source.shopSlug : undefined) ??
          ("slug" in source ? source.slug : undefined) ??
          body.shopSlug ??
          null,
        customerUploadUrl: body.customerUploadUrl ?? source.customerUploadUrl ?? null,
        currencyCode: body.currencyCode ?? source.currencyCode ?? null,
      },
    };
  } catch {
    return { status: "unavailable", message: PROFILE_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Loads the live orders dashboard queue for the signed-in shop.
 */
export async function fetchDashboardOrders(): Promise<FetchOrdersResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: QUEUE_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/admin/orders", {
      method: "GET",
    });

    if (response.status === 401 || response.status === 403) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<Partial<OrdersDashboardData> & ApiErrorBody>(
      response
    );

    if (!response.ok || !body || !Array.isArray(body.orders)) {
      return {
        status: "unavailable",
        message: body?.message || QUEUE_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "success",
      data: {
        shopName: body.shopName,
        orders: body.orders,
        printers: Array.isArray(body.printers) ? body.printers : [],
        summary: body.summary,
      },
    };
  } catch {
    return { status: "unavailable", message: QUEUE_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Loads historical completed/cancelled orders for the signed-in shop.
 */
export async function fetchOrderHistory(): Promise<FetchOrdersResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: HISTORY_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/admin/orders?scope=history", {
      method: "GET",
    });

    if (response.status === 401 || response.status === 403) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<Partial<OrdersDashboardData> & ApiErrorBody>(
      response
    );

    if (!response.ok || !body || !Array.isArray(body.orders)) {
      return {
        status: "unavailable",
        message: body?.message || HISTORY_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "success",
      data: {
        shopName: body.shopName,
        orders: body.orders,
        printers: Array.isArray(body.printers) ? body.printers : [],
        summary: body.summary,
      },
    };
  } catch {
    return { status: "unavailable", message: HISTORY_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Loads printable document preview metadata/URL for an order in the shopkeeper dashboard.
 */
export async function fetchOrderDocumentPreview(
  order: ShopOrder
): Promise<FetchOrderPreviewResult> {
  if (order.previewUrl) {
    return {
      status: "success",
      previewUrl: order.previewUrl,
      previewKind: order.previewKind ?? null,
      previewStatus: order.previewStatus ?? "ready",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: PREVIEW_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch(
      `/api/admin/orders/${encodeURIComponent(order.id)}/preview`,
      { method: "GET" }
    );

    if (response.status === 401 || response.status === 403) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<
      {
        previewUrl?: string | null;
        previewKind?: UploadPreviewKind | null;
        previewStatus?: UploadPreviewStatus;
      } & ApiErrorBody
    >(response);

    if (!response.ok || !body) {
      return {
        status: "unavailable",
        message: body?.message || PREVIEW_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "success",
      previewUrl: body.previewUrl ?? null,
      previewKind: body.previewKind ?? null,
      previewStatus: body.previewStatus ?? "ready",
    };
  } catch {
    return { status: "unavailable", message: PREVIEW_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Fetches dashboard overview KPIs, analytics series, notifications, and availability
 * from GET /api/orders/overview when connected to the backend.
 */
export async function fetchDashboardOverview(): Promise<FetchDashboardOverviewResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: QUEUE_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/orders/overview", {
      method: "GET",
    });

    if (response.status === 401 || response.status === 403) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<
      { overview?: DashboardOverviewData } & Partial<DashboardOverviewData> &
        ApiErrorBody
    >(response);

    const payload = body?.overview ?? body;
    if (!response.ok || !payload?.metrics) {
      return {
        status: "unavailable",
        message: body?.message || QUEUE_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "success",
      data: {
        metrics: payload.metrics,
        weeklyOrders: Array.isArray(payload.weeklyOrders)
          ? payload.weeklyOrders
          : [],
        revenueSeries: Array.isArray(payload.revenueSeries)
          ? payload.revenueSeries
          : [],
        notifications: Array.isArray(payload.notifications)
          ? payload.notifications
          : [],
        availability: payload.availability ?? {
          isAvailable: true,
          label: "Accepting orders",
        },
        currencyCode: payload.currencyCode,
        currencySymbol: payload.currencySymbol,
      },
    };
  } catch {
    return { status: "unavailable", message: QUEUE_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Signs out the current shopkeeper session via POST /api/auth/logout.
 */
export async function logoutShopkeeper(): Promise<LogoutResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: LOGOUT_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/auth/logout", {
      method: "POST",
    });

    if (response.ok || response.status === 204 || response.status === 401) {
      return { status: "success" };
    }

    const body = await parseJsonSafe<ApiErrorBody>(response);
    return {
      status: "unavailable",
      message: body?.message || LOGOUT_UNAVAILABLE_MESSAGE,
    };
  } catch {
    return { status: "unavailable", message: LOGOUT_UNAVAILABLE_MESSAGE };
  }
}
