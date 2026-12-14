"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Download,
  Eye,
  History,
  Inbox,
  IndianRupee,
  LayoutDashboard,
  Lock,
  Printer,
  QrCode,
  RefreshCw,
  Store,
} from "lucide-react";
import {
  cancelShopOrder,
  collectShopOrder,
  fetchDashboardOrders,
  fetchOrderHistory,
  fetchPricingConfig,
  fetchShopPrinters,
  fetchShopProfile,
  fetchShopQrDetails,
  isDevUiPreviewAllowed,
  logoutShopkeeper,
  retryOrderPrint,
  savePagePrice,
  startOrderPrint,
  updatePrinterEnabled,
} from "@/lib/shopkeeperApi";
import type {
  CollectOrderPayload,
  DashboardSectionId,
  FetchOrdersResult,
  FetchPricingResult,
  FetchPrintersResult,
  FetchQrResult,
  FetchShopProfileResult,
  LogoutResult,
  OrderActionResult,
  OrderLifecycleStatus,
  OrdersSummary,
  PricingConfigData,
  PricingRule,
  SavePricePayload,
  SavePriceResult,
  ShopOrder,
  ShopPrinter,
  ShopPrinterSettings,
  ShopProfileData,
  ShopQrData,
  UpdatePrinterEnabledResult,
} from "@/types";
import { AdminShell, type AdminSectionItem } from "./AdminShell";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import type {
  OpenOrderAction,
  OrderActionFeedback,
  OrderActionKind,
} from "./OrderActions";
import { OrderDetailDrawer } from "./OrderDetailDrawer";
import { OrderHistoryPanel } from "./OrderHistoryPanel";
import { OrdersTable } from "./OrdersTable";
import { PriceEditor } from "./PriceEditor";
import { PrinterList } from "./PrinterList";
import { QrCodeCard } from "./QrCodeCard";
import { ShopProfileCard } from "./ShopProfileCard";
import { TextField } from "./TextField";
import styles from "./ShopkeeperDashboard.module.css";

const POLL_INTERVAL_MS = 5000;

const STATUS_FILTER_OPTIONS: Array<{
  value: "all" | OrderLifecycleStatus;
  label: string;
}> = [
  { value: "all", label: "All active" },
  { value: "queued", label: "Queued" },
  { value: "printing", label: "Printing" },
  { value: "printed", label: "Printed" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export interface ShopkeeperDashboardProps {
  loadProfile?: () => Promise<FetchShopProfileResult>;
  loadOrders?: () => Promise<FetchOrdersResult>;
  loadHistory?: () => Promise<FetchOrdersResult>;
  loadPricing?: () => Promise<FetchPricingResult>;
  onSavePrice?: (payload: SavePricePayload) => Promise<SavePriceResult>;
  loadPrinters?: () => Promise<FetchPrintersResult>;
  onTogglePrinter?: (
    printerId: string,
    enabled: boolean
  ) => Promise<UpdatePrinterEnabledResult>;
  loadQr?: () => Promise<FetchQrResult>;
  onPrintOrder?: (orderId: string, printerId: string) => Promise<OrderActionResult>;
  onRetryOrder?: (orderId: string, printerId: string) => Promise<OrderActionResult>;
  onCancelOrder?: (orderId: string) => Promise<OrderActionResult>;
  onCollectOrder?: (
    orderId: string,
    payload: CollectOrderPayload
  ) => Promise<OrderActionResult>;
  onLogout?: () => Promise<LogoutResult>;
}

function computeSummary(orders: ShopOrder[]): OrdersSummary {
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

function mergePricingRule(
  rules: PricingRule[],
  savedRule: PricingRule
): PricingRule[] {
  const index = rules.findIndex(
    (rule) =>
      rule.paperSize === savedRule.paperSize &&
      rule.colorMode === savedRule.colorMode &&
      rule.sides === savedRule.sides
  );
  if (index === -1) return [...rules, savedRule];
  const next = [...rules];
  next[index] = savedRule;
  return next;
}

export function ShopkeeperDashboard({
  loadProfile = fetchShopProfile,
  loadOrders = fetchDashboardOrders,
  loadHistory = fetchOrderHistory,
  loadPricing = fetchPricingConfig,
  onSavePrice = savePagePrice,
  loadPrinters = fetchShopPrinters,
  onTogglePrinter = updatePrinterEnabled,
  loadQr = fetchShopQrDetails,
  onPrintOrder = startOrderPrint,
  onRetryOrder = retryOrderPrint,
  onCancelOrder = cancelShopOrder,
  onCollectOrder = collectShopOrder,
  onLogout = logoutShopkeeper,
}: ShopkeeperDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusFilterId = useId();

  const mountedRef = useRef(true);
  const queueRefreshInFlightRef = useRef(false);
  const actionInFlightRef = useRef(false);

  const devPreviewQuery =
    isDevUiPreviewAllowed() && searchParams.get("devPreview") === "1";
  const sectionQuery = searchParams.get("section");
  const initialSection: DashboardSectionId =
    sectionQuery === "queue" ||
    sectionQuery === "history" ||
    sectionQuery === "qr" ||
    sectionQuery === "pricing" ||
    sectionQuery === "profile"
      ? sectionQuery
      : "overview";

  const [authStatus, setAuthStatus] = useState<
    "checking" | "authenticated" | "unauthenticated"
  >(devPreviewQuery ? "unauthenticated" : "checking");
  const [devPreviewActive, setDevPreviewActive] = useState(devPreviewQuery);
  const [activeSection, setActiveSection] =
    useState<DashboardSectionId>(initialSection);

  useEffect(() => {
    if (
      sectionQuery === "overview" ||
      sectionQuery === "queue" ||
      sectionQuery === "history" ||
      sectionQuery === "qr" ||
      sectionQuery === "pricing" ||
      sectionQuery === "profile"
    ) {
      setActiveSection(sectionQuery);
    }
  }, [sectionQuery]);

  // Profile
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ShopProfileData | null>(null);

  // Live queue
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueLoadedOnce, setQueueLoadedOnce] = useState(false);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [queuePrinters, setQueuePrinters] = useState<ShopPrinter[]>([]);
  const [serverSummary, setServerSummary] = useState<OrdersSummary | undefined>(
    undefined
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderLifecycleStatus>(
    "all"
  );

  // Selected order for details + preview drawer
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Order actions state
  const [activeAction, setActiveAction] = useState<OpenOrderAction | null>(null);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [feedbackByOrderId, setFeedbackByOrderId] = useState<
    Record<string, OrderActionFeedback | undefined>
  >({});

  // Order history
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyOrders, setHistoryOrders] = useState<ShopOrder[]>([]);

  // Pricing
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [pricingConfig, setPricingConfig] = useState<PricingConfigData | null>(
    null
  );

  // Printers
  const [printersLoading, setPrintersLoading] = useState(false);
  const [printersError, setPrintersError] = useState<string | null>(null);
  const [printers, setPrinters] = useState<ShopPrinterSettings[]>([]);

  // QR
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrData, setQrData] = useState<ShopQrData | null>(null);

  // Logout
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    if (!mountedRef.current) return;
    if (!isDevUiPreviewAllowed()) {
      router.replace("/admin/login?next=/admin/dashboard");
      return;
    }
    setAuthStatus("unauthenticated");
  }, [router]);

  const fetchProfileData = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);
    try {
      const result = await loadProfile();
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      setAuthStatus("authenticated");
      if (result.status === "success") {
        setProfile(result.profile);
      } else {
        setProfileError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setAuthStatus("authenticated");
        setProfileError("Unable to load shop profile. Please try again.");
      }
    } finally {
      if (mountedRef.current) setProfileLoading(false);
    }
  }, [handleUnauthorized, loadProfile]);

  const fetchQueueData = useCallback(
    async (options?: { manual?: boolean }) => {
      if (queueRefreshInFlightRef.current) return;
      queueRefreshInFlightRef.current = true;
      if (!queueLoadedOnce || options?.manual) {
        setQueueLoading(true);
      }
      try {
        const result = await loadOrders();
        if (!mountedRef.current) return;
        if (result.status === "unauthorized") {
          handleUnauthorized();
          return;
        }
        if (result.status === "success") {
          setOrders(result.data.orders);
          setQueuePrinters(result.data.printers);
          setServerSummary(result.data.summary);
          setQueueLoadedOnce(true);
          setQueueError(null);
        } else {
          setQueueError(result.message);
        }
      } catch {
        if (mountedRef.current) {
          setQueueError("Unable to load orders queue. Please try again.");
        }
      } finally {
        queueRefreshInFlightRef.current = false;
        if (mountedRef.current) setQueueLoading(false);
      }
    },
    [handleUnauthorized, loadOrders, queueLoadedOnce]
  );

  const fetchHistoryData = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await loadHistory();
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setHistoryOrders(result.data.orders);
      } else {
        setHistoryError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setHistoryError("Unable to load order history. Please try again.");
      }
    } finally {
      if (mountedRef.current) setHistoryLoading(false);
    }
  }, [handleUnauthorized, loadHistory]);

  const fetchPricingData = useCallback(async () => {
    setPricingLoading(true);
    setPricingError(null);
    try {
      const result = await loadPricing();
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setPricingConfig(result.data);
      } else {
        setPricingError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setPricingError("Unable to load pricing settings. Please try again.");
      }
    } finally {
      if (mountedRef.current) setPricingLoading(false);
    }
  }, [handleUnauthorized, loadPricing]);

  const fetchPrintersData = useCallback(async () => {
    setPrintersLoading(true);
    setPrintersError(null);
    try {
      const result = await loadPrinters();
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setPrinters(result.printers);
      } else {
        setPrintersError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setPrintersError("Unable to load printer settings. Please try again.");
      }
    } finally {
      if (mountedRef.current) setPrintersLoading(false);
    }
  }, [handleUnauthorized, loadPrinters]);

  const fetchQrData = useCallback(async () => {
    setQrLoading(true);
    setQrError(null);
    try {
      const result = await loadQr();
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setQrData(result.data);
      } else {
        setQrError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setQrError("Unable to load shop QR code. Please try again.");
      }
    } finally {
      if (mountedRef.current) setQrLoading(false);
    }
  }, [handleUnauthorized, loadQr]);

  useEffect(() => {
    mountedRef.current = true;
    if (devPreviewActive) {
      return () => {
        mountedRef.current = false;
      };
    }

    void fetchProfileData();
    void fetchQueueData();
    void fetchHistoryData();
    void fetchPricingData();
    void fetchPrintersData();
    void fetchQrData();

    return () => {
      mountedRef.current = false;
    };
  }, [
    devPreviewActive,
    fetchHistoryData,
    fetchPrintersData,
    fetchPricingData,
    fetchProfileData,
    fetchQrData,
    fetchQueueData,
  ]);

  // Shared polling interval only when authenticated and not in dev UI preview
  useEffect(() => {
    if (devPreviewActive || authStatus !== "authenticated") return;
    const interval = window.setInterval(() => {
      void fetchQueueData();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [authStatus, devPreviewActive, fetchQueueData]);

  const effectiveQueuePrinters = useMemo<ShopPrinter[]>(() => {
    if (queuePrinters.length > 0) return queuePrinters;
    return printers.map((p) => ({
      id: p.id,
      name: p.name,
      enabled: p.enabled,
      supportsColor: p.supportsColor,
      supportsBw: p.supportsBw,
    }));
  }, [printers, queuePrinters]);

  const summary = useMemo(
    () => serverSummary ?? computeSummary(orders),
    [orders, serverSummary]
  );

  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.orderStatus !== statusFilter) {
        return false;
      }
      if (!normalizedSearch) return true;
      return order.token.toLowerCase().includes(normalizedSearch);
    });
  }, [orders, searchQuery, statusFilter]);

  const selectedOrder = useMemo(() => {
    if (!selectedOrderId) return null;
    return (
      orders.find((o) => o.id === selectedOrderId) ??
      historyOrders.find((o) => o.id === selectedOrderId) ??
      null
    );
  }, [historyOrders, orders, selectedOrderId]);

  const shopName =
    profile?.shopName?.trim() ||
    qrData?.shopName?.trim() ||
    pricingConfig?.shopName?.trim() ||
    undefined;

  const setOrderFeedback = (orderId: string, feedback?: OrderActionFeedback) => {
    setFeedbackByOrderId((prev) => ({
      ...prev,
      [orderId]: feedback,
    }));
  };

  const handleOpenAction = (order: ShopOrder, kind: OrderActionKind) => {
    setOrderFeedback(order.id, undefined);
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
    setActiveAction((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleSubmitPrint = async (
    order: ShopOrder,
    printerId: string,
    isRetry: boolean
  ) => {
    if (actionInFlightRef.current) return;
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
        ? await onRetryOrder(order.id, printerId)
        : await onPrintOrder(order.id, printerId);
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setActiveAction(null);
        if (result.message) {
          setOrderFeedback(order.id, { tone: "info", message: result.message });
        }
        void fetchQueueData();
      } else {
        setOrderFeedback(order.id, { tone: "error", message: result.message });
      }
    } catch {
      if (mountedRef.current) {
        setOrderFeedback(order.id, {
          tone: "error",
          message: "Unable to start print job. Please try again.",
        });
      }
    } finally {
      actionInFlightRef.current = false;
      if (mountedRef.current) setPendingOrderId(null);
    }
  };

  const handleSubmitCancel = async (order: ShopOrder) => {
    if (actionInFlightRef.current) return;
    actionInFlightRef.current = true;
    setPendingOrderId(order.id);
    setOrderFeedback(order.id, undefined);

    try {
      const result = await onCancelOrder(order.id);
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setActiveAction(null);
        void fetchQueueData();
        void fetchHistoryData();
      } else {
        if (result.status === "already_printing") {
          setActiveAction(null);
          void fetchQueueData();
        }
        setOrderFeedback(order.id, { tone: "error", message: result.message });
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
      if (mountedRef.current) setPendingOrderId(null);
    }
  };

  const handleSubmitCollect = async (
    order: ShopOrder,
    pickupCode: string,
    cashConfirmed: boolean
  ) => {
    if (actionInFlightRef.current) return;
    if (!pickupCode.trim()) {
      handleUpdateAction({
        validationError: "Please enter the customer's pickup code.",
      });
      return;
    }
    if (order.cashDue && !cashConfirmed) {
      handleUpdateAction({
        validationError: "Confirm cash receipt before marking collected.",
      });
      return;
    }

    actionInFlightRef.current = true;
    setPendingOrderId(order.id);
    setOrderFeedback(order.id, undefined);

    try {
      const result = await onCollectOrder(order.id, {
        pickupCode: pickupCode.trim(),
        cashConfirmed,
      });
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setActiveAction(null);
        void fetchQueueData();
        void fetchHistoryData();
      } else if (result.status === "invalid_code") {
        handleUpdateAction({ validationError: result.message });
      } else {
        setOrderFeedback(order.id, { tone: "error", message: result.message });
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
      if (mountedRef.current) setPendingOrderId(null);
    }
  };

  const handleSavePrice = async (
    payload: SavePricePayload
  ): Promise<SavePriceResult> => {
    const result = await onSavePrice(payload);
    if (!mountedRef.current) return result;
    if (result.status === "unauthorized") handleUnauthorized();
    return result;
  };

  const handleRuleSaved = (rule: PricingRule) => {
    setPricingConfig((prev) =>
      prev ? { ...prev, rules: mergePricingRule(prev.rules, rule) } : prev
    );
  };

  const handleTogglePrinter = async (
    printerId: string,
    nextEnabled: boolean
  ): Promise<UpdatePrinterEnabledResult> => {
    const result = await onTogglePrinter(printerId, nextEnabled);
    if (!mountedRef.current) return result;
    if (result.status === "unauthorized") {
      handleUnauthorized();
      return result;
    }
    if (result.status === "success") {
      setPrinters((prev) =>
        prev.map((printer) =>
          printer.id === result.printer.id ? result.printer : printer
        )
      );
    }
    return result;
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      const result = await onLogout();
      if (!mountedRef.current) return;
      if (result.status === "success") {
        router.push("/admin/login");
      } else {
        setLogoutError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setLogoutError("Unable to log out right now. Please try again.");
      }
    } finally {
      if (mountedRef.current) setIsLoggingOut(false);
    }
  };

  const handleSelectOrder = (order: ShopOrder) => {
    setSelectedOrderId(order.id);
  };

  const handleEnterDevPreview = () => {
    if (!isDevUiPreviewAllowed()) return;
    setDevPreviewActive(true);
  };

  const handleExitDevPreview = () => {
    setDevPreviewActive(false);
    router.push("/admin/login");
  };

  const summaryDisplay = (value: number) =>
    queueLoadedOnce ? String(value) : "—";

  // Checking auth state
  if (authStatus === "checking" && !devPreviewActive) {
    return (
      <>
        <AppHeader wide />
        <main className="utp-main">
          <Card>
            <p className={styles.mutedText}>Checking shopkeeper session…</p>
          </Card>
        </main>
      </>
    );
  }

  // Unauthenticated gate (dev preview ONLY allowed when NODE_ENV === "development")
  if (authStatus === "unauthenticated" && !devPreviewActive) {
    return (
      <>
        <AppHeader wide />
        <main className="utp-main">
          <Card as="section" aria-labelledby="auth-required-heading">
            <div className={styles.authGate}>
              <div className={styles.authGateHeader}>
                <Lock size={22} className={styles.authGateIcon} aria-hidden="true" />
                <h1 id="auth-required-heading" className={styles.authGateTitle}>
                  Shopkeeper sign-in required
                </h1>
              </div>
              <p className={styles.authGateText}>
                Sign in with your shopkeeper account to access live orders,
                document previews, shop pricing, and printer controls.
              </p>
              <div className={styles.authGateActions}>
                <Link href="/admin/login" className={styles.primaryLinkButton}>
                  Go to Shopkeeper login
                </Link>
                {isDevUiPreviewAllowed() && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleEnterDevPreview}
                  >
                    <Eye size={16} aria-hidden="true" />
                    Inspect Dashboard UI (Dev Only)
                  </Button>
                )}
              </div>
              {isDevUiPreviewAllowed() && (
                <p className={styles.devNote}>
                  Development-only UI inspection shows empty structural states
                  without fake orders, fake credentials, or access to protected
                  APIs.
                </p>
              )}
            </div>
          </Card>
        </main>
      </>
    );
  }

  const sections: AdminSectionItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "queue",
      label: "Live queue",
      icon: ClipboardList,
      badge: queueLoadedOnce ? String(orders.length) : undefined,
    },
    {
      id: "history",
      label: "Order history",
      icon: History,
      badge: historyOrders.length > 0 ? String(historyOrders.length) : undefined,
    },
    { id: "qr", label: "Shop QR code", icon: QrCode },
    { id: "pricing", label: "Print pricing", icon: IndianRupee },
    { id: "profile", label: "Profile & printers", icon: Store },
  ];

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  const renderQueuePanel = () => (
    <div className={styles.queueSplit}>
      <div className={styles.queuePrimary}>
        <Card as="section" aria-label="Search and filter live print queue">
          <div className={styles.controls}>
            <TextField
              label="Search by token"
              type="text"
              name="dashboardTokenSearch"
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
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        </Card>

        {queueError && queueLoadedOnce && (
          <div role="alert" className={styles.bannerError}>
            <p className={styles.bannerText}>
              <AlertCircle size={16} aria-hidden="true" />
              <span>{queueError}</span>
            </p>
            <Button
              type="button"
              variant="secondary"
              loading={queueLoading}
              onClick={() => void fetchQueueData({ manual: true })}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Retry
            </Button>
          </div>
        )}

        {queueLoading && !queueLoadedOnce && (
          <Card>
            <p className={styles.mutedText}>Loading live print queue…</p>
          </Card>
        )}

        {!queueLoading && !queueLoadedOnce && (
          <Card>
            <div className={styles.stateCard}>
              <h2 className={styles.stateTitle}>Live queue unavailable</h2>
              <p className={styles.mutedText}>
                {queueError ||
                  "No orders loaded yet. Connect the backend orders endpoint or refresh once orders arrive."}
              </p>
              {!devPreviewActive && (
                <Button
                  type="button"
                  variant="secondary"
                  loading={queueLoading}
                  onClick={() => void fetchQueueData({ manual: true })}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Retry
                </Button>
              )}
            </div>
          </Card>
        )}

        {queueLoadedOnce && orders.length === 0 && (
          <Card>
            <div className={styles.stateCard}>
              <h2 className={styles.stateTitle}>No print orders in queue</h2>
              <p className={styles.mutedText}>
                Customer print orders will appear here in real time.
              </p>
            </div>
          </Card>
        )}

        {queueLoadedOnce &&
          orders.length > 0 &&
          filteredOrders.length === 0 && (
            <Card>
              <div className={styles.stateCard}>
                <h2 className={styles.stateTitle}>No matching orders</h2>
                <p className={styles.mutedText}>
                  No orders match your current token search or status filter.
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
            </Card>
          )}

        {queueLoadedOnce && filteredOrders.length > 0 && (
          <OrdersTable
            orders={filteredOrders}
            printers={effectiveQueuePrinters}
            activeAction={activeAction}
            pendingOrderId={pendingOrderId}
            feedbackByOrderId={feedbackByOrderId}
            selectedOrderId={selectedOrderId}
            onSelectOrder={handleSelectOrder}
            onOpenAction={handleOpenAction}
            onCloseAction={handleCloseAction}
            onUpdateAction={handleUpdateAction}
            onSubmitPrint={handleSubmitPrint}
            onSubmitCancel={handleSubmitCancel}
            onSubmitCollect={handleSubmitCollect}
          />
        )}
      </div>

      <aside className={styles.detailColumn} aria-label="Order details panel">
        <OrderDetailDrawer
          order={selectedOrder}
          printers={effectiveQueuePrinters}
          activeAction={activeAction}
          pendingOrderId={pendingOrderId}
          feedback={
            selectedOrder
              ? (feedbackByOrderId[selectedOrder.id] ?? null)
              : null
          }
          onClose={selectedOrder ? () => setSelectedOrderId(null) : undefined}
          onOpenAction={handleOpenAction}
          onCloseAction={handleCloseAction}
          onUpdateAction={handleUpdateAction}
          onSubmitPrint={handleSubmitPrint}
          onSubmitCancel={handleSubmitCancel}
          onSubmitCollect={handleSubmitCollect}
        />
      </aside>
    </div>
  );

  return (
    <AdminShell
      shopName={shopName}
      currentPath="/admin/dashboard"
      pageTitle="Shopkeeper Dashboard"
      sections={sections}
      activeSection={activeSection}
      onSelectSection={(id) => setActiveSection(id as DashboardSectionId)}
      devPreviewActive={devPreviewActive}
      onExitDevPreview={devPreviewActive ? handleExitDevPreview : undefined}
      onLogout={() => void handleLogout()}
      isLoggingOut={isLoggingOut}
    >
      <div className={styles.dashboard}>
        {devPreviewActive && (
          <div role="status" className={styles.devPreviewBanner}>
            <div className={styles.devBannerText}>
              <Eye size={18} aria-hidden="true" />
              <span>
                <strong>Development UI Preview Mode:</strong> Viewing dashboard
                structure without authentication or backend access. No fake shop
                data, prices, tokens, or orders are generated.
              </span>
            </div>
            <Link href="/admin/login" className={styles.devLoginLink}>
              Sign in with real account
            </Link>
          </div>
        )}

        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.heading}>
              {activeSection === "overview"
                ? "Dashboard"
                : (sections.find((s) => s.id === activeSection)?.label ??
                  "Shopkeeper Dashboard")}
            </h1>
            <p className={styles.subheading}>
              {activeSection === "overview"
                ? "Manage your printing shop"
                : "Manage print queues, document previews, shop QR code, pricing, printers, and account session."}
            </p>
          </div>

          {!devPreviewActive && (
            <Button
              type="button"
              variant="secondary"
              loading={queueLoading}
              onClick={() => {
                void fetchQueueData({ manual: true });
                void fetchHistoryData();
              }}
            >
              <RefreshCw size={16} aria-hidden="true" />
              {queueLoading ? "Refreshing…" : "Refresh data"}
            </Button>
          )}
        </div>

        {/* Section Tabs for quick navigation on mobile & tablet */}
        <nav aria-label="Dashboard sections" className={styles.sectionTabs}>
          {sections.map((section) => {
            const Icon = section.icon;
            const isActive = section.id === activeSection;
            return (
              <button
                key={section.id}
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() =>
                  setActiveSection(section.id as DashboardSectionId)
                }
                className={[
                  styles.sectionTab,
                  isActive ? styles.sectionTabActive : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{section.label}</span>
              </button>
            );
          })}
        </nav>

        {activeSection === "overview" && (
          <div className={styles.overviewStack}>
            {/* 2x2 Order Statistics Grid */}
            <section aria-label="Order statistics" className={styles.statsGrid}>
              <Card>
                <div className={styles.statTopIcon}>
                  <Copy size={18} className={styles.statIcon} aria-hidden="true" />
                </div>
                <p className={styles.statLabel}>Today&apos;s Orders</p>
                <p className={`${styles.statValue} utp-tabular`}>
                  {queueLoadedOnce
                    ? String(orders.length + historyOrders.length)
                    : "—"}
                </p>
              </Card>
              <Card>
                <div className={styles.statTopIcon}>
                  <Clock size={18} className={styles.statIcon} aria-hidden="true" />
                </div>
                <p className={styles.statLabel}>Pending</p>
                <p className={`${styles.statValue} utp-tabular`}>
                  {summaryDisplay(summary.queued)}
                </p>
              </Card>
              <Card>
                <div className={styles.statTopIcon}>
                  <Printer
                    size={18}
                    className={styles.statIcon}
                    aria-hidden="true"
                  />
                </div>
                <p className={styles.statLabel}>Printing</p>
                <p className={`${styles.statValue} utp-tabular`}>
                  {summaryDisplay(summary.printing)}
                </p>
              </Card>
              <Card>
                <div className={styles.statTopIcon}>
                  <CheckCircle2
                    size={18}
                    className={styles.statIcon}
                    aria-hidden="true"
                  />
                </div>
                <p className={styles.statLabel}>Completed</p>
                <p className={`${styles.statValue} utp-tabular`}>
                  {!historyError && queueLoadedOnce
                    ? String(historyOrders.length)
                    : summaryDisplay(summary.printed)}
                </p>
              </Card>
            </section>

            {/* Shop QR Code Banner Card */}
            <Card as="section" aria-labelledby="overview-qr-heading">
              <div className={styles.qrBanner}>
                <div className={styles.qrBannerInfo}>
                  <h2 id="overview-qr-heading" className={styles.qrBannerTitle}>
                    Shop QR Code
                  </h2>
                  <p className={styles.qrBannerText}>
                    Customers scan to upload documents.
                  </p>
                  <div className={styles.qrBannerActions}>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!qrData?.customerUploadUrl}
                      onClick={() => setActiveSection("qr")}
                    >
                      <Download size={15} aria-hidden="true" />
                      Download QR
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!qrData?.customerUploadUrl}
                      onClick={() => setActiveSection("qr")}
                    >
                      <Printer size={15} aria-hidden="true" />
                      Print QR
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setActiveSection("qr")}
                    >
                      <QrCode size={15} aria-hidden="true" />
                      Manage QR
                    </Button>
                  </div>
                </div>

                <div className={styles.qrIconBox} aria-hidden="true">
                  <QrCode size={42} />
                </div>
              </div>
            </Card>

            {/* Live Print Queue Preview Card */}
            <Card as="section" aria-labelledby="overview-queue-heading">
              <div className={styles.queuePreviewHeader}>
                <h2
                  id="overview-queue-heading"
                  className={styles.qrBannerTitle}
                >
                  Live Print Queue
                </h2>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setActiveSection("queue")}
                >
                  Open Print Queue
                </Button>
              </div>

              <div className={styles.previewTableHead}>
                <span>Token</span>
                <span>File</span>
                <span>Status</span>
              </div>

              {queueLoadedOnce && orders.length > 0 ? (
                <ul className={styles.previewQueueList}>
                  {orders.slice(0, 5).map((order) => (
                    <li key={order.id} className={styles.previewQueueRow}>
                      <span className="utp-tabular">{order.token}</span>
                      <span>{order.fileName?.trim() || order.fileType}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setActiveSection("queue");
                        }}
                        className={styles.previewRowAction}
                      >
                        {order.orderStatusLabel}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className={styles.previewEmptyState}>
                  <Inbox
                    size={26}
                    className={styles.previewEmptyIcon}
                    aria-hidden="true"
                  />
                  <p className={styles.mutedText}>No order data available</p>
                </div>
              )}
            </Card>
          </div>
        )}

        {activeSection === "queue" && renderQueuePanel()}

        {activeSection === "history" && (
          <div className={styles.queueSplit}>
            <div className={styles.queuePrimary}>
              <OrderHistoryPanel
                loading={historyLoading}
                error={devPreviewActive ? null : historyError}
                orders={historyOrders}
                selectedOrderId={selectedOrderId}
                onRetryLoad={() => void fetchHistoryData()}
                onSelectOrder={handleSelectOrder}
              />
            </div>
            <aside
              className={styles.detailColumn}
              aria-label="Historical order details"
            >
              <OrderDetailDrawer
                order={selectedOrder}
                printers={effectiveQueuePrinters}
                activeAction={activeAction}
                pendingOrderId={pendingOrderId}
                feedback={
                  selectedOrder
                    ? (feedbackByOrderId[selectedOrder.id] ?? null)
                    : null
                }
                onClose={
                  selectedOrder ? () => setSelectedOrderId(null) : undefined
                }
                onOpenAction={handleOpenAction}
                onCloseAction={handleCloseAction}
                onUpdateAction={handleUpdateAction}
                onSubmitPrint={handleSubmitPrint}
                onSubmitCancel={handleSubmitCancel}
                onSubmitCollect={handleSubmitCollect}
              />
            </aside>
          </div>
        )}

        {activeSection === "qr" && (
          <QrCodeCard
            loading={qrLoading}
            error={devPreviewActive ? null : qrError}
            qrData={qrData}
            onRetryLoad={() => void fetchQrData()}
          />
        )}

        {activeSection === "pricing" && (
          <PriceEditor
            loading={pricingLoading}
            error={devPreviewActive ? null : pricingError}
            config={pricingConfig}
            onRetryLoad={() => void fetchPricingData()}
            onSavePrice={handleSavePrice}
            onRuleSaved={handleRuleSaved}
          />
        )}

        {activeSection === "profile" && (
          <div className={styles.profileGrid}>
            <ShopProfileCard
              loading={profileLoading}
              error={devPreviewActive ? null : profileError}
              profile={profile}
              devPreviewActive={devPreviewActive}
              isLoggingOut={isLoggingOut}
              logoutError={logoutError}
              onRetryLoad={() => void fetchProfileData()}
              onLogout={() => void handleLogout()}
            />
            <PrinterList
              loading={printersLoading}
              error={devPreviewActive ? null : printersError}
              printers={printers}
              onRetryLoad={() => void fetchPrintersData()}
              onTogglePrinter={handleTogglePrinter}
            />
          </div>
        )}
      </div>
    </AdminShell>
  );
}
