"use client";

import type { ComponentType } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileText,
  Home,
  MapPin,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  XCircle,
} from "lucide-react";
import {
  buildOrderReceiptText,
  fetchCustomerOrderConfirmation,
  getSavedOrderPickupCode,
  validateOrderTrackingCode,
} from "@/lib/customerApi";
import { isDevUiPreviewAllowed } from "@/lib/shopkeeperApi";
import type {
  CustomerOrderConfirmation,
  FetchCustomerOrderConfirmationResult,
  OrderLifecycleStatus,
  OrderPaymentStatus,
  PaymentMethod,
  StatusBadgeVariant,
} from "@/types";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import { StepBar } from "./StepBar";
import { TicketToken } from "./TicketToken";
import { formatFileSize } from "./UploadDropzone";
import styles from "./CustomerOrderSuccess.module.css";

function getOrderStatusPresentation(status: OrderLifecycleStatus): {
  variant: StatusBadgeVariant;
  icon: ComponentType<{ size?: number; className?: string }>;
} {
  switch (status) {
    case "queued":
      return { variant: "neutral", icon: Clock };
    case "printing":
      return { variant: "info", icon: Printer };
    case "printed":
    case "collected":
      return { variant: "success", icon: CheckCircle2 };
    case "failed":
    case "cancelled":
      return { variant: "danger", icon: XCircle };
    default:
      return { variant: "neutral", icon: Clock };
  }
}

function getPaymentStatusPresentation(status: OrderPaymentStatus): {
  variant: StatusBadgeVariant;
  icon: ComponentType<{ size?: number; className?: string }>;
} {
  switch (status) {
    case "paid":
      return { variant: "success", icon: ShieldCheck };
    case "cash_pending":
    case "pending":
      return { variant: "warning", icon: Banknote };
    case "failed":
      return { variant: "danger", icon: AlertCircle };
    case "refunded":
    default:
      return { variant: "neutral", icon: CreditCard };
  }
}

/**
 * Determines whether the backend response permits showing the order success state.
 * Online payments require verified "paid" status before showing confirmation success.
 */
export function isOrderConfirmationVerified(
  confirmation: CustomerOrderConfirmation
): boolean {
  if (!confirmation.token.trim() || !confirmation.orderCode.trim()) {
    return false;
  }
  if (confirmation.paymentMethod === "online") {
    return confirmation.paymentStatus === "paid";
  }
  return true;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy selection copy fallback.
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}

function downloadLocalReceipt(
  confirmation: CustomerOrderConfirmation,
  pickupCode: string | null
): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    const receiptText = buildOrderReceiptText(confirmation, pickupCode);
    const blob = new Blob([receiptText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const safeToken =
      confirmation.token.replace(/[^a-zA-Z0-9_-]/g, "") || "order";
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `utp-token-${safeToken}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export interface CustomerOrderSuccessProps {
  orderCode?: string;
  loadOrderConfirmation?: (
    orderCode: string
  ) => Promise<FetchCustomerOrderConfirmationResult>;
  onCopyTrackingCode?: (code: string) => Promise<boolean>;
  onSaveReceipt?: (
    confirmation: CustomerOrderConfirmation,
    pickupCode: string | null
  ) => boolean;
}

export function CustomerOrderSuccess({
  orderCode = "",
  loadOrderConfirmation = fetchCustomerOrderConfirmation,
  onCopyTrackingCode = copyTextToClipboard,
  onSaveReceipt = downloadLocalReceipt,
}: CustomerOrderSuccessProps) {
  const searchParams = useSearchParams();
  const devPreviewParam = searchParams.get("devPreview") === "1";
  const allowDevPreview = isDevUiPreviewAllowed();

  const mountedRef = useRef(true);
  const fetchInFlightRef = useRef(false);

  const [devPreviewActive, setDevPreviewActive] = useState(
    () => allowDevPreview && devPreviewParam
  );
  const [devPreviewPaymentMethod, setDevPreviewPaymentMethod] =
    useState<PaymentMethod>("cash");

  const [isLoading, setIsLoading] = useState(true);
  const [confirmation, setConfirmation] =
    useState<CustomerOrderConfirmation | null>(null);
  const [pickupCode, setPickupCode] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{
    kind: "invalid" | "not_found" | "unavailable";
    message: string;
  } | null>(null);

  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle"
  );
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">(
    "idle"
  );

  const loadConfirmation = useCallback(async () => {
    if (fetchInFlightRef.current) return;

    const validation = validateOrderTrackingCode(orderCode);
    if (!validation.valid) {
      setIsLoading(false);
      setConfirmation(null);
      setPickupCode(null);
      setErrorState({
        kind: "invalid",
        message: validation.message,
      });
      return;
    }

    fetchInFlightRef.current = true;
    setIsLoading(true);
    setErrorState(null);

    try {
      const result = await loadOrderConfirmation(validation.normalized);
      if (!mountedRef.current) return;

      if (result.status === "success") {
        setConfirmation(result.confirmation);
        setPickupCode(
          result.confirmation.pickupCode ??
            getSavedOrderPickupCode(result.confirmation.orderCode)
        );
        setErrorState(null);
      } else {
        setConfirmation(null);
        setPickupCode(null);
        setErrorState({
          kind: result.status,
          message: result.message,
        });
      }
    } catch {
      if (mountedRef.current) {
        setConfirmation(null);
        setPickupCode(null);
        setErrorState({
          kind: "unavailable",
          message:
            "Unable to load your order confirmation right now. Please retry.",
        });
      }
    } finally {
      fetchInFlightRef.current = false;
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [loadOrderConfirmation, orderCode]);

  useEffect(() => {
    mountedRef.current = true;
    setCopyState("idle");
    setSaveState("idle");

    if (allowDevPreview && devPreviewParam) {
      setDevPreviewActive(true);
      setIsLoading(false);
      setErrorState(null);
      setConfirmation(null);
      return () => {
        mountedRef.current = false;
      };
    }

    setDevPreviewActive(false);
    void loadConfirmation();

    return () => {
      mountedRef.current = false;
    };
  }, [allowDevPreview, devPreviewParam, loadConfirmation]);

  const handleCopyCode = async () => {
    if (!confirmation?.orderCode) return;
    const copied = await onCopyTrackingCode(confirmation.orderCode);
    if (!mountedRef.current) return;
    setCopyState(copied ? "copied" : "error");
  };

  const handleSaveToken = () => {
    if (!confirmation) return;
    const saved = onSaveReceipt(confirmation, pickupCode);
    setSaveState(saved ? "saved" : "error");
  };

  // Structural Dev-Only Preview (never fabricates fake tokens, prices, or orders)
  if (allowDevPreview && devPreviewActive) {
    const devIsOnline = devPreviewPaymentMethod === "online";

    return (
      <>
        <AppHeader />
        <main className="utp-main">
          <div className={styles.container}>
            <StepBar currentStep="token" completeCurrentStep />

            <div className={styles.devBanner} role="region" aria-label="Development UI preview controls">
              <div className={styles.devBannerTop}>
                <span className={styles.devBadge}>
                  <Eye size={14} aria-hidden="true" />
                  <span>Development UI Preview</span>
                </span>
                <div className={styles.devToggleRow}>
                  <Button
                    type="button"
                    variant={devIsOnline ? "secondary" : "primary"}
                    onClick={() => setDevPreviewPaymentMethod("cash")}
                  >
                    Pay at Shop layout
                  </Button>
                  <Button
                    type="button"
                    variant={devIsOnline ? "primary" : "secondary"}
                    onClick={() => setDevPreviewPaymentMethod("online")}
                  >
                    Online Payment layout
                  </Button>
                </div>
              </div>
              <p className={styles.devBannerText}>
                Structural layout preview only. No order was created, and no
                fake token, tracking code, shop record, or price is generated.
              </p>
            </div>

            <TicketToken
              shopName="Shop awaiting backend connection"
              token="—"
              pickupCode={null}
              missingCodeMessage="Pickup code appears only after a real backend order is created in this browser."
            />

            <Card as="section" aria-labelledby="dev-tracking-heading">
              <div className={styles.trackingCardInner}>
                <div className={styles.trackingTop}>
                  <div>
                    <p id="dev-tracking-heading" className={styles.trackingCodeLabel}>
                      Order tracking code
                    </p>
                    <p className={styles.trackingCodeValue}>—</p>
                  </div>
                  <Button type="button" variant="secondary" disabled>
                    <Copy size={16} aria-hidden="true" />
                    <span>Copy Tracking Code</span>
                  </Button>
                </div>
                <p className={styles.trackingHint}>
                  Tracking code will be supplied by the backend when an order is
                  confirmed.
                </p>
              </div>
            </Card>

            <Card as="section" aria-labelledby="dev-payment-heading">
              <div className={styles.sectionStack}>
                <div className={styles.headerRow}>
                  <h2 id="dev-payment-heading" className={styles.sectionHeading}>
                    Payment &amp; order status
                  </h2>
                  <div className={styles.badges}>
                    <StatusBadge label="Queued (pending backend)" variant="neutral" icon={Clock} />
                    <StatusBadge
                      label={
                        devIsOnline
                          ? "Online payment (verification pending backend)"
                          : "Pay at Shop — Pending"
                      }
                      variant={devIsOnline ? "success" : "warning"}
                      icon={devIsOnline ? ShieldCheck : Banknote}
                    />
                  </div>
                </div>

                <dl className={styles.metaGrid}>
                  <div className={styles.metaTile}>
                    <dt className={styles.metaLabel}>Payment method</dt>
                    <dd className={styles.metaValue}>
                      {devIsOnline ? "Online Payment" : "Pay at Shop"}
                    </dd>
                  </div>
                  <div className={styles.metaTile}>
                    <dt className={styles.metaLabel}>
                      {devIsOnline ? "Total paid" : "Total payable"}
                    </dt>
                    <dd className={styles.amountValue}>Unavailable</dd>
                  </div>
                </dl>

                {devIsOnline ? (
                  <div className={styles.noticeVerified}>
                    <ShieldCheck size={17} className={styles.noticeIcon} aria-hidden="true" />
                    <p className={styles.noticeText}>
                      Transaction reference from payment gateway verification
                      will appear here once connected.
                    </p>
                  </div>
                ) : (
                  <div className={styles.noticeInfo}>
                    <Banknote size={17} className={styles.noticeIcon} aria-hidden="true" />
                    <p className={styles.noticeText}>
                      Pay using Cash or UPI when collecting your prints at the
                      shop.
                    </p>
                  </div>
                )}
              </div>
            </Card>

            <Card as="section" aria-labelledby="dev-summary-heading">
              <div className={styles.sectionStack}>
                <h2 id="dev-summary-heading" className={styles.sectionHeading}>
                  Shop &amp; print summary
                </h2>
                <div className={styles.shopBox}>
                  <div className={styles.shopRow}>
                    <Store size={17} className={styles.shopIcon} aria-hidden="true" />
                    <p className={styles.shopName}>
                      Selected shop details appear here after backend creation
                    </p>
                  </div>
                </div>
                <p className={styles.stateMessage}>
                  Document names and individual print configurations appear here
                  from the confirmed order.
                </p>
              </div>
            </Card>

            <Card as="section" aria-labelledby="dev-instructions-heading">
              <div className={styles.sectionStack}>
                <h2 id="dev-instructions-heading" className={styles.sectionHeading}>
                  How to collect your prints
                </h2>
                <ol className={styles.instructionsList}>
                  <li>Wait for your order status to reach Printed.</li>
                  <li>Show your counter token number at the printing shop counter.</li>
                  <li>
                    {devIsOnline
                      ? "No payment is due at pickup after online payment verification."
                      : "Pay using Cash or UPI at the shop counter when collecting your prints."}
                  </li>
                  <li>Use your tracking code anytime to check live status updates.</li>
                </ol>
              </div>
            </Card>

            <div className={styles.actionsGrid}>
              <Button type="button" variant="secondary" disabled fullWidth>
                <Download size={16} aria-hidden="true" />
                <span>Save Token</span>
              </Button>
              <Link href="/customer/order" className={styles.linkButtonPrimary}>
                <Search size={16} aria-hidden="true" />
                <span>Track My Order</span>
              </Link>
              <Link href="/customer" className={styles.linkButtonSecondary}>
                <Home size={16} aria-hidden="true" />
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <OrderConfirmationView
      isLoading={isLoading}
      confirmation={confirmation}
      pickupCode={pickupCode}
      errorState={errorState}
      copyState={copyState}
      saveState={saveState}
      allowDevPreview={allowDevPreview}
      onRetry={() => void loadConfirmation()}
      onEnterDevPreview={() => setDevPreviewActive(true)}
      onCopyCode={() => void handleCopyCode()}
      onSaveToken={handleSaveToken}
    />
  );
}

export interface OrderConfirmationViewProps {
  isLoading: boolean;
  confirmation: CustomerOrderConfirmation | null;
  pickupCode: string | null;
  errorState: {
    kind: "invalid" | "not_found" | "unavailable";
    message: string;
  } | null;
  copyState: "idle" | "copied" | "error";
  saveState: "idle" | "saved" | "error";
  allowDevPreview: boolean;
  onRetry: () => void;
  onEnterDevPreview: () => void;
  onCopyCode: () => void;
  onSaveToken: () => void;
}

export function OrderConfirmationView({
  isLoading,
  confirmation,
  pickupCode,
  errorState,
  copyState,
  saveState,
  allowDevPreview,
  onRetry,
  onEnterDevPreview,
  onCopyCode,
  onSaveToken,
}: OrderConfirmationViewProps) {
  return (
    <>
      <AppHeader shopName={confirmation?.shopName} />
      <main className="utp-main">
        <div className={styles.container}>
          <StepBar
            currentStep="token"
            completeCurrentStep={Boolean(
              confirmation && isOrderConfirmationVerified(confirmation)
            )}
          />

          {isLoading && (
            <Card as="section" aria-label="Loading order confirmation">
              <div className={styles.stateBox}>
                <h1 className={styles.stateTitle}>Loading order confirmation</h1>
                <p className={styles.stateMessage}>
                  Verifying your order details and token number with the server…
                </p>
              </div>
            </Card>
          )}

          {!isLoading && errorState && (
            <Card as="section" aria-label="Order confirmation status">
              <div className={styles.stateBox}>
                <div className={styles.stateHeader}>
                  <AlertCircle size={20} className={styles.docIcon} aria-hidden="true" />
                  <h1 className={styles.stateTitle}>
                    {errorState.kind === "not_found"
                      ? "Order not found"
                      : errorState.kind === "invalid"
                        ? "Invalid order reference"
                        : "Order confirmation unavailable"}
                  </h1>
                </div>
                <p role="alert" className={styles.errorText}>
                  {errorState.message}
                </p>
                <div className={styles.stateActions}>
                  {errorState.kind === "unavailable" && (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={onRetry}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      <span>Retry</span>
                    </Button>
                  )}
                  <Link href="/customer/order" className={styles.linkButtonSecondary}>
                    <Search size={16} aria-hidden="true" />
                    <span>Track My Order</span>
                  </Link>
                  <Link href="/customer" className={styles.linkButtonSecondary}>
                    <Home size={16} aria-hidden="true" />
                    <span>Back to Home</span>
                  </Link>
                  {allowDevPreview && errorState.kind !== "not_found" && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={onEnterDevPreview}
                    >
                      <Eye size={16} aria-hidden="true" />
                      <span>Inspect Token UI (Dev Only)</span>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}

          {!isLoading &&
            !errorState &&
            confirmation &&
            !isOrderConfirmationVerified(confirmation) && (
              <Card as="section" aria-labelledby="payment-verification-heading">
                <div className={styles.sectionStack}>
                  <div className={styles.headerRow}>
                    <h1
                      id="payment-verification-heading"
                      className={styles.stateTitle}
                    >
                      Payment verification pending
                    </h1>
                    <StatusBadge
                      label={confirmation.paymentStatusLabel}
                      variant={
                        getPaymentStatusPresentation(confirmation.paymentStatus)
                          .variant
                      }
                      icon={
                        getPaymentStatusPresentation(confirmation.paymentStatus)
                          .icon
                      }
                    />
                  </div>
                  <p role="alert" className={styles.stateMessage}>
                    Online payment must be verified by the backend before your
                    order confirmation and token are finalised.
                  </p>
                  <div className={styles.stateActions}>
                    <Button
                      type="button"
                      variant="primary"
                      onClick={onRetry}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      <span>Check verification</span>
                    </Button>
                    {confirmation.shopSlug && (
                      <Link
                        href={`/customer/shop/${encodeURIComponent(confirmation.shopSlug)}?orderCode=${encodeURIComponent(confirmation.orderCode)}`}
                        className={styles.linkButtonSecondary}
                      >
                        <span>Return to payment step</span>
                      </Link>
                    )}
                    <Link
                      href={`/customer/order/${encodeURIComponent(confirmation.orderCode)}`}
                      className={styles.linkButtonSecondary}
                    >
                      <Search size={16} aria-hidden="true" />
                      <span>Track My Order</span>
                    </Link>
                    <Link href="/customer" className={styles.linkButtonSecondary}>
                      <Home size={16} aria-hidden="true" />
                      <span>Back to Home</span>
                    </Link>
                  </div>
                </div>
              </Card>
            )}

          {!isLoading &&
            !errorState &&
            confirmation &&
            isOrderConfirmationVerified(confirmation) && (
              <>
                <div role="status" className={styles.successBanner}>
                  <CheckCircle2
                    size={22}
                    className={styles.successIcon}
                    aria-hidden="true"
                  />
                  <div className={styles.successBody}>
                    <h1 className={styles.successTitle}>
                      Order placed successfully
                    </h1>
                    <p className={styles.successSubtitle}>
                      Your print order has been confirmed at{" "}
                      {confirmation.shopName}. Show your counter token when
                      collecting your prints.
                    </p>
                  </div>
                </div>

                <TicketToken
                  shopName={confirmation.shopName}
                  token={confirmation.token}
                  pickupCode={pickupCode}
                />

                <Card as="section" aria-labelledby="tracking-code-heading">
                  <div className={styles.trackingCardInner}>
                    <div className={styles.trackingTop}>
                      <div>
                        <p
                          id="tracking-code-heading"
                          className={styles.trackingCodeLabel}
                        >
                          Order tracking code
                        </p>
                        <p className={styles.trackingCodeValue}>
                          {confirmation.orderCode}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={onCopyCode}
                      >
                        {copyState === "copied" ? (
                          <Check size={16} aria-hidden="true" />
                        ) : (
                          <Copy size={16} aria-hidden="true" />
                        )}
                        <span>
                          {copyState === "copied"
                            ? "Copied"
                            : "Copy Tracking Code"}
                        </span>
                      </Button>
                    </div>
                    <p className={styles.trackingHint}>
                      Keep this tracking code separate from your counter token to
                      check live print progress on any device.
                    </p>
                    <div aria-live="polite">
                      {copyState === "copied" && (
                        <p className={styles.feedbackText}>
                          Tracking code copied to clipboard.
                        </p>
                      )}
                      {copyState === "error" && (
                        <p className={styles.feedbackError}>
                          Could not copy automatically. Please select and copy the
                          tracking code above.
                        </p>
                      )}
                    </div>
                  </div>
                </Card>

                <Card as="section" aria-labelledby="payment-status-heading">
                  <div className={styles.sectionStack}>
                    <div className={styles.headerRow}>
                      <h2
                        id="payment-status-heading"
                        className={styles.sectionHeading}
                      >
                        Payment &amp; order status
                      </h2>
                      <div className={styles.badges}>
                        <StatusBadge
                          label={confirmation.orderStatusLabel}
                          variant={
                            getOrderStatusPresentation(confirmation.orderStatus)
                              .variant
                          }
                          icon={
                            getOrderStatusPresentation(confirmation.orderStatus)
                              .icon
                          }
                        />
                        <StatusBadge
                          label={confirmation.paymentStatusLabel}
                          variant={
                            getPaymentStatusPresentation(
                              confirmation.paymentStatus
                            ).variant
                          }
                          icon={
                            getPaymentStatusPresentation(
                              confirmation.paymentStatus
                            ).icon
                          }
                        />
                      </div>
                    </div>

                    <dl className={styles.metaGrid}>
                      <div className={styles.metaTile}>
                        <dt className={styles.metaLabel}>Payment method</dt>
                        <dd className={styles.metaValue}>
                          {confirmation.paymentMethodLabel}
                        </dd>
                      </div>
                      <div className={styles.metaTile}>
                        <dt className={styles.metaLabel}>
                          {confirmation.paymentMethod === "online"
                            ? "Total paid"
                            : "Total payable"}
                        </dt>
                        <dd className={styles.amountValue}>
                          {confirmation.formattedTotal}
                        </dd>
                      </div>
                    </dl>

                    {confirmation.paymentMethod === "online" ? (
                      <div className={styles.noticeVerified}>
                        <ShieldCheck
                          size={17}
                          className={styles.noticeIcon}
                          aria-hidden="true"
                        />
                        <p className={styles.noticeText}>
                          Payment verified by backend.
                          {confirmation.transactionReference
                            ? ` Transaction reference: ${confirmation.transactionReference}`
                            : ""}
                        </p>
                      </div>
                    ) : (
                      <div className={styles.noticeInfo}>
                        <Banknote
                          size={17}
                          className={styles.noticeIcon}
                          aria-hidden="true"
                        />
                        <p className={styles.noticeText}>
                          Pay using Cash or UPI when collecting your prints at the
                          shop.
                        </p>
                      </div>
                    )}
                  </div>
                </Card>

                <Card as="section" aria-labelledby="shop-documents-heading">
                  <div className={styles.sectionStack}>
                    <h2
                      id="shop-documents-heading"
                      className={styles.sectionHeading}
                    >
                      Printing shop &amp; document summary
                    </h2>

                    <div className={styles.shopBox}>
                      <div className={styles.shopRow}>
                        <Store
                          size={17}
                          className={styles.shopIcon}
                          aria-hidden="true"
                        />
                        <div>
                          <p className={styles.shopName}>
                            {confirmation.shopName}
                          </p>
                          {confirmation.shopAddress && (
                            <p className={styles.shopAddress}>
                              <MapPin size={13} aria-hidden="true" />
                              <span>{confirmation.shopAddress}</span>
                            </p>
                          )}
                        </div>
                      </div>
                      <p className={styles.customerLine}>
                        Customer:{" "}
                        <strong>{confirmation.customerName?.trim() || "Guest"}</strong>
                      </p>
                    </div>

                    {confirmation.documents.length > 0 ? (
                      <ul className={styles.docList} aria-label="Submitted documents">
                        {confirmation.documents.map((doc, index) => (
                          <li
                            key={doc.documentId ?? `${doc.fileName}-${index}`}
                            className={styles.docItem}
                          >
                            <div className={styles.docHeader}>
                              <div className={styles.docTitleWrap}>
                                <FileText
                                  size={16}
                                  className={styles.docIcon}
                                  aria-hidden="true"
                                />
                                <p className={styles.docName}>{doc.fileName}</p>
                              </div>
                              {doc.formattedItemTotal && (
                                <p className={styles.docPrice}>
                                  {doc.formattedItemTotal}
                                </p>
                              )}
                            </div>

                            <div className={styles.docSpecs}>
                              <span className={styles.specPill}>{doc.paperSize}</span>
                              <span className={styles.specPill}>
                                {doc.colorMode === "color"
                                  ? "Colour"
                                  : "Black & White"}
                              </span>
                              <span className={styles.specPill}>
                                {doc.sides === "double"
                                  ? "Double-sided"
                                  : "Single-sided"}
                              </span>
                              <span className={styles.specPill}>
                                {doc.orientation === "landscape"
                                  ? "Landscape"
                                  : "Portrait"}
                              </span>
                              <span className={styles.specPill}>
                                {doc.selectedPagesSummary ||
                                  (doc.pageCount
                                    ? `All pages (${doc.pageCount})`
                                    : "All pages")}
                              </span>
                              <span className={styles.specPill}>
                                {doc.copies === 1
                                  ? "1 copy"
                                  : `${doc.copies} copies`}
                              </span>
                              {typeof doc.fileSize === "number" &&
                                doc.fileSize > 0 && (
                                  <span className={styles.specPill}>
                                    {formatFileSize(doc.fileSize)}
                                  </span>
                                )}
                            </div>

                            {doc.specialInstructions && (
                              <p className={styles.docNote}>
                                Note: {doc.specialInstructions}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.stateMessage}>
                        Document configurations have been queued with{" "}
                        {confirmation.shopName}.
                      </p>
                    )}
                  </div>
                </Card>

                <Card as="section" aria-labelledby="collection-instructions-heading">
                  <div className={styles.sectionStack}>
                    <h2
                      id="collection-instructions-heading"
                      className={styles.sectionHeading}
                    >
                      Instructions to collect your prints
                    </h2>
                    <ol className={styles.instructionsList}>
                      <li>
                        Wait until your order status updates to Printed before
                        heading to the counter.
                      </li>
                      <li>
                        Show token number{" "}
                        <strong>{confirmation.token}</strong>
                        {pickupCode
                          ? ` and pickup code ${pickupCode}`
                          : ""}{" "}
                        at {confirmation.shopName}.
                      </li>
                      <li>
                        {confirmation.paymentMethod === "cash"
                          ? "Pay using Cash or UPI at the shop counter to complete collection."
                          : "Your online payment is already verified — no cash payment is required at pickup."}
                      </li>
                      <li>
                        Save your token receipt or copy your tracking code (
                        <strong>{confirmation.orderCode}</strong>) if you want
                        to monitor progress later.
                      </li>
                    </ol>
                  </div>
                </Card>

                <div className={styles.actionsGrid}>
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    onClick={onSaveToken}
                  >
                    <Download size={16} aria-hidden="true" />
                    <span>Save Token</span>
                  </Button>

                  <Link
                    href={`/customer/order/${encodeURIComponent(confirmation.orderCode)}`}
                    className={styles.linkButtonPrimary}
                  >
                    <Search size={16} aria-hidden="true" />
                    <span>Track My Order</span>
                  </Link>

                  <Link href="/customer" className={styles.linkButtonSecondary}>
                    <Home size={16} aria-hidden="true" />
                    <span>Back to Home</span>
                  </Link>
                </div>

                <div aria-live="polite">
                  {saveState === "saved" && (
                    <p className={styles.feedbackText}>
                      Token receipt saved to your device.
                    </p>
                  )}
                  {saveState === "error" && (
                    <p className={styles.feedbackError}>
                      Unable to download receipt automatically in this browser.
                    </p>
                  )}
                </div>
              </>
            )}
        </div>
      </main>
    </>
  );
}
