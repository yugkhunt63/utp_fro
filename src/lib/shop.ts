import type {
  BatchUploadProgress,
  BatchUploadResult,
  ConfirmedUploadReference,
  CreateOrderPayload,
  CreateOrderResult,
  CustomerOrderConfirmation,
  FetchCustomerOrderConfirmationResult,
  FetchCustomerOrderResult,
  FetchPrintQuoteResult,
  FetchPublicShopResult,
  FetchPublicShopsResult,
  FetchShopCapabilitiesResult,
  FetchUploadPreviewResult,
  OrderConfirmationDocumentItem,
  OrderPaymentStatusResult,
  PendingOnlineCheckout,
  PrintQuoteData,
  PrintQuoteRequest,
  PublicShopDirectoryItem,
  PublicShopInfo,
  ReconcileOrderResult,
  RetryPaymentResult,
  StoredActiveOrder,
  UploadDocumentPayload,
  UploadDocumentResult,
  UploadPreviewData,
  ValidateShopCodeResult,
} from "@/types";
import {
  CUSTOMER_API_BASE_URL,
  customerFetch,
  parseJsonSafe,
} from "./api";

const ACTIVE_ORDERS_STORAGE_KEY = "utp_active_orders_v1";
const PICKUP_CODES_STORAGE_KEY = "utp_order_pickup_codes_v1";
const ORDER_CONFIRMATION_SNAPSHOT_PREFIX = "utp_order_confirmation_";
const PENDING_CHECKOUT_KEY_PREFIX = "utp_pending_online_checkout_";

const SHOP_UNAVAILABLE_MESSAGE =
  "Unable to load shop details. Please check the backend connection and try again.";

const UPLOAD_UNAVAILABLE_MESSAGE =
  "File upload is currently unavailable. Please try again.";

const PREVIEW_UNAVAILABLE_MESSAGE =
  "Document preview is currently unavailable. Please try again.";

const CAPABILITIES_UNAVAILABLE_MESSAGE =
  "Printer capabilities are unavailable. Backend shop capabilities API contract is not configured yet.";

const QUOTE_UNAVAILABLE_MESSAGE =
  "Live pricing is unavailable. Backend quote API contract is not configured yet.";

const ORDER_UNAVAILABLE_MESSAGE =
  "Order submission is unavailable. Backend order creation API contract is not configured yet.";

const RECONCILE_UNAVAILABLE_MESSAGE =
  "Unable to verify whether the order was created because the backend order reconciliation API contract is not configured yet.";

const PAYMENT_STATUS_UNAVAILABLE_MESSAGE =
  "Payment status verification is unavailable. Backend order status API contract is not configured yet.";

const RETRY_PAYMENT_UNAVAILABLE_MESSAGE =
  "Retry payment is unavailable. Backend payment retry API contract is not configured yet.";

const TRACKING_UNAVAILABLE_MESSAGE =
  "Order tracking is unavailable. Backend customer order-status API contract is not configured yet.";

const ORDER_CONFIRMATION_UNAVAILABLE_MESSAGE =
  "Order confirmation details are unavailable. Backend customer order-confirmation API contract is not configured yet.";

interface ApiErrorBody {
  code?: string;
  message?: string;
}

function uploadChunkWithXhr(params: {
  url: string;
  chunk: Blob;
  onChunkProgress: (loadedBytes: number) => void;
}): Promise<{ ok: boolean; status: number; message?: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", params.url, true);
    xhr.withCredentials = false;
    xhr.setRequestHeader("Content-Type", "application/octet-stream");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        params.onChunkProgress(event.loaded);
      }
    };

    xhr.onload = () => {
      let message: string | undefined;
      try {
        const parsed = JSON.parse(xhr.responseText) as ApiErrorBody;
        message = parsed?.message;
      } catch {
        message = undefined;
      }
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        message,
      });
    };

    xhr.onerror = () => reject(new Error("Network error during chunk upload."));
    xhr.onabort = () => reject(new Error("Upload aborted."));
    xhr.send(params.chunk);
  });
}

/**
 * Loads public shop details (name and optional address) for /shop/[slug].
 */
export async function fetchPublicShop(
  slug: string
): Promise<FetchPublicShopResult> {
  const trimmedSlug = slug.trim();
  if (!trimmedSlug) {
    return {
      status: "not_found",
      message: "Shop not found.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: SHOP_UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const response = await customerFetch(
      `/api/public/shops/${encodeURIComponent(trimmedSlug)}`,
      { method: "GET" }
    );

    const body = await parseJsonSafe<
      { shop?: PublicShopInfo } & ApiErrorBody
    >(response);

    if (response.status === 404) {
      return {
        status: "not_found",
        message: body?.message || "Shop not found.",
      };
    }

    if (!response.ok || !body?.shop) {
      return {
        status: "unavailable",
        message: body?.message || SHOP_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "success",
      shop: body.shop,
    };
  } catch {
    return {
      status: "unavailable",
      message: SHOP_UNAVAILABLE_MESSAGE,
    };
  }
}

const SHOPS_DIRECTORY_UNAVAILABLE_MESSAGE =
  "Printing shop directory is currently unavailable. Please check the backend connection or scan the shop QR code directly.";

const SHOP_CODE_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/;

/**
 * Validates a shop code entered by a customer against the backend public shop API
 * without simulating validation or hardcoding shop records.
 */
export async function validateShopCode(
  shopCode: string
): Promise<ValidateShopCodeResult> {
  const trimmedCode = shopCode.trim();
  if (!trimmedCode || !SHOP_CODE_PATTERN.test(trimmedCode)) {
    return {
      status: "invalid",
      message: "Please enter a valid shop code (letters, numbers, hyphens, or underscores).",
    };
  }

  const result = await fetchPublicShop(trimmedCode);
  if (result.status === "success" && result.shop.slug.trim()) {
    return {
      status: "valid",
      shop: result.shop,
    };
  }

  if (result.status === "not_found") {
    return {
      status: "invalid",
      message: "No printing shop matches that code. Please check the code and try again.",
    };
  }

  return {
    status: "unavailable",
    message:
      result.status === "unavailable"
        ? result.message
        : SHOP_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Parses and validates a UTP shop QR code payload, returning the dynamic shop slug
 * for /customer/shop/[slug] (and legacy /shop/[slug]) or null when invalid.
 */
export function parseUtpShopSlugFromQr(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  let pathname = "";
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      pathname = parsed.pathname;
    } catch {
      return null;
    }
  } else if (trimmed.startsWith("/")) {
    pathname = trimmed.split(/[?#]/)[0] ?? "";
  } else {
    return null;
  }

  const match = /^\/(?:customer\/)?shop\/([^/]+)\/?$/i.exec(pathname);
  if (!match?.[1]) return null;

  try {
    const slug = decodeURIComponent(match[1]).trim();
    if (!slug || slug.includes("..")) return null;
    return slug;
  } catch {
    return null;
  }
}

/**
 * Upgrades a backend-supplied /shop/[slug] upload URL to /customer/shop/[slug]
 * while preserving origin and query string, and never inventing missing URLs.
 */
export function normalizeCustomerUploadUrl(rawUrl?: string | null): string {
  const trimmed = rawUrl?.trim() ?? "";
  if (!trimmed) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const legacyMatch = /^\/shop\/([^/]+)\/?$/i.exec(parsed.pathname);
      if (legacyMatch?.[1]) {
        parsed.pathname = `/customer/shop/${legacyMatch[1]}`;
        return parsed.toString();
      }
      return trimmed;
    } catch {
      return trimmed;
    }
  }

  const legacyPathMatch = /^\/shop\/([^/?#]+)(\/?(?:[?#].*)?)$/i.exec(trimmed);
  if (legacyPathMatch?.[1]) {
    return `/customer/shop/${legacyPathMatch[1]}${legacyPathMatch[2] ?? ""}`;
  }

  return trimmed;
}

/**
 * Loads publicly listed printing shops from the customer API for /shops.
 */
export async function fetchPublicShops(): Promise<FetchPublicShopsResult> {
  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: SHOPS_DIRECTORY_UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const response = await customerFetch("/api/public/shops", {
      method: "GET",
    });

    const body = await parseJsonSafe<
      | PublicShopDirectoryItem[]
      | ({ shops?: PublicShopDirectoryItem[] } & ApiErrorBody)
    >(response);

    if (!response.ok || !body) {
      const errMessage =
        !Array.isArray(body) && body?.message
          ? body.message
          : SHOPS_DIRECTORY_UNAVAILABLE_MESSAGE;
      return {
        status: "unavailable",
        message: errMessage,
      };
    }

    const rawList = Array.isArray(body)
      ? body
      : Array.isArray(body.shops)
        ? body.shops
        : null;

    if (!rawList) {
      return {
        status: "unavailable",
        message: SHOPS_DIRECTORY_UNAVAILABLE_MESSAGE,
      };
    }

    const shops = rawList.filter(
      (item): item is PublicShopDirectoryItem =>
        Boolean(item && typeof item.slug === "string" && item.slug.trim() && typeof item.name === "string" && item.name.trim())
    );

    return {
      status: "success",
      shops,
    };
  } catch {
    return {
      status: "unavailable",
      message: SHOPS_DIRECTORY_UNAVAILABLE_MESSAGE,
    };
  }
}

/**
 * Uploads one document or image in chunks for a customer at /shop/[slug].
 */
export async function uploadShopDocument(
  payload: UploadDocumentPayload
): Promise<UploadDocumentResult> {
  const trimmedSlug = payload.shopSlug.trim();
  if (!trimmedSlug || !payload.file) {
    return {
      status: "rejected",
      message: "Select a file before uploading.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: UPLOAD_UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const initResponse = await customerFetch(
      `/api/public/shops/${encodeURIComponent(trimmedSlug)}/uploads/init`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: payload.file.name,
          totalSizeBytes: payload.file.size,
          mimeType: payload.file.type || undefined,
        }),
      }
    );

    const initBody = await parseJsonSafe<
      {
        uploadId?: string;
        chunkSizeBytes?: number;
        totalChunks?: number;
      } & ApiErrorBody
    >(initResponse);

    if (!initResponse.ok || !initBody?.uploadId || !initBody.chunkSizeBytes || !initBody.totalChunks) {
      if (initResponse.status >= 400 && initResponse.status < 500) {
        return {
          status: "rejected",
          message: initBody?.message || "Unable to upload this file.",
        };
      }
      return {
        status: "unavailable",
        message: initBody?.message || UPLOAD_UNAVAILABLE_MESSAGE,
      };
    }

    const totalSize = payload.file.size;
    let uploadedBeforeCurrentChunk = 0;

    for (let chunkIndex = 0; chunkIndex < initBody.totalChunks; chunkIndex += 1) {
      const start = chunkIndex * initBody.chunkSizeBytes;
      const end = Math.min(totalSize, start + initBody.chunkSizeBytes);
      const chunkBlob = payload.file.slice(start, end);
      const chunkBaseOffset = uploadedBeforeCurrentChunk;

      const chunkUrl = `${CUSTOMER_API_BASE_URL}/api/public/shops/${encodeURIComponent(
        trimmedSlug
      )}/uploads/${encodeURIComponent(
        initBody.uploadId
      )}/chunks/${chunkIndex}`;

      const chunkResult = await uploadChunkWithXhr({
        url: chunkUrl,
        chunk: chunkBlob,
        onChunkProgress: (chunkLoaded) => {
          const totalLoaded = Math.min(totalSize, chunkBaseOffset + chunkLoaded);
          const percent =
            totalSize > 0
              ? Math.min(100, Math.round((totalLoaded / totalSize) * 100))
              : null;
          payload.onProgress?.({
            phase: "uploading",
            loadedBytes: totalLoaded,
            totalBytes: totalSize > 0 ? totalSize : null,
            percent,
          });
        },
      });

      if (!chunkResult.ok) {
        if (chunkResult.status >= 400 && chunkResult.status < 500) {
          return {
            status: "rejected",
            message: chunkResult.message || "File upload was rejected.",
          };
        }
        return {
          status: "unavailable",
          message: chunkResult.message || UPLOAD_UNAVAILABLE_MESSAGE,
        };
      }

      uploadedBeforeCurrentChunk += chunkBlob.size;
    }

    payload.onProgress?.({
      phase: "waiting_confirmation",
      loadedBytes: totalSize,
      totalBytes: totalSize > 0 ? totalSize : null,
      percent: 100,
    });

    const completeResponse = await customerFetch(
      `/api/public/shops/${encodeURIComponent(
        trimmedSlug
      )}/uploads/${encodeURIComponent(initBody.uploadId)}/complete`,
      {
        method: "POST",
      }
    );

    const completeBody = await parseJsonSafe<
      { upload?: ConfirmedUploadReference } & ApiErrorBody
    >(completeResponse);

    if (!completeResponse.ok || !completeBody?.upload) {
      if (completeResponse.status >= 400 && completeResponse.status < 500) {
        return {
          status: "rejected",
          message: completeBody?.message || "File format or content was rejected.",
        };
      }
      return {
        status: "unavailable",
        message: completeBody?.message || UPLOAD_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      status: "confirmed",
      upload: completeBody.upload,
    };
  } catch {
    return {
      status: "unavailable",
      message: UPLOAD_UNAVAILABLE_MESSAGE,
    };
  }
}

/**
 * Loads the server-prepared printable preview and page count for an uploaded document.
 */
export async function fetchUploadPreview(
  shopSlug: string,
  uploadId: string,
  previewAccessToken?: string
): Promise<FetchUploadPreviewResult> {
  const trimmedSlug = shopSlug.trim();
  const trimmedUploadId = uploadId.trim();

  if (!trimmedSlug || !trimmedUploadId) {
    return {
      status: "unavailable",
      message: "Upload reference is missing.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: PREVIEW_UNAVAILABLE_MESSAGE,
    };
  }

  if (!previewAccessToken?.trim()) {
    return {
      status: "unavailable",
      message: "Preview access token is missing for this upload.",
    };
  }

  try {
    const response = await customerFetch(
      `/api/public/shops/${encodeURIComponent(
        trimmedSlug
      )}/uploads/${encodeURIComponent(
        trimmedUploadId
      )}/preview?token=${encodeURIComponent(previewAccessToken.trim())}`,
      { method: "GET" }
    );

    const body = await parseJsonSafe<
      { preview?: UploadPreviewData } & ApiErrorBody
    >(response);

    if (!response.ok || !body?.preview) {
      return {
        status: "unavailable",
        message: body?.message || PREVIEW_UNAVAILABLE_MESSAGE,
      };
    }

    const preview = body.preview;
    const resolvedPreviewUrl =
      preview.previewUrl && preview.previewUrl.startsWith("/")
        ? `${CUSTOMER_API_BASE_URL}${preview.previewUrl}`
        : preview.previewUrl;

    return {
      status: "success",
      preview: {
        ...preview,
        ...(resolvedPreviewUrl ? { previewUrl: resolvedPreviewUrl } : {}),
      },
    };
  } catch {
    return {
      status: "unavailable",
      message: PREVIEW_UNAVAILABLE_MESSAGE,
    };
  }
}

/**
 * Loads capabilities for the current shop's enabled printers (Part 3).
 */
export async function fetchShopCapabilities(
  shopSlug: string
): Promise<FetchShopCapabilitiesResult> {
  if (!shopSlug.trim()) {
    return {
      status: "unavailable",
      message: "Shop identifier is missing.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: CAPABILITIES_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: CAPABILITIES_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Requests a live price quote from the server for the upload and selected print settings (Part 3).
 */
export async function fetchPrintQuote(
  request: PrintQuoteRequest
): Promise<FetchPrintQuoteResult> {
  if (!request.shopSlug.trim() || !request.uploadId.trim()) {
    return {
      status: "rejected",
      message: "Upload reference is missing.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: QUOTE_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: QUOTE_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Submits a customer print order with the chosen payment method and idempotency key (Part 3 & 4).
 */
export async function createCustomerOrder(
  payload: CreateOrderPayload
): Promise<CreateOrderResult> {
  const hasMissingItemUpload =
    Array.isArray(payload.items) &&
    payload.items.some((item) => !item.uploadId.trim());

  if (
    !payload.shopSlug.trim() ||
    !payload.uploadId.trim() ||
    !payload.idempotencyKey.trim() ||
    !payload.currencyCode.trim() ||
    hasMissingItemUpload
  ) {
    return {
      status: "rejected",
      message: "Order details are incomplete. Please try again.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: ORDER_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: ORDER_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Reconciles an order submission attempt by idempotency key after a timeout (Part 3 & 4).
 */
export async function reconcileOrderAttempt(params: {
  shopSlug: string;
  idempotencyKey: string;
}): Promise<ReconcileOrderResult> {
  if (!params.shopSlug.trim() || !params.idempotencyKey.trim()) {
    return {
      status: "unavailable",
      message: RECONCILE_UNAVAILABLE_MESSAGE,
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: RECONCILE_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: RECONCILE_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Fetches the current payment and order status for an existing order tracking code (Part 4).
 */
export async function fetchOrderPaymentStatus(
  orderCode: string
): Promise<OrderPaymentStatusResult> {
  if (!orderCode.trim()) {
    return {
      status: "unavailable",
      message: "Order tracking reference is missing.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: PAYMENT_STATUS_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: PAYMENT_STATUS_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Initiates a payment retry on an existing order without creating a second order (Part 4).
 */
export async function retryOrderPayment(
  orderCode: string
): Promise<RetryPaymentResult> {
  if (!orderCode.trim()) {
    return {
      status: "rejected",
      message: "Order tracking reference is missing.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: RETRY_PAYMENT_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: RETRY_PAYMENT_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Loads public order status and details for /order/[code] without authentication (Part 3 & 4).
 */
export async function fetchCustomerOrderStatus(
  orderCode: string
): Promise<FetchCustomerOrderResult> {
  if (!orderCode.trim()) {
    return {
      status: "not_found",
      message: "Order not found.",
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: TRACKING_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: TRACKING_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Reads the browser's saved active order tracking reference for the exact shop slug, if any.
 */
export function getActiveOrderForShop(
  shopSlug: string
): StoredActiveOrder | null {
  if (typeof window === "undefined" || !shopSlug.trim()) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(ACTIVE_ORDERS_STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;

    const match = parsed.find((item): item is StoredActiveOrder => {
      if (!item || typeof item !== "object") return false;
      const candidate = item as Record<string, unknown>;
      return (
        typeof candidate.shopSlug === "string" &&
        candidate.shopSlug === shopSlug &&
        typeof candidate.orderCode === "string" &&
        candidate.orderCode.trim().length > 0
      );
    });

    return match
      ? { shopSlug: match.shopSlug, orderCode: match.orderCode.trim() }
      : null;
  } catch {
    return null;
  }
}

/**
 * Saves an active order tracking reference for the specified shop in localStorage.
 */
export function saveActiveOrderForShop(order: StoredActiveOrder): void {
  if (
    typeof window === "undefined" ||
    !order.shopSlug.trim() ||
    !order.orderCode.trim()
  ) {
    return;
  }

  try {
    const raw = window.localStorage.getItem(ACTIVE_ORDERS_STORAGE_KEY);
    const existing: StoredActiveOrder[] = [];

    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item &&
            typeof item === "object" &&
            typeof (item as Record<string, unknown>).shopSlug === "string" &&
            typeof (item as Record<string, unknown>).orderCode === "string"
          ) {
            const typed = item as StoredActiveOrder;
            if (typed.shopSlug !== order.shopSlug) {
              existing.push(typed);
            }
          }
        }
      }
    }

    existing.push({
      shopSlug: order.shopSlug,
      orderCode: order.orderCode.trim(),
    });
    window.localStorage.setItem(
      ACTIVE_ORDERS_STORAGE_KEY,
      JSON.stringify(existing)
    );
  } catch {
    // Ignore storage errors when browser storage is restricted.
  }
}

/**
 * Preserves a one-time pickup code returned at order creation for /order/[code].
 */
export function saveOrderPickupCode(
  orderCode: string,
  pickupCode?: string | null
): void {
  if (
    typeof window === "undefined" ||
    !orderCode.trim() ||
    !pickupCode ||
    !pickupCode.trim()
  ) {
    return;
  }

  const normalizedOrderCode = orderCode.trim();
  const normalizedPickupCode = pickupCode.trim();

  try {
    const raw = window.localStorage.getItem(PICKUP_CODES_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    const map: Record<string, string> =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, string>)
        : {};
    map[normalizedOrderCode] = normalizedPickupCode;
    window.localStorage.setItem(PICKUP_CODES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Reads a preserved one-time pickup code for the exact orderCode in this browser, if any.
 */
export function getSavedOrderPickupCode(orderCode: string): string | null {
  if (typeof window === "undefined" || !orderCode.trim()) {
    return null;
  }

  const normalizedOrderCode = orderCode.trim();

  try {
    const raw = window.localStorage.getItem(PICKUP_CODES_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        Object.prototype.hasOwnProperty.call(parsed, normalizedOrderCode)
      ) {
        const code = (parsed as Record<string, unknown>)[normalizedOrderCode];
        if (typeof code === "string" && code.trim()) {
          return code.trim();
        }
      }
    }
  } catch {
    // Ignore storage errors.
  }

  return null;
}

export function savePendingOnlineCheckout(
  pending: PendingOnlineCheckout
): void {
  if (typeof window === "undefined" || !pending.shopSlug.trim()) return;
  try {
    window.sessionStorage.setItem(
      `${PENDING_CHECKOUT_KEY_PREFIX}${pending.shopSlug}`,
      JSON.stringify(pending)
    );
  } catch {
    // Ignore storage errors.
  }
}

export function getPendingOnlineCheckout(
  shopSlug: string
): PendingOnlineCheckout | null {
  if (typeof window === "undefined" || !shopSlug.trim()) return null;
  try {
    const raw = window.sessionStorage.getItem(
      `${PENDING_CHECKOUT_KEY_PREFIX}${shopSlug}`
    );
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.shopSlug === "string" &&
      candidate.shopSlug === shopSlug &&
      typeof candidate.orderCode === "string" &&
      candidate.orderCode.trim()
    ) {
      return {
        shopSlug: candidate.shopSlug,
        orderCode: candidate.orderCode.trim(),
        paymentStatusLabel:
          typeof candidate.paymentStatusLabel === "string"
            ? candidate.paymentStatusLabel
            : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearPendingOnlineCheckout(shopSlug: string): void {
  if (typeof window === "undefined" || !shopSlug.trim()) return;
  try {
    window.sessionStorage.removeItem(
      `${PENDING_CHECKOUT_KEY_PREFIX}${shopSlug}`
    );
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Uploads one or more validated local documents through the existing chunked upload API
 * without simulating server confirmation when the backend is unavailable.
 */
export async function uploadMultipleShopDocuments(params: {
  shopSlug: string;
  documents: Array<{ id: string; file: File; uploadedReference?: ConfirmedUploadReference }>;
  customerName?: string;
  onProgress?: (progress: BatchUploadProgress) => void;
  uploadSingle?: (payload: UploadDocumentPayload) => Promise<UploadDocumentResult>;
}): Promise<BatchUploadResult> {
  const uploadSingleFn = params.uploadSingle ?? uploadShopDocument;
  const confirmedUploads: ConfirmedUploadReference[] = [];
  const totalFiles = params.documents.length;

  for (let index = 0; index < totalFiles; index += 1) {
    const doc = params.documents[index];
    if (!doc) continue;

    if (doc.uploadedReference) {
      confirmedUploads.push(doc.uploadedReference);
      continue;
    }

    const result = await uploadSingleFn({
      shopSlug: params.shopSlug,
      file: doc.file,
      customerName: params.customerName,
      onProgress: (activeProgress) => {
        params.onProgress?.({
          activeIndex: index,
          totalFiles,
          activeFileName: doc.file.name,
          activeProgress,
        });
      },
    });

    if (result.status === "confirmed") {
      confirmedUploads.push(result.upload);
      continue;
    }

    if (result.status === "rejected") {
      return {
        status: "rejected",
        message: result.message,
        failedDocumentId: doc.id,
        confirmedUploads,
      };
    }

    return {
      status: "unavailable",
      message: result.message,
      failedDocumentId: doc.id,
      confirmedUploads,
    };
  }

  return {
    status: "confirmed",
    uploads: confirmedUploads,
  };
}

/**
 * Fetches server-calculated print quotes for one or more uploaded documents
 * and aggregates total price without ever computing fake client prices.
 */
export async function fetchMultiDocumentPrintQuotes(params: {
  requests: Array<{ documentId: string; request: PrintQuoteRequest }>;
  requestSingleQuote?: (request: PrintQuoteRequest) => Promise<FetchPrintQuoteResult>;
}): Promise<
  | {
      status: "success";
      quotesByDocumentId: Record<string, PrintQuoteData>;
      combinedQuote: PrintQuoteData;
    }
  | { status: "rejected"; message: string }
  | { status: "unavailable"; message: string }
> {
  const quoteFn = params.requestSingleQuote ?? fetchPrintQuote;
  const quotesByDocumentId: Record<string, PrintQuoteData> = {};
  let totalAmount = 0;
  let totalPagesToPrint = 0;
  let hasPageCounts = false;
  let currencyCode = "";
  let currencySymbol: string | undefined;
  let primaryQuoteReference: string | undefined;

  for (const item of params.requests) {
    const result = await quoteFn(item.request);
    if (result.status !== "success") {
      return result;
    }

    quotesByDocumentId[item.documentId] = result.quote;
    totalAmount += result.quote.totalAmount;
    if (!currencyCode) {
      currencyCode = result.quote.currencyCode;
      currencySymbol = result.quote.currencySymbol;
      primaryQuoteReference = result.quote.quoteReference;
    }
    if (typeof result.quote.pageCountToPrint === "number") {
      totalPagesToPrint += result.quote.pageCountToPrint;
      hasPageCounts = true;
    }
  }

  const singleQuote =
    params.requests.length === 1 && params.requests[0]
      ? quotesByDocumentId[params.requests[0].documentId]
      : undefined;

  const formattedTotal =
    singleQuote?.formattedTotal ??
    (currencySymbol
      ? `${currencySymbol}${totalAmount.toFixed(2)}`
      : currencyCode
        ? `${currencyCode} ${totalAmount.toFixed(2)}`
        : totalAmount.toFixed(2));

  return {
    status: "success",
    quotesByDocumentId,
    combinedQuote: {
      quoteReference: primaryQuoteReference,
      totalAmount,
      currencyCode,
      currencySymbol,
      formattedTotal,
      pageCountToPrint: hasPageCounts ? totalPagesToPrint : undefined,
    },
  };
}

export interface OrderConfirmationSnapshot {
  orderCode: string;
  shopSlug?: string;
  shopName?: string;
  shopAddress?: string | null;
  customerName?: string | null;
  documents?: OrderConfirmationDocumentItem[];
  formattedTotal?: string;
  totalAmount?: number;
  currencyCode?: string;
  paymentMethod?: "online" | "cash";
  transactionReference?: string | null;
}

/**
 * Validates that a tracking code route parameter or input is non-empty and well-formed.
 */
export function validateOrderTrackingCode(
  orderCode: string
): { valid: true; normalized: string } | { valid: false; message: string } {
  const normalized = orderCode.trim();
  if (!normalized) {
    return {
      valid: false,
      message: "Order reference is missing.",
    };
  }
  if (normalized.length < 3 || /[\s\u0000-\u001f<>]/.test(normalized)) {
    return {
      valid: false,
      message: "Invalid order reference format.",
    };
  }
  return { valid: true, normalized };
}

/**
 * Preserves submitted document and shop summary metadata across navigation to /order/success/[code]
 * without generating tokens or faking backend responses.
 */
export function saveOrderConfirmationSnapshot(
  snapshot: OrderConfirmationSnapshot
): void {
  const normalizedCode = snapshot.orderCode.trim();
  if (typeof window === "undefined" || !normalizedCode) {
    return;
  }

  try {
    window.sessionStorage.setItem(
      `${ORDER_CONFIRMATION_SNAPSHOT_PREFIX}${normalizedCode}`,
      JSON.stringify({
        ...snapshot,
        orderCode: normalizedCode,
      })
    );
  } catch {
    // Ignore storage errors when browser storage is restricted.
  }
}

/**
 * Reads preserved non-sensitive order summary metadata for the exact orderCode in this session.
 */
export function getOrderConfirmationSnapshot(
  orderCode: string
): OrderConfirmationSnapshot | null {
  const normalizedCode = orderCode.trim();
  if (typeof window === "undefined" || !normalizedCode) {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(
      `${ORDER_CONFIRMATION_SNAPSHOT_PREFIX}${normalizedCode}`
    );
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as OrderConfirmationSnapshot;
    if (candidate.orderCode !== normalizedCode) return null;
    return candidate;
  } catch {
    return null;
  }
}

/**
 * Fetches verified order confirmation and token details for /order/success/[code]
 * via GET without creating duplicate orders on refresh.
 */
export async function fetchCustomerOrderConfirmation(
  orderCode: string
): Promise<FetchCustomerOrderConfirmationResult> {
  const validation = validateOrderTrackingCode(orderCode);
  if (!validation.valid) {
    return {
      status: "invalid",
      message: validation.message,
    };
  }

  if (!CUSTOMER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: ORDER_CONFIRMATION_UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const response = await customerFetch(
      `/api/public/orders/${encodeURIComponent(validation.normalized)}/confirmation`,
      { method: "GET" }
    );

    const body = await parseJsonSafe<
      { confirmation?: Partial<CustomerOrderConfirmation>; order?: Partial<CustomerOrderConfirmation> } & ApiErrorBody
    >(response);

    if (response.status === 404) {
      return {
        status: "not_found",
        message: body?.message || "Order not found.",
      };
    }

    if (response.status === 400 || response.status === 422) {
      return {
        status: "invalid",
        message: body?.message || "Invalid order reference.",
      };
    }

    const payload = body?.confirmation ?? body?.order;
    if (
      !response.ok ||
      !payload ||
      !payload.orderCode?.trim() ||
      !payload.token?.trim() ||
      !payload.shopName?.trim()
    ) {
      return {
        status: "unavailable",
        message: body?.message || ORDER_CONFIRMATION_UNAVAILABLE_MESSAGE,
      };
    }

    const snapshot = getOrderConfirmationSnapshot(validation.normalized);
    const paymentMethod =
      payload.paymentMethod ?? snapshot?.paymentMethod ?? "cash";

    const confirmation: CustomerOrderConfirmation = {
      orderCode: payload.orderCode.trim(),
      token: payload.token.trim(),
      pickupCode:
        payload.pickupCode ?? getSavedOrderPickupCode(payload.orderCode.trim()),
      shopSlug: payload.shopSlug ?? snapshot?.shopSlug,
      shopName: payload.shopName.trim(),
      shopAddress: payload.shopAddress ?? snapshot?.shopAddress ?? null,
      customerName: payload.customerName ?? snapshot?.customerName ?? null,
      documents:
        Array.isArray(payload.documents) && payload.documents.length > 0
          ? payload.documents
          : snapshot?.documents ?? [],
      formattedTotal:
        payload.formattedTotal ?? snapshot?.formattedTotal ?? "Unavailable",
      totalAmount: payload.totalAmount ?? snapshot?.totalAmount,
      currencyCode: payload.currencyCode ?? snapshot?.currencyCode,
      paymentMethod,
      paymentMethodLabel:
        payload.paymentMethodLabel ||
        (paymentMethod === "online" ? "Online Payment" : "Pay at Shop"),
      paymentStatus: payload.paymentStatus ?? "pending",
      paymentStatusLabel:
        payload.paymentStatusLabel ||
        (paymentMethod === "online" ? "Payment verification pending" : "Pay at Shop — Pending"),
      transactionReference:
        payload.transactionReference ?? snapshot?.transactionReference ?? null,
      orderStatus: payload.orderStatus ?? "queued",
      orderStatusLabel: payload.orderStatusLabel || "Queued",
      statusMessage: payload.statusMessage ?? null,
      createdAt: payload.createdAt,
    };

    return {
      status: "success",
      confirmation,
    };
  } catch {
    return {
      status: "unavailable",
      message: ORDER_CONFIRMATION_UNAVAILABLE_MESSAGE,
    };
  }
}

/**
 * Formats a plain-text receipt for local download via the Save Token button.
 */
export function buildOrderReceiptText(
  confirmation: CustomerOrderConfirmation,
  pickupCode: string | null
): string {
  const lines: string[] = [
    "UTP — Upload & Take Print",
    "Order Confirmation & Token Receipt",
    "========================================",
    `Token Number: ${confirmation.token}`,
    `Order Tracking Code: ${confirmation.orderCode}`,
  ];

  if (pickupCode) {
    lines.push(`Pickup Code: ${pickupCode}`);
  }

  lines.push(
    "",
    "Shop Details",
    "----------------------------------------",
    `Shop: ${confirmation.shopName}`
  );

  if (confirmation.shopAddress) {
    lines.push(`Address: ${confirmation.shopAddress}`);
  }
  if (confirmation.customerName) {
    lines.push(`Customer: ${confirmation.customerName}`);
  }

  lines.push(
    "",
    "Payment & Status",
    "----------------------------------------",
    `Order Status: ${confirmation.orderStatusLabel}`,
    `Payment Method: ${confirmation.paymentMethodLabel}`,
    `Payment Status: ${confirmation.paymentStatusLabel}`,
    `Total Amount: ${confirmation.formattedTotal}`
  );

  if (confirmation.transactionReference) {
    lines.push(`Transaction Reference: ${confirmation.transactionReference}`);
  }

  if (confirmation.documents.length > 0) {
    lines.push("", "Documents & Print Settings", "----------------------------------------");
    confirmation.documents.forEach((doc, index) => {
      const colorLabel = doc.colorMode === "color" ? "Colour" : "Black & White";
      const sidesLabel =
        doc.sides === "double" ? "Double-sided" : "Single-sided";
      const orientationLabel =
        doc.orientation === "landscape" ? "Landscape" : "Portrait";
      const pagesText = doc.selectedPagesSummary || "All pages";
      lines.push(
        `${index + 1}. ${doc.fileName} — ${doc.paperSize}, ${colorLabel}, ${sidesLabel}, ${orientationLabel}, Pages: ${pagesText}, Copies: ${doc.copies}${doc.formattedItemTotal ? ` (${doc.formattedItemTotal})` : ""}`
      );
      if (doc.specialInstructions) {
        lines.push(`   Note: ${doc.specialInstructions}`);
      }
    });
  }

  lines.push(
    "",
    "Collection Instructions",
    "----------------------------------------",
    `1. Visit ${confirmation.shopName} when your order reaches Printed status.`,
    `2. Show Token Number ${confirmation.token} at the counter.`,
    confirmation.paymentMethod === "cash"
      ? "3. Pay using Cash or UPI when collecting your prints."
      : "3. Online payment has been verified with the shop.",
    "4. Keep your Order Tracking Code to check live order status anytime."
  );

  return lines.join("\n");
}
