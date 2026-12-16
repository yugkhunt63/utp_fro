"use client";

import type { ComponentType } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Inbox,
  Printer,
  XCircle,
} from "lucide-react";
import type {
  OrderLifecycleStatus,
  OrderPaymentStatus,
  ShopOrder,
  StatusBadgeVariant,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import styles from "./DashboardQueuePreview.module.css";

function getQueueStatusBadge(
  status: OrderLifecycleStatus,
  label: string
): {
  label: string;
  variant: StatusBadgeVariant;
  icon: ComponentType<{ size?: number; className?: string }>;
} {
  const normalizedLabel = label.trim().toLowerCase();
  if (status === "accepted" || normalizedLabel === "accepted") {
    return { label: label || "Accepted", variant: "info", icon: CheckCircle2 };
  }
  switch (status) {
    case "queued":
      return {
        label: label || "Pending",
        variant: "warning",
        icon: Clock,
      };
    case "printing":
      return {
        label: label || "Printing",
        variant: "info",
        icon: Printer,
      };
    case "printed":
      return {
        label: label || "Ready",
        variant: "success",
        icon: CheckCircle2,
      };
    case "collected":
      return {
        label: label || "Completed",
        variant: "success",
        icon: CheckCircle2,
      };
    case "failed":
      return {
        label: label || "Failed",
        variant: "danger",
        icon: AlertCircle,
      };
    case "cancelled":
    default:
      return {
        label: label || "Cancelled",
        variant: "danger",
        icon: XCircle,
      };
  }
}

function getPaymentBadge(
  status: OrderPaymentStatus,
  label: string
): {
  label: string;
  variant: StatusBadgeVariant;
  icon: ComponentType<{ size?: number; className?: string }>;
} {
  switch (status) {
    case "paid":
      return { label: label || "Paid", variant: "success", icon: CreditCard };
    case "cash_pending":
    case "pending":
      return { label: label || "Pending", variant: "warning", icon: Banknote };
    case "failed":
    case "refunded":
    default:
      return { label: label || "Failed", variant: "danger", icon: AlertCircle };
  }
}

function formatPrintConfig(order: ShopOrder): string {
  const parts: string[] = [];
  if (order.paperSize) parts.push(order.paperSize);
  parts.push(
    order.printTypeLabel ||
      (order.printType === "color" ? "Colour" : "Black & White")
  );
  if (order.sides) {
    parts.push(order.sides === "double" ? "Double-sided" : "Single-sided");
  }
  if (order.selectedPages) parts.push(`Pages: ${order.selectedPages}`);
  return parts.join(" · ");
}

function formatPaymentMethod(order: ShopOrder): string {
  if (order.paymentMethodLabel) return order.paymentMethodLabel;
  if (order.paymentMethod === "online") return "Online Payment";
  if (order.paymentMethod === "upi") return "UPI";
  if (order.paymentMethod === "cash") return "Pay at Shop";
  return order.cashDue ? "Pay at Shop" : "Online / Counter";
}

export interface DashboardQueuePreviewProps {
  orders: ShopOrder[];
  loading?: boolean;
  onOpenFullQueue: () => void;
  onViewOrder: (order: ShopOrder) => void;
}

export function DashboardQueuePreview({
  orders,
  loading = false,
  onOpenFullQueue,
  onViewOrder,
}: DashboardQueuePreviewProps) {
  const visibleOrders = orders.slice(0, 5);

  return (
    <Card as="section" aria-labelledby="overview-queue-heading">
      <div className={styles.header}>
        <div>
          <h2 id="overview-queue-heading" className={styles.title}>
            Live print queue preview
          </h2>
          <p className={styles.subtitle}>
            Active print jobs ordered by incoming queue priority
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={onOpenFullQueue}>
          Open Print Queue
        </Button>
      </div>

      {loading ? (
        <div aria-hidden="true">
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className={styles.emptyState}>
          <Inbox size={26} className={styles.emptyIcon} aria-hidden="true" />
          <p className={styles.emptyText}>
            No active orders in the print queue right now.
          </p>
        </div>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Document</th>
                  <th>Print config</th>
                  <th>Copies</th>
                  <th>Amount</th>
                  <th>Payment method</th>
                  <th>Payment status</th>
                  <th>Order status</th>
                  <th>Order time</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => {
                  const statusInfo = getQueueStatusBadge(
                    order.orderStatus,
                    order.orderStatusLabel
                  );
                  const paymentInfo = getPaymentBadge(
                    order.paymentStatus,
                    order.paymentStatusLabel
                  );
                  return (
                    <tr key={order.id}>
                      <td className="utp-tabular">
                        <strong>{order.token}</strong>
                      </td>
                      <td>{order.fileName?.trim() || order.fileType}</td>
                      <td>{formatPrintConfig(order)}</td>
                      <td className="utp-tabular">{order.copies ?? 1}</td>
                      <td className="utp-tabular">
                        {order.formattedTotal || order.cashDueAmount || "—"}
                      </td>
                      <td>{formatPaymentMethod(order)}</td>
                      <td>
                        <StatusBadge
                          label={paymentInfo.label}
                          variant={paymentInfo.variant}
                          icon={paymentInfo.icon}
                        />
                      </td>
                      <td>
                        <StatusBadge
                          label={statusInfo.label}
                          variant={statusInfo.variant}
                          icon={statusInfo.icon}
                        />
                      </td>
                      <td className="utp-tabular">{order.createdAt || "—"}</td>
                      <td>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => onViewOrder(order)}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>View Order</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={styles.mobileList}>
            {visibleOrders.map((order) => {
              const statusInfo = getQueueStatusBadge(
                order.orderStatus,
                order.orderStatusLabel
              );
              const paymentInfo = getPaymentBadge(
                order.paymentStatus,
                order.paymentStatusLabel
              );
              return (
                <article key={order.id} className={styles.mobileCard}>
                  <div className={styles.mobileTop}>
                    <span className={styles.token}>{order.token}</span>
                    <span className={styles.metaText}>
                      {order.createdAt || "—"}
                    </span>
                  </div>
                  <p className={styles.docName}>
                    {order.fileName?.trim() || order.fileType}
                  </p>
                  <p className={styles.metaText}>
                    {formatPrintConfig(order)} · Copies: {order.copies ?? 1} ·{" "}
                    {formatPaymentMethod(order)}
                  </p>
                  <div className={styles.badgesRow}>
                    <StatusBadge
                      label={statusInfo.label}
                      variant={statusInfo.variant}
                      icon={statusInfo.icon}
                    />
                    <StatusBadge
                      label={paymentInfo.label}
                      variant={paymentInfo.variant}
                      icon={paymentInfo.icon}
                    />
                  </div>
                  <div className={styles.mobileBottom}>
                    <span className={styles.amount}>
                      {order.formattedTotal || order.cashDueAmount || "—"}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => onViewOrder(order)}
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>View Order</span>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </Card>
  );
}
