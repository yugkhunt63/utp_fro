"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertCircle,
  Banknote,
  Bell,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Eye,
  IndianRupee,
  PackageCheck,
  Printer,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { normalizeCustomerUploadUrl } from "@/lib/customerApi";
import type {
  DashboardNotificationItem,
  DashboardOverviewData,
  DashboardSectionId,
  ShopOrder,
  ShopQrData,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { DashboardCharts } from "./DashboardCharts";
import { DashboardQueuePreview } from "./DashboardQueuePreview";
import { DashboardStatCard } from "./DashboardStatCard";
import { StatusBadge } from "./StatusBadge";
import styles from "./DashboardOverview.module.css";

export interface DashboardOverviewProps {
  loading: boolean;
  error: string | null;
  overview: DashboardOverviewData | null;
  orders: ShopOrder[];
  historyOrders: ShopOrder[];
  qrData: ShopQrData | null;
  devPreviewActive?: boolean;
  onRetry: () => void;
  onSelectSection: (section: DashboardSectionId) => void;
  onViewOrder: (order: ShopOrder) => void;
}

export function DashboardOverview({
  loading,
  error,
  overview,
  orders,
  historyOrders,
  qrData,
  devPreviewActive = false,
  onRetry,
  onSelectSection,
  onViewOrder,
}: DashboardOverviewProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedQrUrl, setCopiedQrUrl] = useState(false);

  const normalizedQrUrl = normalizeCustomerUploadUrl(qrData?.customerUploadUrl);
  const qrImgSrc = qrData?.qrImageUrl?.trim() || qrDataUrl || "";

  useEffect(() => {
    let active = true;
    if (!normalizedQrUrl || qrData?.qrImageUrl?.trim()) {
      setQrDataUrl(null);
      return;
    }

    QRCode.toDataURL(normalizedQrUrl, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });

    return () => {
      active = false;
    };
  }, [normalizedQrUrl, qrData?.qrImageUrl]);

  const handleCopyQrLink = async () => {
    if (!normalizedQrUrl || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(normalizedQrUrl);
      setCopiedQrUrl(true);
      setTimeout(() => setCopiedQrUrl(false), 2500);
    } catch {
      setCopiedQrUrl(false);
    }
  };

  const metrics = overview?.metrics;
  const displayCount = (value: number | undefined): string =>
    typeof value === "number" ? String(value) : "—";

  const recentOrders: ShopOrder[] = [...orders, ...historyOrders].slice(0, 6);
  const notifications: DashboardNotificationItem[] =
    overview?.notifications ?? [];
  const availability = overview?.availability;

  return (
    <div className={styles.stack}>
      {error && !devPreviewActive && (
        <div role="alert" className={styles.errorBanner}>
          <p className={styles.errorText}>
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </p>
          <Button type="button" variant="secondary" onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {/* Shop Availability Indicator */}
      <Card as="section" aria-label="Shop availability status">
        <div className={styles.availabilityBar}>
          <div className={styles.availabilityInfo}>
            <span
              className={
                availability?.isAvailable === false
                  ? styles.availabilityDotOffline
                  : styles.availabilityDotOnline
              }
              aria-hidden="true"
            />
            <div>
              <p className={styles.availabilityTitle}>
                Shop status: {availability?.label ?? "Status pending backend"}
              </p>
              <p className={styles.availabilityDetail}>
                {availability?.detail ||
                  "Customers can upload documents whenever at least one printer is enabled and online."}
              </p>
            </div>
          </div>

          <div className={styles.availabilityActions}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onSelectSection("printers")}
            >
              <Printer size={15} aria-hidden="true" />
              <span>Manage printers</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => onSelectSection("queue")}
            >
              <ClipboardList size={15} aria-hidden="true" />
              <span>Open Print Queue</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* 7 SaaS KPI Statistics Cards */}
      <section aria-label="Order and revenue statistics" className={styles.statsGrid}>
        <DashboardStatCard
          label="Today's Orders"
          value={displayCount(metrics?.todaysOrders)}
          helper="Total jobs received today"
          icon={ClipboardList}
          tone="neutral"
          loading={loading}
        />
        <DashboardStatCard
          label="Pending Orders"
          value={displayCount(metrics?.pendingOrders)}
          helper="Waiting to start printing"
          icon={Clock}
          tone="warning"
          loading={loading}
        />
        <DashboardStatCard
          label="Currently Printing"
          value={displayCount(metrics?.printingOrders)}
          helper="Active jobs on printers"
          icon={Printer}
          tone="primary"
          loading={loading}
        />
        <DashboardStatCard
          label="Ready for Collection"
          value={displayCount(metrics?.readyForCollection)}
          helper="Printed & waiting at counter"
          icon={PackageCheck}
          tone="success"
          loading={loading}
        />
        <DashboardStatCard
          label="Completed Orders"
          value={displayCount(metrics?.completedOrders)}
          helper="Collected by customers"
          icon={CheckCircle2}
          tone="success"
          loading={loading}
        />
        <DashboardStatCard
          label="Today's Revenue"
          value={metrics?.todaysRevenueFormatted ?? "—"}
          helper="Verified paid collections"
          icon={IndianRupee}
          tone="primary"
          loading={loading}
        />
        <DashboardStatCard
          label="Unpaid Amount"
          value={metrics?.unpaidAmountFormatted ?? "—"}
          helper="Pending Pay at Shop dues"
          icon={Banknote}
          tone="warning"
          loading={loading}
        />
      </section>

      {/* Weekly Order Analytics & Revenue Charts */}
      <DashboardCharts
        weeklyOrders={overview?.weeklyOrders ?? []}
        revenueSeries={overview?.revenueSeries ?? []}
        currencySymbol={overview?.currencySymbol ?? "₹"}
        loading={loading}
      />

      {/* Live Print Queue Preview */}
      <DashboardQueuePreview
        orders={orders}
        loading={loading}
        onOpenFullQueue={() => onSelectSection("queue")}
        onViewOrder={onViewOrder}
      />

      {/* Recent Orders Table + Quick-Access QR & Notifications */}
      <div className={styles.lowerGrid}>
        <Card as="section" aria-labelledby="recent-orders-heading">
          <div className={styles.cardHeader}>
            <div>
              <h2 id="recent-orders-heading" className={styles.cardTitle}>
                Recent orders
              </h2>
              <p className={styles.cardSubtitle}>
                Latest customer orders across active and completed jobs
              </p>
            </div>
            <Link
              href={
                devPreviewActive
                  ? "/shopkeeper/orders?devPreview=1"
                  : "/shopkeeper/orders"
              }
              className={styles.viewLinkButton}
              style={{ textDecoration: "none" }}
            >
              <span>All Orders</span>
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className={styles.emptyState}>
              No recent orders available yet.
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.recentTable}>
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Customer / Document</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Amount</th>
                    <th>Time</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="utp-tabular">
                        <strong>{order.token}</strong>
                      </td>
                      <td>
                        <div>{order.customerName?.trim() || "Guest"}</div>
                        <div className={styles.cardSubtitle}>
                          {order.fileName?.trim() || order.fileType}
                        </div>
                      </td>
                      <td>
                        <StatusBadge
                          label={order.orderStatusLabel}
                          variant={
                            order.orderStatus === "printed" ||
                            order.orderStatus === "collected"
                              ? "success"
                              : order.orderStatus === "printing" ||
                                  order.orderStatus === "accepted"
                                ? "info"
                                : order.orderStatus === "failed" ||
                                    order.orderStatus === "cancelled"
                                  ? "danger"
                                  : "warning"
                          }
                        />
                      </td>
                      <td>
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
                      <td className="utp-tabular">
                        {order.formattedTotal || order.cashDueAmount || "—"}
                      </td>
                      <td className="utp-tabular">{order.createdAt || "—"}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => onViewOrder(order)}
                          className={styles.viewLinkButton}
                        >
                          <Eye size={13} aria-hidden="true" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className={styles.sideStack}>
          {/* Shop QR Code Quick-Access */}
          <Card as="section" aria-labelledby="overview-qr-heading">
            <div className={styles.cardHeader}>
              <div>
                <h2 id="overview-qr-heading" className={styles.cardTitle}>
                  Shop QR code quick access
                </h2>
                <p className={styles.cardSubtitle}>
                  Share or print your shop upload QR code
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => onSelectSection("qr")}
              >
                Manage QR
              </Button>
            </div>

            <div className={styles.qrBox}>
              <div className={styles.qrPreviewRow}>
                {qrImgSrc ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={qrImgSrc}
                    alt="Shop QR preview"
                    className={styles.qrMiniImg}
                  />
                ) : (
                  <div className={styles.qrPlaceholder} aria-hidden="true">
                    <QrCode size={32} />
                  </div>
                )}

                <div>
                  <p className={styles.notifTitle}>
                    {qrData?.shopName?.trim() || "Customer upload destination"}
                  </p>
                  <p className={styles.qrUrl}>
                    {normalizedQrUrl ||
                      "QR link will appear once loaded from the backend."}
                  </p>
                </div>
              </div>

              <div className={styles.qrActions}>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!normalizedQrUrl}
                  onClick={() => void handleCopyQrLink()}
                >
                  {copiedQrUrl ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Copy size={15} aria-hidden="true" />
                  )}
                  <span>{copiedQrUrl ? "Copied link" : "Copy link"}</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => onSelectSection("qr")}
                >
                  <QrCode size={15} aria-hidden="true" />
                  <span>Open QR poster</span>
                </Button>
              </div>

              {copiedQrUrl && (
                <p role="status" className={styles.copyNotice}>
                  Customer upload link copied to clipboard.
                </p>
              )}
            </div>
          </Card>

          {/* Recent Notifications */}
          <Card as="section" aria-labelledby="overview-notifications-heading">
            <div className={styles.cardHeader}>
              <div>
                <h2
                  id="overview-notifications-heading"
                  className={styles.cardTitle}
                >
                  Recent notifications
                </h2>
                <p className={styles.cardSubtitle}>
                  Incoming orders and printer status alerts
                </p>
              </div>
            </div>

            {notifications.length === 0 ? (
              <div className={styles.emptyState}>
                No recent notifications right now.
              </div>
            ) : (
              <ul className={styles.notifList}>
                {notifications.map((item) => (
                  <li key={item.id} className={styles.notifItem}>
                    <Bell
                      size={16}
                      className={styles.notifIcon}
                      aria-hidden="true"
                    />
                    <div>
                      <p className={styles.notifTitle}>{item.title}</p>
                      <p className={styles.notifMsg}>{item.message}</p>
                      <p className={styles.notifTime}>{item.timeLabel}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
