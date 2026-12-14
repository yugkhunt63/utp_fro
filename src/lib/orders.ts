import type {
  CollectOrderPayload,
  FetchOrdersResult,
  OrderActionResult,
} from "@/types";
import { SHOPKEEPER_API_BASE_URL } from "./api";

const ORDERS_UNAVAILABLE_MESSAGE =
  "Orders service is unavailable. Configure NEXT_PUBLIC_API_URL and the backend orders API contract to load live shop orders.";

const ACTION_UNAVAILABLE_MESSAGE =
  "Action unavailable. Backend orders API contract is not configured yet.";

/**
 * Loads the signed-in shop's orders, summary counts, and printers.
 *
 * Reads the API base URL from NEXT_PUBLIC_API_URL via API_BASE_URL.
 * Because the backend orders API contract is not yet defined in this repository,
 * this function does not invent endpoints or fabricate order/printer data.
 */
export async function fetchOrdersDashboard(): Promise<FetchOrdersResult> {
  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: ORDERS_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: ORDERS_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Sends a print request for an eligible queued order on the selected printer.
 */
export async function startOrderPrint(
  orderId: string,
  printerId: string
): Promise<OrderActionResult> {
  if (!orderId || !printerId) {
    return {
      status: "rejected",
      message: "Select an enabled compatible printer before starting.",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: ACTION_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: ACTION_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Retries printing for a failed print job on the selected compatible printer.
 */
export async function retryOrderPrint(
  orderId: string,
  printerId: string
): Promise<OrderActionResult> {
  if (!orderId || !printerId) {
    return {
      status: "rejected",
      message: "Select an enabled compatible printer to retry printing.",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: ACTION_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: ACTION_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Requests cancellation of an order that has not yet started printing.
 */
export async function cancelShopOrder(
  orderId: string
): Promise<OrderActionResult> {
  if (!orderId) {
    return {
      status: "rejected",
      message: "Order identifier is missing.",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: ACTION_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: ACTION_UNAVAILABLE_MESSAGE,
  };
}

/**
 * Verifies the customer's pickup code (and cash receipt when due) to mark an order collected.
 */
export async function collectShopOrder(
  orderId: string,
  payload: CollectOrderPayload
): Promise<OrderActionResult> {
  if (!orderId || !payload.pickupCode.trim()) {
    return {
      status: "invalid_code",
      message: "Please enter the customer's pickup code.",
    };
  }

  if (!SHOPKEEPER_API_BASE_URL) {
    return {
      status: "unavailable",
      message: ACTION_UNAVAILABLE_MESSAGE,
    };
  }

  return {
    status: "unavailable",
    message: ACTION_UNAVAILABLE_MESSAGE,
  };
}
