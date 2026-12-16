"use client";

import type { ComponentType } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Printer,
  XCircle,
} from "lucide-react";
import type {
  OrderLifecycleStatus,
  OrderPaymentStatus,
  ShopOrder,
  ShopPrinter,
  StatusBadgeVariant,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import {
  OrderActions,
  type OpenOrderAction,
  type OrderActionFeedback,
  type OrderActionKind,
} from "./OrderActions";
import { StatusBadge } from "./StatusBadge";
import styles from "./OrdersTable.module.css";

export interface OrdersTableProps {
  orders: ShopOrder[];
  printers: ShopPrinter[];
  activeAction: OpenOrderAction | null;
  pendingOrderId: string | null;
  feedbackByOrderId: Record<string, OrderActionFeedback | undefined>;
  onOpenAction: (order: ShopOrder, kind: OrderActionKind) => void;
  onCloseAction: () => void;
  onUpdateAction: (patch: Partial<OpenOrderAction>) => void;
  onSubmitPrint: (
    order: ShopOrder,
    printerId: string,
    isRetry: boolean
  ) => Promise<void>;
  onSubmitCancel: (order: ShopOrder) => Promise<void>;
  selectedOrderId?: string | null;
  onSelectOrder?: (order: ShopOrder) => void;
  actionsMode?: "full" | "compact";
}

export function getOrderStatusIcon(
  status: OrderLifecycleStatus
): ComponentType<{ size?: number; className?: string }> {
  switch (status) {
    case "queued":
      return Clock;
    case "printing":
      return Printer;
    case "printed":
    case "collected":
      return CheckCircle2;
    case "failed":
      return AlertCircle;
    case "cancelled":
    default:
      return XCircle;
  }
}

export function getPaymentStatusIcon(
  status: OrderPaymentStatus
): ComponentType<{ size?: number; className?: string }> {
  switch (status) {
    case "paid":
      return CreditCard;
    case "cash_pending":
    case "pending":
      return Banknote;
    case "failed":
    case "refunded":
    default:
      return AlertCircle;
  }
}

export function getOrderStatusVariant(
  status: OrderLifecycleStatus
): StatusBadgeVariant {
  switch (status) {
    case "queued":
      return "neutral";
    case "printing":
      return "info";
    case "printed":
    case "collected":
      return "success";
    case "failed":
    case "cancelled":
      return "danger";
    default:
      return "neutral";
  }
}

export function getPaymentStatusVariant(
  status: OrderPaymentStatus
): StatusBadgeVariant {
  switch (status) {
    case "paid":
      return "success";
    case "cash_pending":
    case "pending":
      return "warning";
    case "failed":
      return "danger";
    case "refunded":
    default:
      return "neutral";
  }
}

export function getCustomerDisplayName(customerName?: string | null): string {
  const trimmed = customerName?.trim();
  return trimmed ? trimmed : "Guest";
}

export function getPrintTypeDisplay(order: ShopOrder): string {
  if (order.printTypeLabel?.trim()) {
    return order.printTypeLabel;
  }
  return order.printType === "color" ? "Colour" : "Black & white";
}

export function OrdersTable({
  orders,
  printers,
  activeAction,
  pendingOrderId,
  feedbackByOrderId,
  onOpenAction,
  onCloseAction,
  onUpdateAction,
  onSubmitPrint,
  onSubmitCancel,
  selectedOrderId,
  onSelectOrder,
  actionsMode = "full",
}: OrdersTableProps) {
  const renderActions = (order: ShopOrder) => {
    if (actionsMode === "compact") {
      const canTriggerPrint =
        (order.canPrint || order.canRetryPrint) &&
        order.paymentStatus !== "failed" &&
        order.paymentStatus !== "refunded";
      const isPending = pendingOrderId === order.id;
      const isPrintPanelOpen =
        activeAction?.orderId === order.id &&
        (activeAction.kind === "print" || activeAction.kind === "retry_print");
      const feedback = feedbackByOrderId[order.id] ?? null;

      return (
        <div className={styles.actionsCell}>
          <div className={styles.compactActionsRow}>
            {onSelectOrder && (
              <Button
                type="button"
                variant="secondary"
                aria-pressed={selectedOrderId === order.id}
                onClick={() => onSelectOrder(order)}
                className={styles.compactActionButton}
              >
                <Eye size={15} aria-hidden="true" />
                <span>Details</span>
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              disabled={!canTriggerPrint || isPending}
              onClick={() =>
                onOpenAction(order, order.canRetryPrint ? "retry_print" : "print")
              }
              className={styles.compactActionButton}
            >
              <Printer size={15} aria-hidden="true" />
              <span>Print</span>
            </Button>
          </div>

          {isPrintPanelOpen && (
            <OrderActions
              order={order}
              printers={printers}
              activeAction={activeAction}
              pendingOrderId={pendingOrderId}
              feedback={feedback}
              onOpenAction={onOpenAction}
              onCloseAction={onCloseAction}
              onUpdateAction={onUpdateAction}
              onSubmitPrint={onSubmitPrint}
              onSubmitCancel={onSubmitCancel}
            />
          )}

          {!isPrintPanelOpen && feedback && (
            <p
              role={feedback.tone === "error" ? "alert" : "status"}
              className={
                feedback.tone === "error"
                  ? styles.feedbackError
                  : styles.feedbackInfo
              }
            >
              {feedback.message}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className={styles.actionsCell}>
        {onSelectOrder && (
          <Button
            type="button"
            variant="secondary"
            aria-pressed={selectedOrderId === order.id}
            onClick={() => onSelectOrder(order)}
          >
            <Eye size={15} aria-hidden="true" />
            Details
          </Button>
        )}
        <OrderActions
          order={order}
          printers={printers}
          activeAction={activeAction}
          pendingOrderId={pendingOrderId}
          feedback={feedbackByOrderId[order.id] ?? null}
          onOpenAction={onOpenAction}
          onCloseAction={onCloseAction}
          onUpdateAction={onUpdateAction}
          onSubmitPrint={onSubmitPrint}
          onSubmitCancel={onSubmitCancel}
        />
      </div>
    );
  };

  return (
    <>
      {/* Mobile-first card list */}
      <div className={styles.mobileList}>
        {orders.map((order) => (
          <Card key={order.id} as="article">
            <div className={styles.cardHeader}>
              <span className={`${styles.token} utp-tabular`}>
                Token {order.token}
              </span>
              <div className={styles.badgeGroup}>
                <StatusBadge
                  label={order.orderStatusLabel}
                  variant={getOrderStatusVariant(order.orderStatus)}
                  icon={getOrderStatusIcon(order.orderStatus)}
                />
                <StatusBadge
                  label={order.paymentStatusLabel}
                  variant={getPaymentStatusVariant(order.paymentStatus)}
                  icon={getPaymentStatusIcon(order.paymentStatus)}
                />
              </div>
            </div>

            <dl className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <dt className={styles.metaLabel}>Customer</dt>
                <dd className={styles.metaValue}>
                  {getCustomerDisplayName(order.customerName)}
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt className={styles.metaLabel}>File type</dt>
                <dd className={styles.metaValue}>{order.fileType}</dd>
              </div>
              <div className={styles.metaItem}>
                <dt className={styles.metaLabel}>Print type</dt>
                <dd className={styles.metaValue}>
                  {getPrintTypeDisplay(order)}
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt className={styles.metaLabel}>Selected pages</dt>
                <dd className={styles.metaValue}>{order.selectedPages}</dd>
              </div>
            </dl>

            {order.printerName && (
              <p className={styles.printerNote}>Printer: {order.printerName}</p>
            )}

            {renderActions(order)}
          </Card>
        ))}
      </div>

      {/* Desktop table */}
      <div className={styles.desktopWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Customer</th>
              <th scope="col">File type</th>
              <th scope="col">Print type</th>
              <th scope="col">Pages</th>
              <th scope="col">Payment</th>
              <th scope="col">Order status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <span className={`${styles.token} utp-tabular`}>
                    {order.token}
                  </span>
                  {order.printerName && (
                    <p className={styles.printerNote}>{order.printerName}</p>
                  )}
                </td>
                <td>{getCustomerDisplayName(order.customerName)}</td>
                <td>{order.fileType}</td>
                <td>{getPrintTypeDisplay(order)}</td>
                <td className="utp-tabular">{order.selectedPages}</td>
                <td>
                  <StatusBadge
                    label={order.paymentStatusLabel}
                    variant={getPaymentStatusVariant(order.paymentStatus)}
                    icon={getPaymentStatusIcon(order.paymentStatus)}
                  />
                </td>
                <td>
                  <StatusBadge
                    label={order.orderStatusLabel}
                    variant={getOrderStatusVariant(order.orderStatus)}
                    icon={getOrderStatusIcon(order.orderStatus)}
                  />
                </td>
                <td>{renderActions(order)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
