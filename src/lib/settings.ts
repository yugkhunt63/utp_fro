import type {
  FetchPrintersResult,
  FetchPricingResult,
  FetchQrResult,
  PricingConfigData,
  PricingRule,
  SavePricePayload,
  SavePriceResult,
  ShopPrinterSettings,
  ShopQrData,
  UpdatePrinterEnabledResult,
} from "@/types";
import {
  SHOPKEEPER_API_BASE_URL,
  parseJsonSafe,
  shopkeeperFetch,
} from "./api";

const PRICING_UNAVAILABLE_MESSAGE =
  "Unable to load pricing settings. Please check the backend connection and try again.";

const PRINTERS_UNAVAILABLE_MESSAGE =
  "Unable to load printer settings. Please check the backend connection and try again.";

const QR_UNAVAILABLE_MESSAGE =
  "Unable to load shop QR code. Please check the backend connection and try again.";

const SAVE_UNAVAILABLE_MESSAGE =
  "Unable to save changes. Please check the backend connection and try again.";

interface ApiErrorBody {
  message?: string;
}

/**
 * Loads the signed-in shop's pricing rules, currency settings, and supported print options.
 */
export async function fetchPricingConfig(): Promise<FetchPricingResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: PRICING_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/admin/pricing", {
      method: "GET",
    });

    if (response.status === 401) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<PricingConfigData & ApiErrorBody>(
      response
    );
    if (!response.ok || !body || !body.currency) {
      return {
        status: "unavailable",
        message: body?.message || PRICING_UNAVAILABLE_MESSAGE,
      };
    }

    return { status: "success", data: body };
  } catch {
    return { status: "unavailable", message: PRICING_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Saves the per-page price for a specific paper size, colour mode, and sides combination.
 */
export async function savePagePrice(
  payload: SavePricePayload
): Promise<SavePriceResult> {
  if (!payload.paperSize || Number.isNaN(payload.pricePerPage)) {
    return {
      status: "rejected",
      message: "Enter a valid price per page for the selected print options.",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: SAVE_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/admin/pricing", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.status === 401) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<
      { rule?: PricingRule; message?: string } & ApiErrorBody
    >(response);

    if (response.ok && body?.rule) {
      return {
        status: "success",
        rule: body.rule,
        message: body.message,
      };
    }

    if (response.status >= 400 && response.status < 500) {
      return {
        status: "rejected",
        message: body?.message || "Unable to save price rule.",
      };
    }

    return {
      status: "unavailable",
      message: body?.message || SAVE_UNAVAILABLE_MESSAGE,
    };
  } catch {
    return { status: "unavailable", message: SAVE_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Loads the signed-in shop's configured printers and their connection/availability states.
 */
export async function fetchShopPrinters(): Promise<FetchPrintersResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: PRINTERS_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/admin/printers", {
      method: "GET",
    });

    if (response.status === 401) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<
      { shopName?: string; printers?: ShopPrinterSettings[] } & ApiErrorBody
    >(response);

    if (!response.ok || !body || !Array.isArray(body.printers)) {
      return {
        status: "unavailable",
        message: body?.message || PRINTERS_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "success",
      shopName: body.shopName,
      printers: body.printers,
    };
  } catch {
    return { status: "unavailable", message: PRINTERS_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Updates whether a specific printer is enabled for incoming print jobs.
 */
export async function updatePrinterEnabled(
  printerId: string,
  enabled: boolean
): Promise<UpdatePrinterEnabledResult> {
  if (!printerId) {
    return {
      status: "rejected",
      message: "Printer identifier is missing.",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: SAVE_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch(
      `/api/admin/printers/${encodeURIComponent(printerId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      }
    );

    if (response.status === 401) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<
      { printer?: ShopPrinterSettings } & ApiErrorBody
    >(response);

    if (response.ok && body?.printer) {
      return {
        status: "success",
        printer: body.printer,
      };
    }

    if (response.status >= 400 && response.status < 500) {
      return {
        status: "rejected",
        message: body?.message || "Unable to update printer setting.",
      };
    }

    return {
      status: "unavailable",
      message: body?.message || SAVE_UNAVAILABLE_MESSAGE,
    };
  } catch {
    return { status: "unavailable", message: SAVE_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Loads the signed-in shop's canonical customer upload URL (/shop/[slug]) and/or QR asset.
 */
export async function fetchShopQrDetails(): Promise<FetchQrResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return { status: "unavailable", message: QR_UNAVAILABLE_MESSAGE };
  }

  try {
    const response = await shopkeeperFetch("/api/admin/qr", {
      method: "GET",
    });

    if (response.status === 401) {
      return { status: "unauthorized" };
    }

    const body = await parseJsonSafe<ShopQrData & ApiErrorBody>(response);
    if (!response.ok || !body) {
      return {
        status: "unavailable",
        message: body?.message || QR_UNAVAILABLE_MESSAGE,
      };
    }

    return { status: "success", data: body };
  } catch {
    return { status: "unavailable", message: QR_UNAVAILABLE_MESSAGE };
  }
}
