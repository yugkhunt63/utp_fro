"use client";

import { Pencil } from "lucide-react";
import type {
  ConfirmedPrintSettings,
  ConfirmedUploadReference,
  PrintQuoteData,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import styles from "./PriceSummary.module.css";

export interface PriceSummaryProps {
  shopName: string;
  upload: ConfirmedUploadReference;
  pageCount: number | null;
  settings: ConfirmedPrintSettings;
  quote: PrintQuoteData;
  editDisabled?: boolean;
  onEditPrintOptions: () => void;
}

function formatSelectedPages(
  settings: ConfirmedPrintSettings,
  pageCount: number | null
): string {
  if (settings.pageSelectionMode === "custom" && settings.customPageRange) {
    return settings.customPageRange;
  }
  return pageCount !== null ? `All pages (${pageCount})` : "All pages";
}

export function PriceSummary({
  shopName,
  upload,
  pageCount,
  settings,
  quote,
  editDisabled = false,
  onEditPrintOptions,
}: PriceSummaryProps) {
  return (
    <Card as="section" aria-labelledby="price-summary-heading">
      <div className={styles.header}>
        <h2 id="price-summary-heading" className={styles.title}>
          Order summary
        </h2>
        <Button
          type="button"
          variant="secondary"
          disabled={editDisabled}
          onClick={onEditPrintOptions}
        >
          <Pencil size={16} aria-hidden="true" />
          Edit print options
        </Button>
      </div>

      <dl className={styles.list}>
        <div className={styles.item}>
          <dt className={styles.label}>Shop</dt>
          <dd className={styles.value}>{shopName}</dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.label}>File</dt>
          <dd className={styles.value}>{upload.fileName}</dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.label}>Selected pages</dt>
          <dd className={styles.value}>
            {formatSelectedPages(settings, pageCount)}
          </dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.label}>Copies</dt>
          <dd className={styles.value}>{settings.copies}</dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.label}>Paper size</dt>
          <dd className={styles.value}>{settings.paperSize}</dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.label}>Colour mode</dt>
          <dd className={styles.value}>
            {settings.colorMode === "color" ? "Colour" : "Black & white"}
          </dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.label}>Sides</dt>
          <dd className={styles.value}>
            {settings.sides === "double" ? "Double-sided" : "Single-sided"}
          </dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.label}>Orientation</dt>
          <dd className={styles.value}>
            {settings.orientation === "landscape" ? "Landscape" : "Portrait"}
          </dd>
        </div>
      </dl>

      <div className={styles.totalRow}>
        <p className={styles.totalLabel}>
          Total ({quote.currencyCode})
        </p>
        <p className={`${styles.totalValue} utp-tabular`}>
          {quote.formattedTotal}
        </p>
      </div>
    </Card>
  );
}
