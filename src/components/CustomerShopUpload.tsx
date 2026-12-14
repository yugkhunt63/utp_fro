"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  clearPendingOnlineCheckout,
  createCustomerOrder,
  fetchOrderPaymentStatus,
  fetchPrintQuote,
  fetchPublicShop,
  fetchShopCapabilities,
  fetchUploadPreview,
  getActiveOrderForShop,
  getPendingOnlineCheckout,
  reconcileOrderAttempt,
  retryOrderPayment,
  saveActiveOrderForShop,
  saveOrderPickupCode,
  savePendingOnlineCheckout,
  uploadShopDocument,
} from "@/lib/customerApi";
import type {
  ConfirmedPrintCheckoutState,
  ConfirmedPrintSettings,
  ConfirmedUploadReference,
  CreateOrderPayload,
  CreateOrderResult,
  CreatedOrderInfo,
  EnabledPrinterCapability,
  FetchPrintQuoteResult,
  FetchPublicShopResult,
  FetchShopCapabilitiesResult,
  FetchUploadPreviewResult,
  OrderPaymentStatusResult,
  PaymentMethod,
  PrintQuoteRequest,
  PublicShopInfo,
  ReconcileOrderResult,
  RetryPaymentResult,
  StoredActiveOrder,
  UploadDocumentPayload,
  UploadDocumentResult,
  UploadPreviewData,
  UploadProgressState,
} from "@/types";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { FilePreview } from "./FilePreview";
import { FileUploader } from "./FileUploader";
import { PaymentSelector } from "./PaymentSelector";
import { PriceSummary } from "./PriceSummary";
import { PrintOptions } from "./PrintOptions";
import { StepBar } from "./StepBar";
import styles from "./CustomerShopUpload.module.css";

function createIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `utp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface CustomerShopUploadProps {
  slug: string;
  loadShop?: (slug: string) => Promise<FetchPublicShopResult>;
  onUploadDocument?: (
    payload: UploadDocumentPayload
  ) => Promise<UploadDocumentResult>;
  loadPreview?: (
    shopSlug: string,
    uploadId: string,
    previewAccessToken?: string
  ) => Promise<FetchUploadPreviewResult>;
  loadCapabilities?: (
    shopSlug: string
  ) => Promise<FetchShopCapabilitiesResult>;
  onRequestQuote?: (
    request: PrintQuoteRequest
  ) => Promise<FetchPrintQuoteResult>;
  onCreateOrder?: (payload: CreateOrderPayload) => Promise<CreateOrderResult>;
  onReconcileOrder?: (params: {
    shopSlug: string;
    idempotencyKey: string;
  }) => Promise<ReconcileOrderResult>;
  onFetchPaymentStatus?: (
    orderCode: string
  ) => Promise<OrderPaymentStatusResult>;
  onRetryPayment?: (orderCode: string) => Promise<RetryPaymentResult>;
  onNavigateToCheckout?: (checkoutUrl: string) => void;
}

export function CustomerShopUpload({
  slug,
  loadShop = fetchPublicShop,
  onUploadDocument = uploadShopDocument,
  loadPreview = fetchUploadPreview,
  loadCapabilities = fetchShopCapabilities,
  onRequestQuote = fetchPrintQuote,
  onCreateOrder = createCustomerOrder,
  onReconcileOrder = reconcileOrderAttempt,
  onFetchPaymentStatus = fetchOrderPaymentStatus,
  onRetryPayment = retryOrderPayment,
  onNavigateToCheckout,
}: CustomerShopUploadProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mountedRef = useRef(true);
  const submitInFlightRef = useRef(false);

  const [isLoadingShop, setIsLoadingShop] = useState(true);
  const [shop, setShop] = useState<PublicShopInfo | null>(null);
  const [shopError, setShopError] = useState<{
    kind: "not_found" | "unavailable";
    message: string;
  } | null>(null);

  const [confirmedUpload, setConfirmedUpload] =
    useState<ConfirmedUploadReference | null>(null);
  const [customerName, setCustomerName] = useState<string | undefined>(
    undefined
  );
  const [activeOrder, setActiveOrder] = useState<StoredActiveOrder | null>(
    null
  );

  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [preview, setPreview] = useState<UploadPreviewData | null>(null);

  const [capabilitiesLoading, setCapabilitiesLoading] = useState(false);
  const [capabilitiesError, setCapabilitiesError] = useState<string | null>(
    null
  );
  const [printers, setPrinters] = useState<EnabledPrinterCapability[]>([]);

  const [lastPrintSettings, setLastPrintSettings] =
    useState<ConfirmedPrintSettings | null>(null);
  const [checkoutHandoff, setCheckoutHandoff] =
    useState<ConfirmedPrintCheckoutState | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(
    null
  );
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isReconcilingOrder, setIsReconcilingOrder] = useState(false);
  const [pendingUnconfirmed, setPendingUnconfirmed] = useState(false);
  const [quoteNotice, setQuoteNotice] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<CreatedOrderInfo | null>(
    null
  );

  const openExternalCheckout = useCallback(
    (checkoutUrl: string) => {
      if (onNavigateToCheckout) {
        onNavigateToCheckout(checkoutUrl);
        return;
      }
      window.location.assign(checkoutUrl);
    },
    [onNavigateToCheckout]
  );

  const persistOrderHandoff = useCallback(
    (order: CreatedOrderInfo) => {
      const targetSlug = order.shopSlug || slug;
      const stored: StoredActiveOrder = {
        shopSlug: targetSlug,
        orderCode: order.orderCode,
      };
      saveActiveOrderForShop(stored);
      saveOrderPickupCode(order.orderCode, order.pickupCode);
      setActiveOrder(stored);
    },
    [slug]
  );

  const checkExistingOrderPaymentStatus = useCallback(
    async (orderCode: string) => {
      setIsReconcilingOrder(true);
      setPaymentError(null);

      try {
        const result = await onFetchPaymentStatus(orderCode);
        if (!mountedRef.current) return;

        if (result.status === "success") {
          setPendingOrder(result.order);
          persistOrderHandoff(result.order);
          setPendingUnconfirmed(false);

          if (result.order.paymentStatus === "paid") {
            clearPendingOnlineCheckout(slug);
          }
        } else {
          setPaymentError(result.message);
        }
      } catch {
        if (mountedRef.current) {
          setPaymentError(
            "Unable to verify payment status. Please check again."
          );
        }
      } finally {
        if (mountedRef.current) {
          setIsReconcilingOrder(false);
        }
      }
    },
    [onFetchPaymentStatus, persistOrderHandoff, slug]
  );

  const loadShopDetails = useCallback(async () => {
    setIsLoadingShop(true);
    setShopError(null);

    try {
      const result = await loadShop(slug);
      if (!mountedRef.current) return;

      if (result.status === "success") {
        setShop(result.shop);
      } else if (result.status === "not_found") {
        setShop(null);
        setShopError({ kind: "not_found", message: result.message });
      } else {
        setShop(null);
        setShopError({ kind: "unavailable", message: result.message });
      }
    } catch {
      if (mountedRef.current) {
        setShop(null);
        setShopError({
          kind: "unavailable",
          message: "Unable to load shop details. Please try again.",
        });
      }
    } finally {
      if (mountedRef.current) {
        setIsLoadingShop(false);
      }
    }
  }, [loadShop, slug]);

  const fetchPreviewForUpload = useCallback(
    async (
      shopSlug: string,
      uploadId: string,
      previewAccessToken?: string
    ) => {
      setPreviewLoading(true);
      setPreviewError(null);

      try {
        const result = await loadPreview(
          shopSlug,
          uploadId,
          previewAccessToken
        );
        if (!mountedRef.current) return;

        if (result.status === "success") {
          setPreview(result.preview);
        } else {
          setPreview(null);
          setPreviewError(result.message);
        }
      } catch {
        if (mountedRef.current) {
          setPreview(null);
          setPreviewError("Unable to load document preview. Please retry.");
        }
      } finally {
        if (mountedRef.current) {
          setPreviewLoading(false);
        }
      }
    },
    [loadPreview]
  );

  const fetchCapabilitiesForShop = useCallback(
    async (shopSlug: string) => {
      setCapabilitiesLoading(true);
      setCapabilitiesError(null);

      try {
        const result = await loadCapabilities(shopSlug);
        if (!mountedRef.current) return;

        if (result.status === "success") {
          setPrinters(result.printers);
        } else {
          setPrinters([]);
          setCapabilitiesError(result.message);
        }
      } catch {
        if (mountedRef.current) {
          setPrinters([]);
          setCapabilitiesError(
            "Unable to load printer capabilities. Please retry."
          );
        }
      } finally {
        if (mountedRef.current) {
          setCapabilitiesLoading(false);
        }
      }
    },
    [loadCapabilities]
  );

  useEffect(() => {
    mountedRef.current = true;
    setConfirmedUpload(null);
    setCustomerName(undefined);
    setPreview(null);
    setPreviewError(null);
    setPrinters([]);
    setCapabilitiesError(null);
    setLastPrintSettings(null);
    setCheckoutHandoff(null);
    setPendingOrder(null);
    setPendingUnconfirmed(false);
    setPaymentError(null);
    setQuoteNotice(null);
    setActiveOrder(getActiveOrderForShop(slug));
    void loadShopDetails();

    const returnedOrderCode =
      searchParams.get("orderCode")?.trim() ||
      searchParams.get("order")?.trim() ||
      getPendingOnlineCheckout(slug)?.orderCode ||
      "";

    if (returnedOrderCode) {
      void checkExistingOrderPaymentStatus(returnedOrderCode);
    }

    return () => {
      mountedRef.current = false;
    };
  }, [checkExistingOrderPaymentStatus, loadShopDetails, searchParams, slug]);

  useEffect(() => {
    if (!confirmedUpload) return;

    const currentShopSlug = shop?.slug ?? confirmedUpload.shopSlug ?? slug;
    void fetchPreviewForUpload(
      currentShopSlug,
      confirmedUpload.uploadId,
      confirmedUpload.previewAccessToken
    );
    void fetchCapabilitiesForShop(currentShopSlug);
  }, [
    confirmedUpload,
    shop?.slug,
    slug,
    fetchPreviewForUpload,
    fetchCapabilitiesForShop,
  ]);

  const handleUpload = (payload: {
    file: File;
    customerName?: string;
    onProgress: (progress: UploadProgressState) => void;
  }): Promise<UploadDocumentResult> => {
    return onUploadDocument({
      shopSlug: shop?.slug ?? slug,
      file: payload.file,
      customerName: payload.customerName,
      onProgress: payload.onProgress,
    });
  };

  const handleResetUpload = () => {
    setConfirmedUpload(null);
    setCustomerName(undefined);
    setPreview(null);
    setPreviewError(null);
    setCapabilitiesError(null);
    setPrinters([]);
    setLastPrintSettings(null);
    setCheckoutHandoff(null);
    setPendingOrder(null);
    setPendingUnconfirmed(false);
    setPaymentError(null);
    setQuoteNotice(null);
    setPaymentMethod(null);
  };

  const applyResolvedOrder = (
    order: CreatedOrderInfo,
    checkoutUrl?: string
  ) => {
    persistOrderHandoff(order);

    if (order.paymentMethod === "cash") {
      clearPendingOnlineCheckout(slug);
      router.push(`/order/${encodeURIComponent(order.orderCode)}`);
      return;
    }

    const targetUrl = checkoutUrl || order.checkoutUrl;
    if (targetUrl) {
      savePendingOnlineCheckout({
        shopSlug: order.shopSlug || slug,
        orderCode: order.orderCode,
        paymentStatusLabel: order.paymentStatusLabel,
      });
      setPendingOrder(order);
      openExternalCheckout(targetUrl);
      return;
    }

    setPendingOrder(order);
  };

  const reconcileTimedOutOrder = async (keyToCheck: string) => {
    setIsReconcilingOrder(true);
    try {
      const reconciled = await onReconcileOrder({
        shopSlug: shop?.slug ?? slug,
        idempotencyKey: keyToCheck,
      });
      if (!mountedRef.current) return;

      if (reconciled.status === "found") {
        setPendingUnconfirmed(false);
        applyResolvedOrder(reconciled.order, reconciled.order.checkoutUrl);
      } else if (reconciled.status === "not_found") {
        setPendingUnconfirmed(false);
        setPaymentError(
          "Your previous request timed out before an order was created. You can confirm again."
        );
      } else {
        setPendingUnconfirmed(true);
        setPaymentError(reconciled.message);
      }
    } catch {
      if (mountedRef.current) {
        setPendingUnconfirmed(true);
        setPaymentError(
          "Unable to confirm whether your order was created. Check order status before trying again."
        );
      }
    } finally {
      if (mountedRef.current) {
        setIsReconcilingOrder(false);
      }
    }
  };

  const handleConfirmOrder = async () => {
    if (
      !checkoutHandoff ||
      !paymentMethod ||
      submitInFlightRef.current ||
      isSubmittingOrder ||
      isReconcilingOrder ||
      pendingUnconfirmed
    ) {
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmittingOrder(true);
    setPaymentError(null);
    setQuoteNotice(null);

    const activeKey = idempotencyKey || createIdempotencyKey();
    if (!idempotencyKey) {
      setIdempotencyKey(activeKey);
    }

    try {
      const result = await onCreateOrder({
        shopSlug: checkoutHandoff.shopSlug,
        uploadId: checkoutHandoff.upload.uploadId,
        customerName: checkoutHandoff.customerName,
        settings: checkoutHandoff.settings,
        quoteReference: checkoutHandoff.quote.quoteReference,
        expectedTotalAmount: checkoutHandoff.quote.totalAmount,
        currencyCode: checkoutHandoff.quote.currencyCode,
        paymentMethod,
        idempotencyKey: activeKey,
      });

      if (!mountedRef.current) return;

      if (result.status === "created") {
        applyResolvedOrder(result.order);
        return;
      }

      if (result.status === "checkout_required") {
        applyResolvedOrder(result.order, result.checkoutUrl);
        return;
      }

      if (result.status === "quote_changed") {
        setCheckoutHandoff((prev) =>
          prev ? { ...prev, quote: result.updatedQuote } : null
        );
        setIdempotencyKey(createIdempotencyKey());
        setQuoteNotice(
          result.message ||
            `The price quote updated to ${result.updatedQuote.formattedTotal}. Review the updated total and confirm again.`
        );
        return;
      }

      if (result.status === "timed_out") {
        await reconcileTimedOutOrder(activeKey);
        return;
      }

      if (result.status === "rejected") {
        setIdempotencyKey(createIdempotencyKey());
      }
      setPaymentError(result.message);
    } catch {
      if (mountedRef.current) {
        await reconcileTimedOutOrder(activeKey);
      }
    } finally {
      submitInFlightRef.current = false;
      if (mountedRef.current) {
        setIsSubmittingOrder(false);
      }
    }
  };

  const handleCheckStatusAction = () => {
    if (pendingOrder) {
      void checkExistingOrderPaymentStatus(pendingOrder.orderCode);
      return;
    }
    if (idempotencyKey) {
      void reconcileTimedOutOrder(idempotencyKey);
    }
  };

  const handleRetryExistingPayment = async () => {
    if (!pendingOrder || submitInFlightRef.current || isSubmittingOrder) {
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmittingOrder(true);
    setPaymentError(null);

    try {
      const result = await onRetryPayment(pendingOrder.orderCode);
      if (!mountedRef.current) return;

      if (result.status === "checkout_required") {
        applyResolvedOrder(result.order, result.checkoutUrl);
      } else if (result.status === "already_paid") {
        persistOrderHandoff(result.order);
        setPendingOrder(result.order);
        clearPendingOnlineCheckout(slug);
      } else {
        setPaymentError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setPaymentError("Unable to retry payment. Please try again.");
      }
    } finally {
      submitInFlightRef.current = false;
      if (mountedRef.current) {
        setIsSubmittingOrder(false);
      }
    }
  };

  const effectivePageCount =
    preview?.pageCount ?? confirmedUpload?.pageCount ?? null;
  const activeShopSlug = shop?.slug ?? confirmedUpload?.shopSlug ?? slug;

  return (
    <>
      <AppHeader shopName={shop?.name} />
      <main className="utp-main">
        <div className={styles.container}>
          {activeOrder && (
            <Card as="section" aria-label="Active order">
              <div className={styles.activeOrderCard}>
                <p className={styles.activeOrderText}>
                  You have an active print order at this shop.
                </p>
                <Link
                  href={`/order/${encodeURIComponent(activeOrder.orderCode)}`}
                  className={styles.activeOrderLink}
                >
                  View active order
                </Link>
              </div>
            </Card>
          )}

          {isLoadingShop && (
            <Card>
              <div className={styles.stateBox}>
                <h1 className={styles.stateTitle}>Upload &amp; Take Print</h1>
                <p className={styles.stateMessage}>Loading shop details…</p>
              </div>
            </Card>
          )}

          {!isLoadingShop && shopError && (
            <Card as="section" aria-label="Shop unavailable">
              <div className={styles.stateBox}>
                <h1 className={styles.stateTitle}>
                  {shopError.kind === "not_found"
                    ? "Shop not found"
                    : "Shop unavailable"}
                </h1>
                <p role="alert" className={styles.errorText}>
                  {shopError.message}
                </p>
                {shopError.kind === "unavailable" && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void loadShopDetails()}
                  >
                    Retry
                  </Button>
                )}
              </div>
            </Card>
          )}

          {!isLoadingShop && shop && (
            <>
              <div className={styles.shopIntro}>
                <h1 id="shop-upload-heading" className={styles.shopTitle}>
                  {shop.name}
                </h1>
                {shop.address && (
                  <p className={styles.shopAddress}>{shop.address}</p>
                )}
              </div>

              <StepBar
                currentStep={
                  checkoutHandoff || pendingOrder
                    ? "pay"
                    : confirmedUpload
                      ? "customize"
                      : "upload"
                }
              />

              {pendingOrder && !checkoutHandoff ? (
                <PaymentSelector
                  selectedMethod="online"
                  quoteValid={false}
                  isSubmitting={isSubmittingOrder}
                  isReconciling={isReconcilingOrder}
                  pendingOrder={pendingOrder}
                  pendingUnconfirmed={pendingUnconfirmed}
                  quoteNotice={quoteNotice}
                  errorMessage={paymentError}
                  onSelectMethod={() => {}}
                  onConfirmOrder={() => {}}
                  onCheckPaymentStatus={handleCheckStatusAction}
                  onRetryPayment={() => void handleRetryExistingPayment()}
                />
              ) : !confirmedUpload ? (
                <Card as="section" aria-label="Upload file">
                  <FileUploader
                    shopLoaded={true}
                    confirmedUpload={confirmedUpload}
                    onUpload={handleUpload}
                    onUploadConfirmed={(upload, enteredName) => {
                      setCheckoutHandoff(null);
                      setLastPrintSettings(null);
                      setCustomerName(enteredName);
                      setConfirmedUpload(upload);
                    }}
                    onResetUpload={handleResetUpload}
                  />
                </Card>
              ) : !checkoutHandoff ? (
                <>
                  <Card as="section" aria-label="Selected file">
                    <div className={styles.uploadedFileBar}>
                      <p className={styles.uploadedFileName}>
                        File: {confirmedUpload.fileName}
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleResetUpload}
                      >
                        Change file
                      </Button>
                    </div>
                  </Card>

                  <FilePreview
                    loading={previewLoading}
                    error={previewError}
                    preview={preview}
                    fallbackFileName={confirmedUpload.fileName}
                    onRetry={() =>
                      void fetchPreviewForUpload(
                        activeShopSlug,
                        confirmedUpload.uploadId,
                        confirmedUpload.previewAccessToken
                      )
                    }
                  />

                  <PrintOptions
                    shopSlug={activeShopSlug}
                    upload={confirmedUpload}
                    pageCount={effectivePageCount}
                    initialSettings={lastPrintSettings}
                    capabilitiesLoading={capabilitiesLoading}
                    capabilitiesError={capabilitiesError}
                    printers={printers}
                    onRetryCapabilities={() =>
                      void fetchCapabilitiesForShop(activeShopSlug)
                    }
                    onRequestQuote={onRequestQuote}
                    onContinueToPayment={(handoff) => {
                      setLastPrintSettings(handoff.settings);
                      setCheckoutHandoff({ ...handoff, customerName });
                      setIdempotencyKey(createIdempotencyKey());
                      setQuoteNotice(null);
                      setPaymentError(null);
                      setPendingUnconfirmed(false);
                    }}
                  />
                </>
              ) : (
                <>
                  <PriceSummary
                    shopName={shop.name}
                    upload={checkoutHandoff.upload}
                    pageCount={effectivePageCount}
                    settings={checkoutHandoff.settings}
                    quote={checkoutHandoff.quote}
                    editDisabled={
                      isSubmittingOrder ||
                      isReconcilingOrder ||
                      Boolean(pendingOrder)
                    }
                    onEditPrintOptions={() => {
                      setCheckoutHandoff(null);
                      setQuoteNotice(null);
                      setPaymentError(null);
                    }}
                  />

                  <PaymentSelector
                    selectedMethod={paymentMethod}
                    totalDisplay={checkoutHandoff.quote.formattedTotal}
                    quoteValid={true}
                    isSubmitting={isSubmittingOrder}
                    isReconciling={isReconcilingOrder}
                    pendingOrder={pendingOrder}
                    pendingUnconfirmed={pendingUnconfirmed}
                    quoteNotice={quoteNotice}
                    errorMessage={paymentError}
                    onSelectMethod={(method) => {
                      setPaymentMethod(method);
                      setPaymentError(null);
                      setIdempotencyKey(createIdempotencyKey());
                    }}
                    onConfirmOrder={() => void handleConfirmOrder()}
                    onCheckPaymentStatus={handleCheckStatusAction}
                    onRetryPayment={() => void handleRetryExistingPayment()}
                  />
                </>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
