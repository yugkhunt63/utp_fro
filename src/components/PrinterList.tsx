"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Printer, RotateCcw } from "lucide-react";
import type {
  ShopPrinterSettings,
  StatusBadgeVariant,
  UpdatePrinterEnabledResult,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import styles from "./PrinterList.module.css";

export interface PrinterListProps {
  loading: boolean;
  error: string | null;
  printers: ShopPrinterSettings[];
  onRetryLoad: () => void;
  onTogglePrinter: (
    printerId: string,
    nextEnabled: boolean
  ) => Promise<UpdatePrinterEnabledResult>;
}

function getStatusVariant(printer: ShopPrinterSettings): StatusBadgeVariant {
  if (printer.connectionStatusVariant) {
    return printer.connectionStatusVariant;
  }
  const normalized = printer.connectionStatus.trim().toLowerCase();
  if (normalized.includes("online") || normalized.includes("ready")) {
    return "success";
  }
  if (normalized.includes("offline") || normalized.includes("error")) {
    return "danger";
  }
  if (normalized.includes("busy") || normalized.includes("warn")) {
    return "warning";
  }
  return "neutral";
}

function formatColorCapability(printer: ShopPrinterSettings): string {
  const parts: string[] = [];
  if (printer.supportsColor) parts.push("Colour");
  if (printer.supportsBw) parts.push("Black & white");
  return parts.length > 0 ? parts.join(", ") : "None listed";
}

export function PrinterList({
  loading,
  error,
  printers,
  onRetryLoad,
  onTogglePrinter,
}: PrinterListProps) {
  const pendingPrintersRef = useRef<Set<string>>(new Set());
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [failedUpdates, setFailedUpdates] = useState<
    Record<string, { message: string; targetEnabled: boolean } | undefined>
  >({});

  const performToggle = async (printerId: string, targetEnabled: boolean) => {
    if (pendingPrintersRef.current.has(printerId)) {
      return;
    }

    pendingPrintersRef.current.add(printerId);
    setPendingIds((prev) => ({ ...prev, [printerId]: true }));
    setFailedUpdates((prev) => ({ ...prev, [printerId]: undefined }));

    try {
      const result = await onTogglePrinter(printerId, targetEnabled);
      if (result.status !== "success" && result.status !== "unauthorized") {
        setFailedUpdates((prev) => ({
          ...prev,
          [printerId]: {
            message: result.message,
            targetEnabled,
          },
        }));
      }
    } catch {
      setFailedUpdates((prev) => ({
        ...prev,
        [printerId]: {
          message: "Unable to update printer availability. Please try again.",
          targetEnabled,
        },
      }));
    } finally {
      pendingPrintersRef.current.delete(printerId);
      setPendingIds((prev) => ({ ...prev, [printerId]: false }));
    }
  };

  return (
    <Card as="section" aria-labelledby="printer-list-heading">
      <h2 id="printer-list-heading" className={styles.title}>
        Printers
      </h2>

      {loading && <p className={styles.mutedText}>Loading printers…</p>}

      {!loading && error && (
        <div className={styles.errorBox}>
          <p role="alert" className={styles.errorText}>
            {error}
          </p>
          <Button type="button" variant="secondary" onClick={onRetryLoad}>
            <RotateCcw size={16} aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && printers.length === 0 && (
        <p className={styles.mutedText}>No printers configured</p>
      )}

      {!loading && !error && printers.length > 0 && (
        <div className={styles.list}>
          {printers.map((printer) => {
            const isUpdating = Boolean(pendingIds[printer.id]);
            const failure = failedUpdates[printer.id];

            return (
              <div key={printer.id} className={styles.printerItem}>
                <div className={styles.printerTop}>
                  <div className={styles.printerHeading}>
                    <h3 className={styles.printerName}>
                      <Printer size={16} aria-hidden="true" />{" "}
                      <span>{printer.name}</span>
                    </h3>
                    <p className={styles.connectionType}>
                      Connection: {printer.connectionType}
                    </p>
                  </div>

                  <div className={styles.statusControls}>
                    <StatusBadge
                      label={printer.connectionStatus}
                      variant={getStatusVariant(printer)}
                      icon={
                        getStatusVariant(printer) === "success"
                          ? CheckCircle2
                          : AlertCircle
                      }
                    />

                    <button
                      type="button"
                      role="switch"
                      aria-checked={printer.enabled}
                      aria-label={`${printer.name} enabled`}
                      disabled={isUpdating}
                      onClick={() =>
                        void performToggle(printer.id, !printer.enabled)
                      }
                      className={styles.switchButton}
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          styles.switchTrack,
                          printer.enabled ? styles.switchTrackOn : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <span className={styles.switchThumb} />
                      </span>
                      <span>
                        {isUpdating
                          ? "Updating…"
                          : printer.enabled
                            ? "Enabled"
                            : "Disabled"}
                      </span>
                    </button>
                  </div>
                </div>

                <dl className={styles.detailsGrid}>
                  <div>
                    <dt className={styles.detailLabel}>Colour capability</dt>
                    <dd className={styles.detailValue}>
                      {formatColorCapability(printer)}
                    </dd>
                  </div>
                  <div>
                    <dt className={styles.detailLabel}>Duplex</dt>
                    <dd className={styles.detailValue}>
                      {printer.supportsDuplex
                        ? "Double-sided supported"
                        : "Single-sided only"}
                    </dd>
                  </div>
                  <div>
                    <dt className={styles.detailLabel}>Paper sizes</dt>
                    <dd className={styles.detailValue}>
                      {printer.supportedPaperSizes.length > 0
                        ? printer.supportedPaperSizes.join(", ")
                        : "None listed"}
                    </dd>
                  </div>
                </dl>

                {failure && (
                  <div role="alert" className={styles.printerError}>
                    <p className={styles.errorText}>
                      {failure.message} Last confirmed setting:{" "}
                      {printer.enabled ? "Enabled" : "Disabled"}.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isUpdating}
                      onClick={() =>
                        void performToggle(printer.id, failure.targetEnabled)
                      }
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                      Retry
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
