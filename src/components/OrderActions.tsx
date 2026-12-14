"use client";

import { useId } from "react";
import { CheckCircle2, Printer, RotateCcw, XCircle } from "lucide-react";
import type { PrintColorMode, ShopOrder, ShopPrinter } from "@/types";
import { Button } from "./Button";
import { TextField } from "./TextField";
import styles from "./OrderActions.module.css";

export type OrderActionKind = "print" | "retry_print" | "cancel" | "collect";

export interface OpenOrderAction {
  orderId: string;
  kind: OrderActionKind;
  printerId: string;
  pickupCode: string;
  cashConfirmed: boolean;
  validationError?: string;
}

export interface OrderActionFeedback {
  tone: "error" | "info";
  message: string;
}

export interface OrderActionsProps {
  order: ShopOrder;
  printers: ShopPrinter[];
  activeAction: OpenOrderAction | null;
  pendingOrderId: string | null;
  feedback: OrderActionFeedback | null;
  onOpenAction: (order: ShopOrder, kind: OrderActionKind) => void;
  onCloseAction: () => void;
  onUpdateAction: (patch: Partial<OpenOrderAction>) => void;
  onSubmitPrint: (
    order: ShopOrder,
    printerId: string,
    isRetry: boolean
  ) => Promise<void>;
  onSubmitCancel: (order: ShopOrder) => Promise<void>;
  onSubmitCollect: (
    order: ShopOrder,
    pickupCode: string,
    cashConfirmed: boolean
  ) => Promise<void>;
}

export function getCompatiblePrinters(
  printers: ShopPrinter[],
  printType: PrintColorMode
): { compatible: ShopPrinter[]; unavailableReason: string | null } {
  if (printers.length === 0) {
    return {
      compatible: [],
      unavailableReason: "No printers are configured for this shop yet.",
    };
  }

  const enabled = printers.filter((printer) => printer.enabled);
  if (enabled.length === 0) {
    return {
      compatible: [],
      unavailableReason:
        "All configured printers are disabled. Enable a printer in Settings to print.",
    };
  }

  const compatible = enabled.filter((printer) =>
    printType === "color" ? printer.supportsColor : printer.supportsBw
  );

  if (compatible.length === 0) {
    return {
      compatible: [],
      unavailableReason:
        printType === "color"
          ? "No enabled printer supports colour printing."
          : "No enabled printer supports black and white printing.",
    };
  }

  return { compatible, unavailableReason: null };
}

export function OrderActions({
  order,
  printers,
  activeAction,
  pendingOrderId,
  feedback,
  onOpenAction,
  onCloseAction,
  onUpdateAction,
  onSubmitPrint,
  onSubmitCancel,
  onSubmitCollect,
}: OrderActionsProps) {
  const printerSelectId = useId();
  const isOpen = activeAction?.orderId === order.id;
  const isPending = pendingOrderId === order.id;

  const hasAnyAction =
    order.canPrint ||
    order.canRetryPrint ||
    order.canCancel ||
    order.canCollect;

  const { compatible, unavailableReason } = getCompatiblePrinters(
    printers,
    order.printType
  );

  const selectedPrinterId =
    isOpen && compatible.some((p) => p.id === activeAction.printerId)
      ? activeAction.printerId
      : (compatible[0]?.id ?? "");

  return (
    <div className={styles.container}>
      {!isOpen && (
        <div className={styles.buttonRow}>
          {order.canPrint && (
            <Button
              type="button"
              variant="primary"
              disabled={isPending}
              onClick={() => onOpenAction(order, "print")}
            >
              <Printer size={16} aria-hidden="true" />
              Print
            </Button>
          )}

          {order.canRetryPrint && (
            <Button
              type="button"
              variant="primary"
              disabled={isPending}
              onClick={() => onOpenAction(order, "retry_print")}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Retry print
            </Button>
          )}

          {order.canCancel && (
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={() => onOpenAction(order, "cancel")}
            >
              <XCircle size={16} aria-hidden="true" />
              Cancel
            </Button>
          )}

          {order.canCollect && (
            <Button
              type="button"
              variant="primary"
              disabled={isPending}
              onClick={() => onOpenAction(order, "collect")}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              Collected
            </Button>
          )}

          {!hasAnyAction && (
            <span className={styles.noActions}>No actions available</span>
          )}
        </div>
      )}

      {isOpen &&
        (activeAction.kind === "print" ||
          activeAction.kind === "retry_print") && (
          <div className={styles.panel}>
            <p className={styles.panelTitle}>
              {activeAction.kind === "retry_print"
                ? `Retry print for ${order.token}`
                : `Print order ${order.token}`}
            </p>

            {compatible.length === 0 ? (
              <p className={styles.reasonText}>{unavailableReason}</p>
            ) : (
              <div className={styles.fieldGroup}>
                <label htmlFor={printerSelectId} className={styles.label}>
                  Select compatible printer
                </label>
                <select
                  id={printerSelectId}
                  value={selectedPrinterId}
                  disabled={isPending}
                  onChange={(event) =>
                    onUpdateAction({
                      printerId: event.target.value,
                      validationError: undefined,
                    })
                  }
                  className={styles.select}
                >
                  {compatible.map((printer) => (
                    <option key={printer.id} value={printer.id}>
                      {printer.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeAction.validationError && (
              <p role="alert" className={styles.errorText}>
                {activeAction.validationError}
              </p>
            )}

            <div className={styles.buttonRow}>
              <Button
                type="button"
                variant="primary"
                loading={isPending}
                disabled={compatible.length === 0 || !selectedPrinterId || isPending}
                onClick={() =>
                  void onSubmitPrint(
                    order,
                    selectedPrinterId,
                    activeAction.kind === "retry_print"
                  )
                }
              >
                {isPending
                  ? "Sending…"
                  : activeAction.kind === "retry_print"
                    ? "Confirm retry"
                    : "Start print"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={onCloseAction}
              >
                Close
              </Button>
            </div>
          </div>
        )}

      {isOpen && activeAction.kind === "cancel" && (
        <div className={styles.panel}>
          <p className={styles.panelTitle}>
            Cancel order {order.token}?
          </p>
          <p className={styles.reasonText}>
            Cancellation is only allowed before printing starts.
          </p>
          <div className={styles.buttonRow}>
            <Button
              type="button"
              variant="primary"
              loading={isPending}
              disabled={isPending}
              onClick={() => void onSubmitCancel(order)}
            >
              {isPending ? "Cancelling…" : "Confirm cancel"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={onCloseAction}
            >
              Keep order
            </Button>
          </div>
        </div>
      )}

      {isOpen && activeAction.kind === "collect" && (
        <div className={styles.panel}>
          <p className={styles.panelTitle}>
            Complete pickup for {order.token}
          </p>

          <TextField
            label="Pickup code"
            type="text"
            name={`pickupCode-${order.id}`}
            autoComplete="off"
            required
            disabled={isPending}
            value={activeAction.pickupCode}
            onChange={(event) =>
              onUpdateAction({
                pickupCode: event.target.value,
                validationError: undefined,
              })
            }
          />

          {order.cashDue && (
            <div className={styles.cashBox}>
              <p className={styles.cashAmount}>
                {order.cashDueAmount
                  ? `Cash due: ${order.cashDueAmount}`
                  : "Cash payment due — confirm receipt before collecting."}
              </p>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={activeAction.cashConfirmed}
                  disabled={isPending}
                  onChange={(event) =>
                    onUpdateAction({
                      cashConfirmed: event.target.checked,
                      validationError: undefined,
                    })
                  }
                  className={styles.checkbox}
                />
                <span>Cash received from customer</span>
              </label>
            </div>
          )}

          {activeAction.validationError && (
            <p role="alert" className={styles.errorText}>
              {activeAction.validationError}
            </p>
          )}

          <div className={styles.buttonRow}>
            <Button
              type="button"
              variant="primary"
              loading={isPending}
              disabled={isPending}
              onClick={() =>
                void onSubmitCollect(
                  order,
                  activeAction.pickupCode,
                  activeAction.cashConfirmed
                )
              }
            >
              {isPending ? "Confirming…" : "Confirm collected"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={onCloseAction}
            >
              Close
            </Button>
          </div>
        </div>
      )}

      {feedback && (
        <p
          role={feedback.tone === "error" ? "alert" : "status"}
          className={
            feedback.tone === "error" ? styles.errorText : styles.infoText
          }
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}
