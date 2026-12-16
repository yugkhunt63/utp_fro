"use client";

import { useId } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ClipboardList,
  CreditCard,
  Eye,
  History,
  IndianRupee,
  LayoutDashboard,
  Lock,
  QrCode,
  RefreshCw,
  Sliders,
  Store,
} from "lucide-react";
import {
  useShopkeeperDashboard,
  type UseShopkeeperDashboardDeps,
} from "@/hooks/useShopkeeperDashboard";
import { isDevUiPreviewAllowed } from "@/lib/shopkeeperApi";
import type { DashboardSectionId, OrderLifecycleStatus } from "@/types";
import { AdminShell, type AdminSectionItem } from "./AdminShell";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { DashboardOverview } from "./DashboardOverview";
import { OrderDetailDrawer } from "./OrderDetailDrawer";
import { OrderHistoryPanel } from "./OrderHistoryPanel";
import { OrdersTable } from "./OrdersTable";
import { PriceEditor } from "./PriceEditor";
import { PrinterList } from "./PrinterList";
import { QrCodeCard } from "./QrCodeCard";
import { ShopProfileCard } from "./ShopProfileCard";
import { StatusBadge } from "./StatusBadge";
import { TextField } from "./TextField";
import styles from "./ShopkeeperDashboard.module.css";

const STATUS_FILTER_OPTIONS: Array<{
  value: "all" | OrderLifecycleStatus;
  label: string;
}> = [
  { value: "all", label: "All active" },
  { value: "queued", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "printing", label: "Printing" },
  { value: "printed", label: "Ready" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export type ShopkeeperDashboardProps = UseShopkeeperDashboardDeps;

export function ShopkeeperDashboard(props: ShopkeeperDashboardProps) {
  const statusFilterId = useId();
  const state = useShopkeeperDashboard(props);

  const {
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
  } = state;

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
                <Link href="/shopkeeper/login" className={styles.primaryLinkButton}>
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
                  Development-only UI inspection loads isolated sample preview
                  state without real authentication or protected API access.
                </p>
              )}
            </div>
          </Card>
        </main>
      </>
    );
  }

  const sections: AdminSectionItem[] = [
    { id: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
    {
      id: "queue",
      label: "Live Print Queue",
      icon: ClipboardList,
      badge: queueLoadedOnce ? String(orders.length) : undefined,
    },
    { id: "payments", label: "Payments", icon: CreditCard },
    {
      id: "history",
      label: "Order History",
      icon: History,
      badge: historyOrders.length > 0 ? String(historyOrders.length) : undefined,
    },
    { id: "qr", label: "Shop QR Code", icon: QrCode },
    { id: "pricing", label: "Pricing Management", icon: IndianRupee },
    { id: "printers", label: "Printer Management", icon: Sliders },
    { id: "profile", label: "Shop Profile", icon: Store },
  ];

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  const combinedOrders = [...orders, ...historyOrders];

  const renderQueuePanel = () => (
    <div
      className={[
        styles.queueSplit,
        !selectedOrder ? styles.queueSplitEmpty : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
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

        {queueError && queueLoadedOnce && !devPreviewActive && (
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
            onSelectOrder={(order) => setSelectedOrderId(order.id)}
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
      shopEmail={profile?.email}
      availability={overviewData?.availability}
      notifications={overviewData?.notifications}
      currentPath="/shopkeeper/dashboard"
      pageTitle="Shopkeeper Dashboard"
      sections={sections}
      activeSection={activeSection}
      onSelectSection={(id) => setActiveSection(id as DashboardSectionId)}
      devPreviewActive={devPreviewActive}
      onLogout={() => void handleLogout()}
      isLoggingOut={isLoggingOut}
    >
      <div className={styles.dashboard}>
        {devPreviewActive && (
          <div role="status" className={styles.devPreviewBanner}>
            <div className={styles.devBannerText}>
              <Eye size={18} aria-hidden="true" />
              <span>
                <strong>Development Mode:</strong> Isolated development preview
                data is active. Protected backend APIs and real customer
                documents remain inaccessible.
              </span>
            </div>
            <Link href="/shopkeeper/login" className={styles.devLoginLink}>
              Sign in with real account
            </Link>
          </div>
        )}

        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.heading}>
              {sections.find((s) => s.id === activeSection)?.label ??
                "Dashboard Overview"}
            </h1>
            <p className={styles.subheading}>
              {activeSection === "overview"
                ? "Monitor today’s print orders, revenue, live queue, and shop availability."
                : "Manage print queues, payments, shop QR code, pricing rules, printers, and account settings."}
            </p>
          </div>

          {!devPreviewActive && (
            <Button
              type="button"
              variant="secondary"
              loading={queueLoading || overviewLoading}
              onClick={refreshAll}
            >
              <RefreshCw size={16} aria-hidden="true" />
              {queueLoading || overviewLoading ? "Refreshing…" : "Refresh data"}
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
          <DashboardOverview
            loading={overviewLoading}
            error={overviewError}
            overview={overviewData}
            orders={orders}
            historyOrders={historyOrders}
            qrData={qrData}
            devPreviewActive={devPreviewActive}
            onRetry={() => {
              void fetchOverviewData();
              void fetchQueueData({ manual: true });
            }}
            onSelectSection={setActiveSection}
            onViewOrder={(order) => {
              setSelectedOrderId(order.id);
              setActiveSection("queue");
            }}
          />
        )}

        {activeSection === "queue" && renderQueuePanel()}

        {activeSection === "payments" && (
          <Card as="section" aria-labelledby="payments-heading">
            <div className={styles.queuePreviewHeader}>
              <div>
                <h2 id="payments-heading" className={styles.qrBannerTitle}>
                  Payments ledger
                </h2>
                <p className={styles.mutedText}>
                  Verified online payments and pending Pay at Shop collections
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setActiveSection("overview")}
              >
                Back to overview
              </Button>
            </div>

            {combinedOrders.length === 0 ? (
              <p className={styles.mutedText}>
                Payment records will appear once orders are received.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "0.875rem",
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--color-border)" }}>Token</th>
                      <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--color-border)" }}>Document</th>
                      <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--color-border)" }}>Method</th>
                      <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--color-border)" }}>Amount</th>
                      <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--color-border)" }}>Payment status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {combinedOrders.map((order) => (
                      <tr key={order.id}>
                        <td style={{ padding: "0.75rem", borderBottom: "1px solid var(--color-border)" }} className="utp-tabular">
                          <strong>{order.token}</strong>
                        </td>
                        <td style={{ padding: "0.75rem", borderBottom: "1px solid var(--color-border)" }}>
                          {order.fileName?.trim() || order.fileType}
                        </td>
                        <td style={{ padding: "0.75rem", borderBottom: "1px solid var(--color-border)" }}>
                          {order.paymentMethodLabel ||
                            (order.cashDue ? "Pay at Shop" : "Online Payment")}
                        </td>
                        <td style={{ padding: "0.75rem", borderBottom: "1px solid var(--color-border)" }} className="utp-tabular">
                          {order.formattedTotal || order.cashDueAmount || "—"}
                        </td>
                        <td style={{ padding: "0.75rem", borderBottom: "1px solid var(--color-border)" }}>
                          <StatusBadge
                            label={order.paymentStatusLabel}
                            variant={
                              order.paymentStatus === "paid"
                                ? "success"
                                : order.paymentStatus === "failed"
                                  ? "danger"
                                  : "warning"
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {activeSection === "history" && (
          <div className={styles.queueSplit}>
            <div className={styles.queuePrimary}>
              <OrderHistoryPanel
                loading={historyLoading}
                error={devPreviewActive ? null : historyError}
                orders={historyOrders}
                selectedOrderId={selectedOrderId}
                onRetryLoad={() => void fetchHistoryData()}
                onSelectOrder={(order) => setSelectedOrderId(order.id)}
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

        {activeSection === "printers" && (
          <PrinterList
            loading={printersLoading}
            error={devPreviewActive ? null : printersError}
            printers={printers}
            onRetryLoad={() => void fetchPrintersData()}
            onTogglePrinter={handleTogglePrinter}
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
