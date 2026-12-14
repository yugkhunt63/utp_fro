"use client";

import type { ComponentType } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Printer,
  XCircle,
} from "lucide-react";
import type {
  CustomerOrderDetails,
  OrderLifecycleStatus,
  OrderPaymentStatus,
  StatusBadgeVariant,
} from "@/types";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import styles from "./OrderTracker.module.css";

const ORDER_STAGES: Array<{
  key: Extract<
    OrderLifecycleStatus,
    "queued" | "printing" | "printed" | "collected"
  >;
  label: string;
}> = [
  { key: "queued", label: "Queued" },
  { key: "printing", label: "Printing" },
  { key: "printed", label: "Printed" },
  { key: "collected", label: "Collected" },
];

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
      return { variant: "success", icon: CreditCard };
    case "cash_pending":
    case "pending":
      return { variant: "warning", icon: Banknote };
    case "failed":
      return { variant: "danger", icon: AlertCircle };
    case "refunded":
    default:
      return { variant: "neutral", icon: Banknote };
  }
}

export interface OrderTrackerProps {
  order: CustomerOrderDetails;
}

export function OrderTracker({ order }: OrderTrackerProps) {
  const activeStageIndex = ORDER_STAGES.findIndex(
    (stage) => stage.key === order.orderStatus
  );
  const isTerminalProblem =
    order.orderStatus === "failed" || order.orderStatus === "cancelled";

  const orderStatusBadge = getOrderStatusPresentation(order.orderStatus);
  const paymentStatusBadge = getPaymentStatusPresentation(order.paymentStatus);

  return (
    <Card as="section" aria-labelledby="order-progress-heading">
      <div className={styles.wrapper}>
        <div className={styles.header}>
          <h2 id="order-progress-heading" className={styles.title}>
            Print &amp; payment status
          </h2>
          <div className={styles.badges}>
            <StatusBadge
              label={order.orderStatusLabel}
              variant={orderStatusBadge.variant}
              icon={orderStatusBadge.icon}
            />
            <StatusBadge
              label={order.paymentStatusLabel}
              variant={paymentStatusBadge.variant}
              icon={paymentStatusBadge.icon}
            />
          </div>
        </div>

        {isTerminalProblem && (
          <div role="alert" className={styles.alertBox}>
            <p className={styles.alertText}>
              {order.orderStatus === "failed"
                ? `Printing failed${order.statusMessage ? `: ${order.statusMessage}` : "."}`
                : `Order cancelled${order.statusMessage ? `: ${order.statusMessage}` : "."}`}
            </p>
          </div>
        )}

        <ol aria-label="Order progress stages" className={styles.steps}>
          {ORDER_STAGES.map((stage, index) => {
            const isCurrent = !isTerminalProblem && index === activeStageIndex;
            const isCompleted =
              !isTerminalProblem &&
              activeStageIndex !== -1 &&
              index < activeStageIndex;

            const stepClasses = [
              styles.step,
              isCurrent ? styles.stepCurrent : "",
              isCompleted ? styles.stepCompleted : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <li
                key={stage.key}
                aria-current={isCurrent ? "step" : undefined}
                className={stepClasses}
              >
                <span className={styles.stepLabel}>{stage.label}</span>
                <span className={styles.stepState}>
                  {isCurrent
                    ? "Current stage"
                    : isCompleted
                      ? "Completed"
                      : "Pending"}
                </span>
              </li>
            );
          })}
        </ol>

        <dl className={styles.detailsGrid}>
          <div>
            <dt className={styles.detailLabel}>Selected pages</dt>
            <dd className={`${styles.detailValue} utp-tabular`}>
              {order.selectedPages}
            </dd>
          </div>
          <div>
            <dt className={styles.detailLabel}>Copies</dt>
            <dd className={`${styles.detailValue} utp-tabular`}>
              {order.copies}
            </dd>
          </div>
          <div>
            <dt className={styles.detailLabel}>Payment</dt>
            <dd className={styles.detailValue}>{order.paymentStatusLabel}</dd>
          </div>
          {order.balanceDue && order.balanceDueFormatted && (
            <div>
              <dt className={styles.detailLabel}>Balance due</dt>
              <dd className={`${styles.detailValue} utp-tabular`}>
                {order.balanceDueFormatted}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </Card>
  );
}
