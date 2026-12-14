"use client";

import { useId, useMemo, useState } from "react";
import { Eye, History, RotateCcw } from "lucide-react";
import type { OrderLifecycleStatus, ShopOrder } from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import {
  getCustomerDisplayName,
  getOrderStatusIcon,
  getOrderStatusVariant,
  getPaymentStatusIcon,
  getPaymentStatusVariant,
  getPrintTypeDisplay,
} from "./OrdersTable";
import { StatusBadge } from "./StatusBadge";
import { TextField } from "./TextField";
import styles from "./OrderHistoryPanel.module.css";

export interface OrderHistoryPanelProps {
  loading: boolean;
  error: string | null;
  orders: ShopOrder[];
  selectedOrderId?: string | null;
  onRetryLoad: () => void;
  onSelectOrder: (order: ShopOrder) => void;
}

const HISTORY_FILTER_OPTIONS: Array<{
  value: "all" | Extract<OrderLifecycleStatus, "collected" | "cancelled" | "failed">;
  label: string;
}> = [
  { value: "all", label: "All completed" },
  { value: "collected", label: "Collected" },
  { value: "cancelled", label: "Cancelled" },
  { value: "failed", label: "Failed" },
];

export function OrderHistoryPanel({
  loading,
  error,
  orders,
  selectedOrderId,
  onRetryLoad,
  onSelectOrder,
}: OrderHistoryPanelProps) {
  const filterId = useId();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | Extract<OrderLifecycleStatus, "collected" | "cancelled" | "failed">
  >("all");

  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.orderStatus !== statusFilter) {
        return false;
      }
      if (!normalizedSearch) return true;
      return (
        order.token.toLowerCase().includes(normalizedSearch) ||
        getCustomerDisplayName(order.customerName)
          .toLowerCase()
          .includes(normalizedSearch)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const hasFilters = searchQuery.trim().length > 0 || statusFilter !== "all";

  return (
    <Card as="section" aria-labelledby="order-history-heading">
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <History size={20} className={styles.titleIcon} aria-hidden="true" />
          <h2 id="order-history-heading" className={styles.title}>
            Order history
          </h2>
        </div>

        <Button
          type="button"
          variant="secondary"
          disabled={loading}
          onClick={onRetryLoad}
        >
          <RotateCcw size={15} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <div className={styles.controls}>
        <TextField
          label="Search history by token or customer"
          type="text"
          name="historySearch"
          placeholder="Token or customer name"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />

        <div className={styles.selectGroup}>
          <label htmlFor={filterId} className={styles.selectLabel}>
            Status
          </label>
          <select
            id={filterId}
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as
                  | "all"
                  | Extract<
                      OrderLifecycleStatus,
                      "collected" | "cancelled" | "failed"
                    >
              )
            }
            className={styles.select}
          >
            {HISTORY_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          variant="secondary"
          disabled={!hasFilters}
          onClick={() => {
            setSearchQuery("");
            setStatusFilter("all");
          }}
        >
          Clear
        </Button>
      </div>

      {loading && <p className={styles.mutedText}>Loading order history…</p>}

      {!loading && error && (
        <div className={styles.stateBox}>
          <p role="alert" className={styles.errorText}>
            {error}
          </p>
          <Button type="button" variant="secondary" onClick={onRetryLoad}>
            <RotateCcw size={15} aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <p className={styles.mutedText}>
          No completed or cancelled orders in history yet.
        </p>
      )}

      {!loading && !error && orders.length > 0 && filteredOrders.length === 0 && (
        <div className={styles.stateBox}>
          <p className={styles.mutedText}>
            No historical orders match your current search or filter.
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
          >
            Clear filters
          </Button>
        </div>
      )}

      {!loading && !error && filteredOrders.length > 0 && (
        <>
          <div className={styles.mobileList}>
            {filteredOrders.map((order) => (
              <div key={order.id} className={styles.mobileCard}>
                <div className={styles.cardTop}>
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
                  <div>
                    <dt className={styles.metaLabel}>Customer</dt>
                    <dd className={styles.metaValue}>
                      {getCustomerDisplayName(order.customerName)}
                    </dd>
                  </div>
                  <div>
                    <dt className={styles.metaLabel}>Print</dt>
                    <dd className={styles.metaValue}>
                      {getPrintTypeDisplay(order)} · {order.selectedPages}
                    </dd>
                  </div>
                  {order.formattedTotal && (
                    <div>
                      <dt className={styles.metaLabel}>Total</dt>
                      <dd className={`${styles.metaValue} utp-tabular`}>
                        {order.formattedTotal}
                      </dd>
                    </div>
                  )}
                  {order.completedAt && (
                    <div>
                      <dt className={styles.metaLabel}>Completed</dt>
                      <dd className={styles.metaValue}>{order.completedAt}</dd>
                    </div>
                  )}
                </dl>

                <Button
                  type="button"
                  variant="secondary"
                  aria-pressed={selectedOrderId === order.id}
                  onClick={() => onSelectOrder(order)}
                >
                  <Eye size={15} aria-hidden="true" />
                  View details
                </Button>
              </div>
            ))}
          </div>

          <div className={styles.desktopWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Token</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Print details</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Order status</th>
                  <th scope="col">Total</th>
                  <th scope="col">Completed</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td className={`${styles.token} utp-tabular`}>
                      {order.token}
                    </td>
                    <td>{getCustomerDisplayName(order.customerName)}</td>
                    <td>
                      {getPrintTypeDisplay(order)} · {order.selectedPages}
                    </td>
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
                    <td className="utp-tabular">
                      {order.formattedTotal || "—"}
                    </td>
                    <td>{order.completedAt || "—"}</td>
                    <td>
                      <Button
                        type="button"
                        variant="secondary"
                        aria-pressed={selectedOrderId === order.id}
                        onClick={() => onSelectOrder(order)}
                      >
                        <Eye size={15} aria-hidden="true" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
