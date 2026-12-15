"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  RotateCcw,
} from "lucide-react";
import type { CreatedOrderInfo, PaymentMethod } from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import { StickyCheckoutBar } from "./StickyCheckoutBar";
import styles from "./PaymentSelector.module.css";

export function getPaymentPrimaryActionLabel(
  selectedMethod: PaymentMethod | null,
  isSubmitting: boolean
): string {
  if (selectedMethod === "online") {
    return isSubmitting ? "Proceeding…" : "Proceed to Payment";
  }
  return isSubmitting ? "Confirming…" : "Confirm Print Order";
}

export interface PaymentSelectorProps {
  selectedMethod: PaymentMethod | null;
  totalDisplay?: string;
  quoteValid: boolean;
  unavailableReason?: string | null;
  isSubmitting: boolean;
  isReconciling: boolean;
  pendingOrder: CreatedOrderInfo | null;
  pendingUnconfirmed: boolean;
  quoteNotice: string | null;
  errorMessage: string | null;
  onBackToPrintSettings?: () => void;
  onSelectMethod: (method: PaymentMethod) => void;
  onConfirmOrder: () => void;
  onCheckPaymentStatus: () => void;
  onRetryPayment: () => void;
}

export function PaymentSelector({
  selectedMethod,
  totalDisplay = "—",
  quoteValid,
  unavailableReason,
  isSubmitting,
  isReconciling,
  pendingOrder,
  pendingUnconfirmed,
  quoteNotice,
  errorMessage,
  onBackToPrintSettings,
  onSelectMethod,
  onConfirmOrder,
  onCheckPaymentStatus,
  onRetryPayment,
}: PaymentSelectorProps) {
  const isBusy = isSubmitting || isReconciling;
  const canConfirm =
    Boolean(selectedMethod) &&
    quoteValid &&
    !isBusy &&
    !pendingUnconfirmed &&
    !pendingOrder;

  return (
    <div className={styles.wrapper}>
      <Card as="section" aria-labelledby="payment-selector-heading">
        <h2 id="payment-selector-heading" className={styles.title}>
          Payment &amp; order confirmation
        </h2>

        {pendingOrder ? (
          <div className={styles.statusBox}>
            <StatusBadge
              variant={
                pendingOrder.paymentStatus === "paid"
                  ? "success"
                  : pendingOrder.paymentStatus === "failed" ||
                      pendingOrder.paymentStatus === "cancelled"
                    ? "danger"
                    : "warning"
              }
              icon={
                pendingOrder.paymentStatus === "paid"
                  ? CheckCircle2
                  : pendingOrder.paymentStatus === "failed" ||
                      pendingOrder.paymentStatus === "cancelled"
                    ? AlertCircle
                    : Clock
              }
              label={
                pendingOrder.paymentStatus === "paid"
                  ? "Paid"
                  : pendingOrder.paymentStatusLabel
              }
            />

            <p className={styles.statusText}>
              {pendingOrder.paymentStatus === "paid"
                ? `Payment confirmed for order ${pendingOrder.orderCode}.`
                : pendingOrder.paymentStatus === "failed" ||
                    pendingOrder.paymentStatus === "cancelled"
                  ? `Payment was not completed for order ${pendingOrder.orderCode}. You can retry payment on this existing order.`
                  : `Order ${pendingOrder.orderCode} is awaiting payment confirmation.`}
            </p>

            {errorMessage && (
              <p role="alert" className={styles.alertError}>
                {errorMessage}
              </p>
            )}

            <div className={styles.actionRow}>
              {(pendingOrder.paymentStatus === "failed" ||
                pendingOrder.paymentStatus === "cancelled") && (
                <Button
                  type="button"
                  variant="primary"
                  loading={isBusy}
                  disabled={isBusy}
                  onClick={onRetryPayment}
                >
                  {!isBusy && <RotateCcw size={16} aria-hidden="true" />}
                  <span>{isBusy ? "Starting payment…" : "Retry payment"}</span>
                </Button>
              )}

              {pendingOrder.paymentStatus === "pending" && (
                <Button
                  type="button"
                  variant="secondary"
                  loading={isBusy}
                  disabled={isBusy}
                  onClick={onCheckPaymentStatus}
                >
                  <span>
                    {isBusy ? "Checking…" : "Check payment status"}
                  </span>
                </Button>
              )}

              <Link
                href={`/order/${encodeURIComponent(pendingOrder.orderCode)}`}
                className={styles.optionCard}
              >
                <span className={styles.optionTitle}>View active order</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className={styles.form}>
            <fieldset
              className={styles.fieldset}
              disabled={isBusy || pendingUnconfirmed}
            >
              <legend className={styles.legend}>
                Choose a supported payment method
              </legend>

              <label
                className={[
                  styles.optionCard,
                  selectedMethod === "online" ? styles.optionCardSelected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={selectedMethod === "online"}
                  onChange={() => onSelectMethod("online")}
                  className={styles.radioInput}
                />
                <CreditCard
                  size={20}
                  className={styles.optionIcon}
                  aria-hidden="true"
                />
                <span className={styles.optionText}>
                  <span className={styles.optionTitle}>Online payment</span>
                  <span className={styles.optionHint}>
                    Pay online via secure checkout before printing starts.
                  </span>
                </span>
              </label>

              <label
                className={[
                  styles.optionCard,
                  selectedMethod === "cash" ? styles.optionCardSelected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash"
                  checked={selectedMethod === "cash"}
                  onChange={() => onSelectMethod("cash")}
                  className={styles.radioInput}
                />
                <Banknote
                  size={20}
                  className={styles.optionIcon}
                  aria-hidden="true"
                />
                <span className={styles.optionText}>
                  <span className={styles.optionTitle}>Pay at Shop</span>
                  <span className={styles.optionHint}>
                    Pay using Cash or UPI when collecting your prints.
                  </span>
                </span>
              </label>
            </fieldset>

            {unavailableReason && (
              <div role="status" className={styles.alertWarning}>
                {unavailableReason}
              </div>
            )}

            {quoteNotice && (
              <div role="alert" className={styles.alertWarning}>
                {quoteNotice}
              </div>
            )}

            {isReconciling && (
              <div role="status" className={styles.statusBox}>
                <p className={styles.statusText}>Checking order status…</p>
              </div>
            )}

            {pendingUnconfirmed && !isReconciling && (
              <div role="alert" className={styles.alertWarning}>
                Your previous order attempt may still be processing. Check order
                status before submitting again so you are not charged twice.
              </div>
            )}

            {errorMessage && (
              <div role="alert" className={styles.alertError}>
                <p className={styles.errorText}>{errorMessage}</p>
                {quoteValid && selectedMethod && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isBusy}
                    onClick={onConfirmOrder}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>Retry submission</span>
                  </Button>
                )}
              </div>
            )}

            {pendingUnconfirmed && (
              <Button
                type="button"
                variant="secondary"
                fullWidth
                loading={isReconciling}
                disabled={isReconciling}
                onClick={onCheckPaymentStatus}
              >
                {isReconciling
                  ? "Checking order status…"
                  : "Check order status"}
              </Button>
            )}

            {onBackToPrintSettings && (
              <div className={styles.backRow}>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isBusy}
                  onClick={onBackToPrintSettings}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Back to Print Settings</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {!pendingOrder && !pendingUnconfirmed && (
        <div className={styles.stickyWrap}>
          <StickyCheckoutBar
            priceLabel="Total payable"
            priceDisplay={totalDisplay}
            actionLabel={getPaymentPrimaryActionLabel(
              selectedMethod,
              isSubmitting
            )}
            disabled={!canConfirm}
            loading={isSubmitting}
            onAction={onConfirmOrder}
          />
        </div>
      )}
    </div>
  );
}
