"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, FileText, RotateCcw, X } from "lucide-react";
import { fetchOrderDocumentPreview } from "@/lib/shopkeeperApi";
import type {
  FetchOrderPreviewResult,
  ShopOrder,
  ShopPrinter,
  UploadPreviewKind,
  UploadPreviewStatus,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import {
  OrderActions,
  type OpenOrderAction,
  type OrderActionFeedback,
  type OrderActionKind,
} from "./OrderActions";
import {
  getCustomerDisplayName,
  getOrderStatusIcon,
  getOrderStatusVariant,
  getPaymentStatusIcon,
  getPaymentStatusVariant,
  getPrintTypeDisplay,
} from "./OrdersTable";
import { StatusBadge } from "./StatusBadge";
import styles from "./OrderDetailDrawer.module.css";

export interface OrderDetailDrawerProps {
  order: ShopOrder | null;
  printers: ShopPrinter[];
  activeAction: OpenOrderAction | null;
  pendingOrderId: string | null;
  feedback: OrderActionFeedback | null;
  onClose?: () => void;
  onOpenAction: (order: ShopOrder, kind: OrderActionKind) => void;
  onCloseAction: () => void;
  onUpdateAction: (patch: Partial<OpenOrderAction>) => void;
  onSubmitPrint: (
    order: ShopOrder,
    printerId: string,
    isRetry: boolean
  ) => Promise<void>;
  onSubmitCancel: (order: ShopOrder) => Promise<void>;
  onSubmitCollect: (
    order: ShopOrder,
    pickupCode: string,
    cashConfirmed: boolean
  ) => Promise<void>;
  loadPreview?: (order: ShopOrder) => Promise<FetchOrderPreviewResult>;
}

export function OrderDetailDrawer({
  order,
  printers,
  activeAction,
  pendingOrderId,
  feedback,
  onClose,
  onOpenAction,
  onCloseAction,
  onUpdateAction,
  onSubmitPrint,
  onSubmitCancel,
  onSubmitCollect,
  loadPreview = fetchOrderDocumentPreview,
}: OrderDetailDrawerProps) {
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewKind, setPreviewKind] = useState<UploadPreviewKind | null>(null);
  const [previewStatus, setPreviewStatus] =
    useState<UploadPreviewStatus | null>(null);

  const loadOrderPreview = useCallback(
    async (target: ShopOrder) => {
      setPreviewLoading(true);
      setPreviewError(null);
      try {
        const result = await loadPreview(target);
        if (result.status === "success") {
          setPreviewUrl(result.previewUrl);
          setPreviewKind(result.previewKind);
          setPreviewStatus(result.previewStatus);
        } else if (result.status === "unavailable") {
          setPreviewUrl(null);
          setPreviewKind(null);
          setPreviewStatus(null);
          setPreviewError(result.message);
        }
      } catch {
        setPreviewError("Unable to load document preview.");
      } finally {
        setPreviewLoading(false);
      }
    },
    [loadPreview]
  );

  useEffect(() => {
    if (!order) {
      setPreviewUrl(null);
      setPreviewError(null);
      setPreviewKind(null);
      setPreviewStatus(null);
      return;
    }

    if (order.previewUrl) {
      setPreviewUrl(order.previewUrl);
      setPreviewKind(order.previewKind ?? null);
      setPreviewStatus(order.previewStatus ?? "ready");
      setPreviewError(null);
      setPreviewLoading(false);
      return;
    }

    void loadOrderPreview(order);
  }, [order, loadOrderPreview]);

  if (!order) {
    return (
      <Card
        as="section"
        aria-label="Order details"
        className={styles.emptyCard}
      >
        <div className={styles.emptyState}>
          <div className={styles.emptyHeader}>
            <FileText size={18} className={styles.emptyIcon} aria-hidden="true" />
            <h2 className={styles.emptyTitle}>Order details &amp; preview</h2>
          </div>
          <p className={styles.emptyText}>
            Select an order to view its details and preview.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card as="section" aria-labelledby="order-detail-heading">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Selected order</p>
          <h2 id="order-detail-heading" className={`${styles.title} utp-tabular`}>
            Token {order.token}
          </h2>
        </div>

        {onClose && (
          <button
            type="button"
            aria-label="Close order details"
            onClick={onClose}
            className={styles.closeButton}
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={styles.badges}>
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

      <dl className={styles.specGrid}>
        <div className={styles.specItem}>
          <dt className={styles.specLabel}>Customer</dt>
          <dd className={styles.specValue}>
            {getCustomerDisplayName(order.customerName)}
          </dd>
        </div>
        <div className={styles.specItem}>
          <dt className={styles.specLabel}>Document</dt>
          <dd className={styles.specValue}>
            {order.fileName?.trim() || order.fileType}
          </dd>
        </div>
        <div className={styles.specItem}>
          <dt className={styles.specLabel}>Print mode</dt>
          <dd className={styles.specValue}>{getPrintTypeDisplay(order)}</dd>
        </div>
        <div className={styles.specItem}>
          <dt className={styles.specLabel}>Selected pages</dt>
          <dd className={`${styles.specValue} utp-tabular`}>
            {order.selectedPages}
          </dd>
        </div>
        <div className={styles.specItem}>
          <dt className={styles.specLabel}>Copies</dt>
          <dd className={`${styles.specValue} utp-tabular`}>
            {order.copies ?? "—"}
          </dd>
        </div>
        <div className={styles.specItem}>
          <dt className={styles.specLabel}>Paper / Sides</dt>
          <dd className={styles.specValue}>
            {[
              order.paperSize ?? null,
              order.sides === "double"
                ? "Double-sided"
                : order.sides === "single"
                  ? "Single-sided"
                  : null,
            ]
              .filter(Boolean)
              .join(" · ") || "Standard"}
          </dd>
        </div>
        {order.formattedTotal && (
          <div className={styles.specItem}>
            <dt className={styles.specLabel}>Order total</dt>
            <dd className={`${styles.specValue} utp-tabular`}>
              {order.formattedTotal}
            </dd>
          </div>
        )}
        {order.printerName && (
          <div className={styles.specItem}>
            <dt className={styles.specLabel}>Assigned printer</dt>
            <dd className={styles.specValue}>{order.printerName}</dd>
          </div>
        )}
      </dl>

      <div className={styles.previewSection}>
        <div className={styles.previewHeader}>
          <h3 className={styles.subTitle}>Document preview</h3>
          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.previewExternalLink}
            >
              <span>Open in new tab</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>

        {previewLoading && (
          <div className={styles.previewPlaceholder}>
            <p className={styles.mutedText}>Loading printable preview…</p>
          </div>
        )}

        {!previewLoading && previewError && (
          <div className={styles.previewPlaceholder}>
            <p role="alert" className={styles.errorText}>
              {previewError}
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void loadOrderPreview(order)}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Retry preview
            </Button>
          </div>
        )}

        {!previewLoading && !previewError && previewStatus === "processing" && (
          <div className={styles.previewPlaceholder}>
            <p className={styles.mutedText}>
              Document preview is still processing on the server.
            </p>
          </div>
        )}

        {!previewLoading && !previewError && previewUrl && (
          <div className={styles.previewFrame}>
            {previewKind === "image" ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={previewUrl}
                alt={`Printable preview for token ${order.token}`}
                className={styles.previewImage}
              />
            ) : (
              <iframe
                src={previewUrl}
                title={`Document preview for token ${order.token}`}
                className={styles.previewIframe}
              />
            )}
          </div>
        )}

        {!previewLoading &&
          !previewError &&
          !previewUrl &&
          previewStatus !== "processing" && (
            <div className={styles.previewPlaceholder}>
              <p className={styles.mutedText}>
                No document preview URL is available for this order yet.
              </p>
            </div>
          )}
      </div>

      <div className={styles.actionsSection}>
        <h3 className={styles.subTitle}>Status management</h3>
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
          onSubmitCollect={onSubmitCollect}
        />
      </div>
    </Card>
  );
}
