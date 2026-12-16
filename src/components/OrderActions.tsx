"use client";

import { useId } from "react";
import { Printer, RotateCcw, XCircle } from "lucide-react";
import type { PrintColorMode, ShopOrder, ShopPrinter } from "@/types";
import { Button } from "./Button";
import styles from "./OrderActions.module.css";

export type OrderActionKind = "print" | "retry_print" | "cancel";

export interface OpenOrderAction {
  orderId: string;
  kind: OrderActionKind;
  printerId: string;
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
}: OrderActionsProps) {
  const printerSelectId = useId();
  const isOpen = activeAction?.orderId === order.id;
  const isPending = pendingOrderId === order.id;

  const hasAnyAction =
    order.canPrint ||
    order.canRetryPrint ||
    order.canCancel;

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
      {!isOpen && hasAnyAction && (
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
