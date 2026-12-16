"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  cancelShopOrder,
  clearDevPreviewSession,
  collectShopOrder,
  fetchDashboardOrders,
  fetchDashboardOverview,
  fetchOrderHistory,
  fetchPricingConfig,
  fetchShopPrinters,
  fetchShopProfile,
  fetchShopQrDetails,
  getDevMockDashboardDataset,
  isDevPreviewSessionActive,
  isDevUiPreviewAllowed,
  logoutShopkeeper,
  retryOrderPrint,
  startOrderPrint,
  updatePrinterEnabled,
  savePagePrice,
} from "@/lib/shopkeeperApi";
import type {
  CollectOrderPayload,
  DashboardOverviewData,
  DashboardSectionId,
  FetchDashboardOverviewResult,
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
import type {
  OpenOrderAction,
  OrderActionFeedback,
  OrderActionKind,
} from "@/components/OrderActions";

const POLL_INTERVAL_MS = 5000;

function computeSummary(orders: ShopOrder[]): OrdersSummary {
  return orders.reduce<OrdersSummary>(
    (acc, order) => {
      if (order.orderStatus === "queued" || order.orderStatus === "accepted") {
        acc.queued += 1;
      }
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

function resolveSection(raw: string | null): DashboardSectionId {
  switch (raw) {
    case "queue":
    case "payments":
    case "history":
    case "qr":
    case "pricing":
    case "printers":
    case "profile":
      return raw;
    default:
      return "overview";
  }
}

export interface UseShopkeeperDashboardDeps {
  loadProfile?: () => Promise<FetchShopProfileResult>;
  loadOverview?: () => Promise<FetchDashboardOverviewResult>;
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

export function useShopkeeperDashboard(deps: UseShopkeeperDashboardDeps = {}) {
  const {
    loadProfile = fetchShopProfile,
    loadOverview = fetchDashboardOverview,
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
  } = deps;

  const router = useRouter();
  const searchParams = useSearchParams();

  const mountedRef = useRef(true);
  const queueRefreshInFlightRef = useRef(false);
  const actionInFlightRef = useRef(false);

  const devPreviewQuery =
    isDevUiPreviewAllowed() && searchParams.get("devPreview") === "1";
  const sectionQuery = searchParams.get("section");

  const [authStatus, setAuthStatus] = useState<
    "checking" | "authenticated" | "unauthenticated"
  >(devPreviewQuery ? "unauthenticated" : "checking");
  const [devPreviewActive, setDevPreviewActive] = useState(devPreviewQuery);
  const [activeSection, setActiveSection] = useState<DashboardSectionId>(() =>
    resolveSection(sectionQuery)
  );

  useEffect(() => {
    setActiveSection(resolveSection(sectionQuery));
  }, [sectionQuery]);

  // Overview
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [overviewData, setOverviewData] =
    useState<DashboardOverviewData | null>(null);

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
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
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

  const hydrateDevMockData = useCallback(() => {
    const dataset = getDevMockDashboardDataset();
    if (!dataset) return;
    setProfile(dataset.profile);
    setQrData(dataset.qrData);
    setPricingConfig(dataset.pricingConfig);
    setPrinters(dataset.printers);
    setQueuePrinters(dataset.queuePrinters);
    setOrders(dataset.orders);
    setHistoryOrders(dataset.historyOrders);
    setOverviewData(dataset.overview);
    setQueueLoadedOnce(true);
    setOverviewError(null);
    setProfileError(null);
    setQueueError(null);
    setHistoryError(null);
    setPricingError(null);
    setPrintersError(null);
    setQrError(null);
  }, []);

  const handleUnauthorized = useCallback(() => {
    if (!mountedRef.current) return;
    if (!isDevUiPreviewAllowed()) {
      router.replace("/shopkeeper/login?next=/shopkeeper/dashboard");
      return;
    }
    setAuthStatus("unauthenticated");
  }, [router]);

  const fetchOverviewData = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const result = await loadOverview();
      if (!mountedRef.current) return;
      if (result.status === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (result.status === "success") {
        setOverviewData(result.data);
      } else {
        setOverviewError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setOverviewError("Unable to load overview analytics. Please try again.");
      }
    } finally {
      if (mountedRef.current) setOverviewLoading(false);
    }
  }, [handleUnauthorized, loadOverview]);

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
    const sessionPreview = isDevPreviewSessionActive();
    if (devPreviewActive || sessionPreview) {
      if (!devPreviewActive) {
        setDevPreviewActive(true);
        setAuthStatus("unauthenticated");
      }
      hydrateDevMockData();
      return () => {
        mountedRef.current = false;
      };
    }

    void fetchProfileData();
    void fetchOverviewData();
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
    fetchOverviewData,
    fetchPrintersData,
    fetchPricingData,
    fetchProfileData,
    fetchQrData,
    fetchQueueData,
    hydrateDevMockData,
  ]);

  useEffect(() => {
    if (devPreviewActive || authStatus !== "authenticated") return;
    const interval = window.setInterval(() => {
      void fetchQueueData();
      void fetchOverviewData();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [authStatus, devPreviewActive, fetchOverviewData, fetchQueueData]);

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

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        const matchesToken =
          normalizedQuery.length === 0 ||
          order.token.toLowerCase().includes(normalizedQuery);
        const matchesStatus =
          statusFilter === "all" || order.orderStatus === statusFilter;
        return matchesToken && matchesStatus;
      }),
    [orders, normalizedQuery, statusFilter]
  );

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

  const setOrderFeedback = (
    orderId: string,
    feedback: OrderActionFeedback | undefined
  ) => {
    setFeedbackByOrderId((prev) => ({ ...prev, [orderId]: feedback }));
  };

  const handleOpenAction = (order: ShopOrder, kind: OrderActionKind) => {
    setOrderFeedback(order.id, undefined);
    const compatible =
      kind === "print" || kind === "retry_print"
        ? effectiveQueuePrinters.filter((printer) => {
            if (!printer.enabled) return false;
            return order.printType === "color"
              ? printer.supportsColor
              : printer.supportsBw;
          })
        : [];

    setActiveAction({
      orderId: order.id,
      kind,
      printerId: compatible.length === 1 ? compatible[0].id : "",
      pickupCode: "",
      cashConfirmed: false,
    });
  };

  const handleCloseAction = () => setActiveAction(null);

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

    if (devPreviewActive) {
      setOrderFeedback(order.id, {
        tone: "info",
        message:
          "Development Mode: Print actions are disabled without a live print agent and backend.",
      });
      setActiveAction(null);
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
    if (devPreviewActive) {
      setOrderFeedback(order.id, {
        tone: "info",
        message:
          "Development Mode: Cancellation is disabled without a live backend.",
      });
      setActiveAction(null);
      return;
    }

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
    if (devPreviewActive) {
      setOrderFeedback(order.id, {
        tone: "info",
        message:
          "Development Mode: Order collection verification requires the live backend.",
      });
      setActiveAction(null);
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
    if (devPreviewActive) {
      return {
        status: "rejected",
        message:
          "Development Mode: Price updates require a connected shopkeeper backend.",
      };
    }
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
    if (devPreviewActive) {
      return {
        status: "rejected",
        message:
          "Development Mode: Printer status toggles require a connected backend.",
      };
    }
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
    if (devPreviewActive || isDevPreviewSessionActive()) {
      clearDevPreviewSession();
      setDevPreviewActive(false);
      router.push("/shopkeeper/login");
      return;
    }

    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      const result = await onLogout();
      if (!mountedRef.current) return;
      if (result.status === "success") {
        router.push("/shopkeeper/login");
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

  const handleEnterDevPreview = () => {
    if (!isDevUiPreviewAllowed()) return;
    setDevPreviewActive(true);
    hydrateDevMockData();
  };

  const refreshAll = () => {
    if (devPreviewActive) return;
    void fetchOverviewData();
    void fetchQueueData({ manual: true });
    void fetchHistoryData();
  };

  return {
    authStatus,
    devPreviewActive,
    activeSection,
    setActiveSection,
    shopName,
    profileLoading,
    profileError,
    profile,
    overviewLoading,
    overviewError,
    overviewData,
    queueLoading,
    queueLoadedOnce,
    queueError,
    orders,
    filteredOrders,
    effectiveQueuePrinters,
    summary,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    selectedOrderId,
    setSelectedOrderId,
    selectedOrder,
    activeAction,
    pendingOrderId,
    feedbackByOrderId,
    historyLoading,
    historyError,
    historyOrders,
    pricingLoading,
    pricingError,
    pricingConfig,
    printersLoading,
    printersError,
    printers,
    qrLoading,
    qrError,
    qrData,
    isLoggingOut,
    logoutError,
    fetchOverviewData,
    fetchProfileData,
    fetchQueueData,
    fetchHistoryData,
    fetchPricingData,
    fetchPrintersData,
    fetchQrData,
    refreshAll,
    handleOpenAction,
    handleCloseAction,
    handleUpdateAction,
    handleSubmitPrint,
    handleSubmitCancel,
    handleSubmitCollect,
    handleSavePrice,
    handleRuleSaved,
    handleTogglePrinter,
    handleLogout,
    handleEnterDevPreview,
  };
}
