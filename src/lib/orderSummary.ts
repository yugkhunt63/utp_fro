import type {
  ConfirmedPrintCheckoutState,
  ConfirmedPrintSettings,
  CreateOrderPayload,
  OrderDocumentSummaryItem,
  OrderSubmissionItemPayload,
  PaymentMethod,
  PrintQuoteData,
} from "@/types";

export interface OrderSummaryTotals {
  totalDocuments: number;
  totalSelectedPages: number | null;
  totalCopies: number;
  totalPrintableSides: number | null;
}

/**
 * Counts the number of unique pages selected for printing on one document.
 */
export function countSelectedPagesInRange(
  settings: ConfirmedPrintSettings,
  pageCount: number | null
): number | null {
  if (settings.pageSelectionMode === "all") {
    return pageCount !== null && pageCount > 0 ? pageCount : null;
  }

  const raw = settings.customPageRange?.trim();
  if (!raw) return null;

  const selectedPages = new Set<number>();
  const segments = raw.split(",");

  for (const segmentRaw of segments) {
    const segment = segmentRaw.trim();
    if (!segment) return null;

    if (segment.includes("-")) {
      const match = /^(\d+)\s*-\s*(\d+)$/.exec(segment);
      if (!match) return null;
      const start = Number(match[1]);
      const end = Number(match[2]);
      if (start < 1 || end < start) return null;
      if (pageCount !== null && end > pageCount) return null;
      for (let p = start; p <= end; p += 1) {
        selectedPages.add(p);
      }
    } else {
      if (!/^\d+$/.test(segment)) return null;
      const page = Number(segment);
      if (page < 1) return null;
      if (pageCount !== null && page > pageCount) return null;
      selectedPages.add(page);
    }
  }

  return selectedPages.size > 0 ? selectedPages.size : null;
}

/**
 * Computes total documents, selected pages, copies, and printable sides across all items.
 */
export function computeOrderSummaryTotals(
  items: OrderDocumentSummaryItem[]
): OrderSummaryTotals {
  let totalCopies = 0;
  let totalSelectedPages = 0;
  let totalPrintableSides = 0;
  let hasKnownPages = items.length > 0;

  for (const item of items) {
    totalCopies += item.settings.copies;
    const docPages = countSelectedPagesInRange(item.settings, item.pageCount);
    if (docPages === null) {
      hasKnownPages = false;
    } else {
      totalSelectedPages += docPages;
      totalPrintableSides += docPages * item.settings.copies;
    }
  }

  return {
    totalDocuments: items.length,
    totalSelectedPages: hasKnownPages ? totalSelectedPages : null,
    totalCopies,
    totalPrintableSides: hasKnownPages ? totalPrintableSides : null,
  };
}

/**
 * Validates that shop info, server quote, documents, and payment method are all ready
 * before allowing Confirm Print Order.
 */
export function isOrderReadyForConfirmation(params: {
  shopName?: string;
  handoff: ConfirmedPrintCheckoutState | null;
  paymentMethod: PaymentMethod | null;
}): boolean {
  const { shopName, handoff, paymentMethod } = params;
  if (!shopName?.trim() || !handoff || !handoff.shopSlug.trim()) {
    return false;
  }
  if (!paymentMethod) {
    return false;
  }
  const quote = handoff.quote;
  if (
    !quote ||
    !quote.currencyCode.trim() ||
    !Number.isFinite(quote.totalAmount) ||
    quote.totalAmount < 0
  ) {
    return false;
  }
  if (!handoff.upload.uploadId.trim()) {
    return false;
  }
  return true;
}

/**
 * Builds the typed order submission request from preserved documents and print configurations.
 */
export function buildOrderSubmissionPayload(params: {
  handoff: ConfirmedPrintCheckoutState;
  quote: PrintQuoteData;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}): CreateOrderPayload {
  const { handoff, quote, paymentMethod, idempotencyKey } = params;

  const items: OrderSubmissionItemPayload[] =
    handoff.documentItems && handoff.documentItems.length > 0
      ? handoff.documentItems.map((doc) => ({
          uploadId: doc.uploadId,
          fileName: doc.fileName,
          settings: doc.settings,
          quoteReference: doc.quote?.quoteReference,
          expectedTotalAmount: doc.quote?.totalAmount,
        }))
      : [
          {
            uploadId: handoff.upload.uploadId,
            fileName: handoff.upload.fileName,
            settings: handoff.settings,
            quoteReference: quote.quoteReference,
            expectedTotalAmount: quote.totalAmount,
          },
        ];

  return {
    shopSlug: handoff.shopSlug,
    uploadId: handoff.upload.uploadId,
    customerName: handoff.customerName,
    settings: handoff.settings,
    items,
    quoteReference: quote.quoteReference,
    expectedTotalAmount: quote.totalAmount,
    currencyCode: quote.currencyCode,
    paymentMethod,
    idempotencyKey,
  };
}
