"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Banknote, CheckCircle2, Clock, Printer, RefreshCw } from "lucide-react";
import {
  cancelShopOrder,
  clearDevPreviewSession,
  collectShopOrder,
  fetchOrdersDashboard,
  getDevMockDashboardDataset,
  isDevPreviewSessionActive,
  isDevUiPreviewAllowed,
  retryOrderPrint,
  startOrderPrint,
} from "@/lib/shopkeeperApi";
import type {
  CollectOrderPayload,
  FetchOrdersResult,
  OrderActionResult,
  OrderLifecycleStatus,
  OrdersSummary,
  ShopOrder,
  ShopPrinter,
} from "@/types";
import { AdminShell } from "./AdminShell";
import { Button } from "./Button";
import { Card } from "./Card";
import {
  getCompatiblePrinters,
  type OpenOrderAction,
  type OrderActionFeedback,
  type OrderActionKind,
} from "./OrderActions";
import { OrdersTable } from "./OrdersTable";
import { TextField } from "./TextField";
import styles from "./OrdersDashboard.module.css";

const POLL_INTERVAL_MS = 5000;

const STATUS_FILTER_OPTIONS: Array<{
  value: "all" | OrderLifecycleStatus;
  label: string;
}> = [
  { value: "all", label: "All statuses" },
  { value: "queued", label: "Queued" },
  { value: "printing", label: "Printing" },
  { value: "printed", label: "Printed" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "collected", label: "Collected" },
];

export interface OrdersDashboardProps {
  loadDashboard?: () => Promise<FetchOrdersResult>;
  onStartPrint?: (
    orderId: string,
    printerId: string
  ) => Promise<OrderActionResult>;
  onRetryPrint?: (
    orderId: string,
    printerId: string
  ) => Promise<OrderActionResult>;
  onCancelOrder?: (orderId: string) => Promise<OrderActionResult>;
  onCollectOrder?: (
    orderId: string,
    payload: CollectOrderPayload
  ) => Promise<OrderActionResult>;
}

function computeSummary(
  orders: ShopOrder[],
  apiSummary?: OrdersSummary
): OrdersSummary {
  if (apiSummary) {
    return apiSummary;
  }

  return orders.reduce<OrdersSummary>(
    (acc, order) => {
      if (order.orderStatus === "queued") acc.queued += 1;
      if (order.orderStatus === "printing") acc.printing += 1;
      if (order.orderStatus === "printed") acc.printed += 1;
      if (order.cashDue) acc.cashDue += 1;
      return acc;
    },
    { queued: 0, printing: 0, printed: 0, cashDue: 0 }
  );
}

export function OrdersDashboard({
  loadDashboard = fetchOrdersDashboard,
  onStartPrint = startOrderPrint,
  onRetryPrint = retryOrderPrint,
  onCancelOrder = cancelShopOrder,
  onCollectOrder = collectShopOrder,
}: OrdersDashboardProps) {
  const router = useRouter();
  const statusFilterId = useId();

  const mountedRef = useRef(true);
  const refreshInFlightRef = useRef(false);
  const actionInFlightRef = useRef(false);

  const [shopName, setShopName] = useState<string | undefined>(undefined);
  const [devPreviewActive, setDevPreviewActive] = useState(false);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [printers, setPrinters] = useState<ShopPrinter[]>([]);
  const [apiSummary, setApiSummary] = useState<OrdersSummary | undefined>(
    undefined
  );

  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderLifecycleStatus>(
    "all"
  );

  const [activeAction, setActiveAction] = useState<OpenOrderAction | null>(
    null
  );
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [feedbackByOrderId, setFeedbackByOrderId] = useState<
    Record<string, OrderActionFeedback | undefined>
  >({});

  const redirectToLogin = useCallback(() => {
    router.replace("/shopkeeper/login?next=/shopkeeper/orders");
  }, [router]);

  const refreshOrders = useCallback(
    async (options?: { manual?: boolean }) => {
      if (refreshInFlightRef.current) {
        return;
      }

      refreshInFlightRef.current = true;
      if (options?.manual) {
        setIsRefreshing(true);
      }

      try {
        const result = await loadDashboard();
        if (!mountedRef.current) {
          return;
        }

        if (result.status === "unauthorized") {
          redirectToLogin();
          return;
        }

        if (result.status === "success") {
          setShopName(result.data.shopName);
          setOrders(result.data.orders);
          setPrinters(result.data.printers);
          setApiSummary(result.data.summary);
          setHasLoadedOnce(true);
          setLoadError(null);
        } else {
          setLoadError(result.message);
        }
      } catch {
        if (mountedRef.current) {
          setLoadError("Unable to refresh orders. Please try again.");
        }
      } finally {
        refreshInFlightRef.current = false;
        if (mountedRef.current) {
          setIsInitialLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [loadDashboard, redirectToLogin]
  );

  const handleDevLogout = useCallback(() => {
    clearDevPreviewSession();
    setDevPreviewActive(false);
    router.push("/shopkeeper/login");
  }, [router]);

  useEffect(() => {
    mountedRef.current = true;
    const urlPreview =
      isDevUiPreviewAllowed() &&
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("devPreview") === "1";

    if (isDevPreviewSessionActive() || urlPreview) {
      const dataset = getDevMockDashboardDataset();
      setDevPreviewActive(true);
      if (dataset) {
        setShopName(dataset.profile.shopName);
        setOrders(dataset.orders);
        setPrinters(dataset.queuePrinters);
        setHasLoadedOnce(true);
      }
      setIsInitialLoading(false);
      setLoadError(null);
      return () => {
        mountedRef.current = false;
      };
    }

    void refreshOrders();

    const intervalId = window.setInterval(() => {
      void refreshOrders();
    }, POLL_INTERVAL_MS);

    return () => {
      mountedRef.current = false;
      window.clearInterval(intervalId);
    };
  }, [refreshOrders]);

  const summary = useMemo(
    () => computeSummary(orders, apiSummary),
    [orders, apiSummary]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesToken =
        normalizedQuery.length === 0 ||
        order.token.toLowerCase().includes(normalizedQuery);
      const matchesStatus =
        statusFilter === "all" || order.orderStatus === statusFilter;
      return matchesToken && matchesStatus;
    });
  }, [orders, normalizedQuery, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const setOrderFeedback = (
    orderId: string,
    feedback: OrderActionFeedback | undefined
  ) => {
    setFeedbackByOrderId((prev) => ({
      ...prev,
      [orderId]: feedback,
    }));
  };

  const handleOpenAction = (order: ShopOrder, kind: OrderActionKind) => {
    setOrderFeedback(order.id, undefined);

    if (kind === "print" || kind === "retry_print") {
      const { compatible } = getCompatiblePrinters(printers, order.printType);
      let defaultPrinterId = compatible[0]?.id ?? "";

      if (kind === "retry_print" && order.printerName) {
        const alternative = compatible.find(
          (printer) => printer.name !== order.printerName
        );
        if (alternative) {
          defaultPrinterId = alternative.id;
        }
      }

      setActiveAction({
        orderId: order.id,
        kind,
        printerId: defaultPrinterId,
        pickupCode: "",
        cashConfirmed: false,
      });
      return;
    }

    setActiveAction({
      orderId: order.id,
      kind,
      printerId: "",
      pickupCode: "",
      cashConfirmed: false,
    });
  };

  const handleCloseAction = () => {
    setActiveAction(null);
  };

  const handleUpdateAction = (patch: Partial<OpenOrderAction>) => {
    setActiveAction((prev) => (prev ? { ...prev, ...patch } : null));
  };

  const applyUpdatedOrder = (updatedOrder?: ShopOrder) => {
    if (!updatedOrder) {
      return;
    }
    setOrders((prev) =>
      prev.map((item) => (item.id === updatedOrder.id ? updatedOrder : item))
    );
  };

  const handleSubmitPrint = async (
    order: ShopOrder,
    printerId: string,
    isRetry: boolean
  ) => {
    if (actionInFlightRef.current || pendingOrderId) {
      return;
    }

    if (!printerId) {
      handleUpdateAction({
        validationError: "Select an enabled compatible printer.",
      });
      return;
    }

    actionInFlightRef.current = true;
    setPendingOrderId(order.id);
    setOrderFeedback(order.id, undefined);

    try {
      const result = isRetry
        ? await onRetryPrint(order.id, printerId)
        : await onStartPrint(order.id, printerId);

      if (!mountedRef.current) return;

      if (result.status === "unauthorized") {
        redirectToLogin();
        return;
      }

      if (result.status === "success") {
        applyUpdatedOrder(result.order);
        setActiveAction(null);
        if (result.message) {
          setOrderFeedback(order.id, {
            tone: "info",
            message: result.message,
          });
        }
        void refreshOrders();
      } else {
        setOrderFeedback(order.id, {
          tone: "error",
          message: result.message,
        });
      }
    } catch {
      if (mountedRef.current) {
        setOrderFeedback(order.id, {
          tone: "error",
          message: "Unable to send print request. Please try again.",
        });
      }
    } finally {
      actionInFlightRef.current = false;
      if (mountedRef.current) {
        setPendingOrderId(null);
      }
    }
  };

  const handleSubmitCancel = async (order: ShopOrder) => {
    if (actionInFlightRef.current || pendingOrderId) {
      return;
    }

    actionInFlightRef.current = true;
    setPendingOrderId(order.id);
    setOrderFeedback(order.id, undefined);

    try {
      const result = await onCancelOrder(order.id);
      if (!mountedRef.current) return;

      if (result.status === "unauthorized") {
        redirectToLogin();
        return;
      }

      if (result.status === "success") {
        applyUpdatedOrder(result.order);
        setActiveAction(null);
        if (result.message) {
          setOrderFeedback(order.id, {
            tone: "info",
            message: result.message,
          });
        }
        void refreshOrders();
      } else if (result.status === "already_printing") {
        setActiveAction(null);
        setOrderFeedback(order.id, {
          tone: "error",
          message: result.message,
        });
        void refreshOrders();
      } else {
        setOrderFeedback(order.id, {
          tone: "error",
          message: result.message,
        });
      }
    } catch {
      if (mountedRef.current) {
        setOrderFeedback(order.id, {
          tone: "error",
          message: "Unable to cancel order. Please try again.",
        });
      }
    } finally {
      actionInFlightRef.current = false;
      if (mountedRef.current) {
        setPendingOrderId(null);
      }
    }
  };

  const handleSubmitCollect = async (
    order: ShopOrder,
    pickupCode: string,
    cashConfirmed: boolean
  ) => {
    if (actionInFlightRef.current || pendingOrderId) {
      return;
    }

    const trimmedCode = pickupCode.trim();
    if (!trimmedCode) {
      handleUpdateAction({
        validationError: "Please enter the customer's pickup code.",
      });
      return;
    }

    if (order.cashDue && !cashConfirmed) {
      handleUpdateAction({
        validationError: "Confirm cash receipt before marking this order collected.",
      });
      return;
    }

    actionInFlightRef.current = true;
    setPendingOrderId(order.id);
    setOrderFeedback(order.id, undefined);

    try {
      const result = await onCollectOrder(order.id, {
        pickupCode: trimmedCode,
        cashConfirmed,
      });

      if (!mountedRef.current) return;

      if (result.status === "unauthorized") {
        redirectToLogin();
        return;
      }

      if (result.status === "success") {
        applyUpdatedOrder(result.order);
        setActiveAction(null);
        if (result.message) {
          setOrderFeedback(order.id, {
            tone: "info",
            message: result.message,
          });
        }
        void refreshOrders();
      } else if (result.status === "invalid_code") {
        handleUpdateAction({
          validationError: result.message,
        });
      } else {
        setOrderFeedback(order.id, {
          tone: "error",
          message: result.message,
        });
      }
    } catch {
      if (mountedRef.current) {
        setOrderFeedback(order.id, {
          tone: "error",
          message: "Unable to confirm collection. Please try again.",
        });
      }
    } finally {
      actionInFlightRef.current = false;
      if (mountedRef.current) {
        setPendingOrderId(null);
      }
    }
  };

  const summaryDisplay = (value: number) =>
    hasLoadedOnce ? String(value) : "—";

  return (
    <AdminShell
      shopName={shopName}
      currentPath="/shopkeeper/orders"
      devPreviewActive={devPreviewActive}
      onLogout={devPreviewActive ? handleDevLogout : undefined}
    >
      <div className={styles.dashboard}>
        <div className={styles.topBar}>
          <h1 className={styles.heading}>Orders dashboard</h1>
          {!devPreviewActive && (
            <Button
              type="button"
              variant="secondary"
              loading={isRefreshing}
              onClick={() => void refreshOrders({ manual: true })}
            >
              <RefreshCw size={16} aria-hidden="true" />
              {isRefreshing ? "Refreshing…" : "Refresh"}
            </Button>
          )}
        </div>

        <section
          aria-label="Queue summary"
          className={styles.summaryGrid}
        >
          <Card>
            <div className={styles.summaryHeader}>
              <p className={styles.summaryLabel}>Queued</p>
              <Clock size={16} className={styles.summaryIcon} aria-hidden="true" />
            </div>
            <p className={`${styles.summaryValue} utp-tabular`}>
              {summaryDisplay(summary.queued)}
            </p>
          </Card>
          <Card>
            <div className={styles.summaryHeader}>
              <p className={styles.summaryLabel}>Printing</p>
              <Printer size={16} className={styles.summaryIcon} aria-hidden="true" />
            </div>
            <p className={`${styles.summaryValue} utp-tabular`}>
              {summaryDisplay(summary.printing)}
            </p>
          </Card>
          <Card>
            <div className={styles.summaryHeader}>
              <p className={styles.summaryLabel}>Printed</p>
              <CheckCircle2 size={16} className={styles.summaryIcon} aria-hidden="true" />
            </div>
            <p className={`${styles.summaryValue} utp-tabular`}>
              {summaryDisplay(summary.printed)}
            </p>
          </Card>
          <Card>
            <div className={styles.summaryHeader}>
              <p className={styles.summaryLabel}>Cash due</p>
              <Banknote size={16} className={styles.summaryIcon} aria-hidden="true" />
            </div>
            <p className={`${styles.summaryValue} utp-tabular`}>
              {summaryDisplay(summary.cashDue)}
            </p>
          </Card>
        </section>

        <Card as="section" aria-label="Search and filter orders">
          <div className={styles.controls}>
            <TextField
              label="Search by token"
              type="text"
              name="tokenSearch"
              placeholder="Enter order token"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />

            <div className={styles.selectGroup}>
              <label htmlFor={statusFilterId} className={styles.selectLabel}>
                Order status
              </label>
              <select
                id={statusFilterId}
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as "all" | OrderLifecycleStatus
                  )
                }
                className={styles.select}
              >
                {STATUS_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="secondary"
              disabled={!hasActiveFilters}
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          </div>
        </Card>

        {loadError && hasLoadedOnce && (
          <div role="alert" className={styles.bannerError}>
            <p className={styles.bannerText}>
              <AlertCircle size={16} aria-hidden="true" />
              <span>{loadError}</span>
            </p>
            <Button
              type="button"
              variant="secondary"
              loading={isRefreshing}
              onClick={() => void refreshOrders({ manual: true })}
            >
              <RefreshCw size={16} aria-hidden="true" />
              Retry
            </Button>
          </div>
        )}

        {isInitialLoading && (
          <Card>
            <p className={styles.stateMessage}>Loading orders…</p>
          </Card>
        )}

        {!isInitialLoading && !hasLoadedOnce && loadError && (
          <Card>
            <div className={styles.stateCard}>
              <h2 className={styles.stateTitle}>Orders unavailable</h2>
              <p className={styles.stateMessage}>{loadError}</p>
              <Button
                type="button"
                variant="primary"
                loading={isRefreshing}
                onClick={() => void refreshOrders({ manual: true })}
              >
                <RefreshCw size={16} aria-hidden="true" />
                Retry
              </Button>
            </div>
          </Card>
        )}

        {hasLoadedOnce && orders.length === 0 && (
          <Card>
            <div className={styles.stateCard}>
              <h2 className={styles.stateTitle}>No print orders yet</h2>
              <p className={styles.stateMessage}>
                The shop queue is currently empty. New customer orders will
                appear here automatically.
              </p>
            </div>
          </Card>
        )}

        {hasLoadedOnce &&
          orders.length > 0 &&
          filteredOrders.length === 0 && (
            <Card>
              <div className={styles.stateCard}>
                <h2 className={styles.stateTitle}>No matching orders</h2>
                <p className={styles.stateMessage}>
                  No orders match your current token search or status filter.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              </div>
            </Card>
          )}

        {hasLoadedOnce && filteredOrders.length > 0 && (
          <OrdersTable
            orders={filteredOrders}
            printers={printers}
            activeAction={activeAction}
            pendingOrderId={pendingOrderId}
            feedbackByOrderId={feedbackByOrderId}
            onOpenAction={handleOpenAction}
            onCloseAction={handleCloseAction}
            onUpdateAction={handleUpdateAction}
            onSubmitPrint={handleSubmitPrint}
            onSubmitCancel={handleSubmitCancel}
            onSubmitCollect={handleSubmitCollect}
          />
        )}
      </div>
    </AdminShell>
  );
}
