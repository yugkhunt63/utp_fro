"use client";

import { FileText, FolderOpen, MapPin, Pencil, Store } from "lucide-react";
import { computeOrderSummaryTotals, countSelectedPagesInRange } from "@/lib/customerApi";
import type {
  ConfirmedPrintSettings,
  ConfirmedUploadReference,
  OrderDocumentSummaryItem,
  PrintQuoteData,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { formatFileSize } from "./UploadDropzone";
import styles from "./PriceSummary.module.css";

export interface PriceSummaryProps {
  shopName?: string;
  shopAddress?: string;
  customerName?: string;
  upload: ConfirmedUploadReference;
  pageCount: number | null;
  settings: ConfirmedPrintSettings;
  quote: PrintQuoteData | null;
  documentItems?: OrderDocumentSummaryItem[];
  editDisabled?: boolean;
  onEditDocuments?: () => void;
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
  shopAddress,
  customerName,
  upload,
  pageCount,
  settings,
  quote,
  documentItems,
  editDisabled = false,
  onEditDocuments,
  onEditPrintOptions,
}: PriceSummaryProps) {
  const resolvedItems: OrderDocumentSummaryItem[] =
    documentItems && documentItems.length > 0
      ? documentItems
      : [
          {
            documentId: upload.uploadId || "primary-doc",
            uploadId: upload.uploadId,
            fileName: upload.fileName,
            fileSize: 0,
            pageCount,
            settings,
            quote,
          },
        ];

  const totals = computeOrderSummaryTotals(resolvedItems);

  return (
    <Card as="section" aria-labelledby="price-summary-heading">
      <div className={styles.header}>
        <div>
          <h2 id="price-summary-heading" className={styles.title}>
            Order summary
          </h2>
          <p className={styles.subtitle}>
            Review your printing shop, documents, print settings, and total
            payable amount before confirming.
          </p>
        </div>

        <div className={styles.editActions}>
          {onEditDocuments && (
            <Button
              type="button"
              variant="secondary"
              disabled={editDisabled}
              onClick={onEditDocuments}
            >
              <FolderOpen size={16} aria-hidden="true" />
              <span>Edit Documents</span>
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            disabled={editDisabled}
            onClick={onEditPrintOptions}
          >
            <Pencil size={16} aria-hidden="true" />
            <span>Edit Print Settings</span>
          </Button>
        </div>
      </div>

      {/* Shop & Customer Metadata */}
      <div className={styles.shopBox}>
        <div className={styles.shopRow}>
          <Store size={17} className={styles.shopIcon} aria-hidden="true" />
          <div>
            <p className={styles.shopName}>
              {shopName?.trim() || "Shop information unavailable"}
            </p>
            {shopAddress?.trim() && (
              <p className={styles.shopAddress}>
                <MapPin size={13} aria-hidden="true" />
                <span>{shopAddress.trim()}</span>
              </p>
            )}
          </div>
        </div>
        <p className={styles.customerLine}>
          Customer: <strong>{customerName?.trim() || "Guest"}</strong>
        </p>
      </div>

      {/* Aggregate Totals Bar */}
      <dl className={styles.totalsGrid} aria-label="Order print totals">
        <div className={styles.totalStatCard}>
          <dt className={styles.label}>Documents</dt>
          <dd className={`${styles.statValue} utp-tabular`}>
            {totals.totalDocuments}
          </dd>
        </div>
        <div className={styles.totalStatCard}>
          <dt className={styles.label}>Selected pages</dt>
          <dd className={`${styles.statValue} utp-tabular`}>
            {totals.totalSelectedPages !== null
              ? totals.totalSelectedPages
              : "Server checked"}
          </dd>
        </div>
        <div className={styles.totalStatCard}>
          <dt className={styles.label}>Total copies</dt>
          <dd className={`${styles.statValue} utp-tabular`}>
            {totals.totalCopies}
          </dd>
        </div>
        <div className={styles.totalStatCard}>
          <dt className={styles.label}>Printable sides</dt>
          <dd className={`${styles.statValue} utp-tabular`}>
            {totals.totalPrintableSides !== null
              ? totals.totalPrintableSides
              : "Server checked"}
          </dd>
        </div>
      </dl>

      {/* Per-Document Breakdown */}
      <div className={styles.breakdownSection}>
        <h3 className={styles.breakdownHeading}>Document breakdown</h3>
        <ul className={styles.documentList}>
          {resolvedItems.map((item, idx) => {
            const selectedCount = countSelectedPagesInRange(
              item.settings,
              item.pageCount
            );
            const docPrintableSides =
              selectedCount !== null
                ? selectedCount * item.settings.copies
                : null;

            return (
              <li key={item.documentId} className={styles.documentCard}>
                <div className={styles.docHeader}>
                  <div className={styles.docTitleWrap}>
                    <FileText
                      size={17}
                      className={styles.docIcon}
                      aria-hidden="true"
                    />
                    <div>
                      <p className={styles.docName}>
                        {resolvedItems.length > 1 ? `${idx + 1}. ` : ""}
                        {item.fileName}
                      </p>
                      <p className={styles.docMeta}>
                        {item.fileSize > 0 && (
                          <span className="utp-tabular">
                            {formatFileSize(item.fileSize)} &middot;{" "}
                          </span>
                        )}
                        <span className="utp-tabular">
                          {item.pageCount !== null
                            ? `${item.pageCount} ${item.pageCount === 1 ? "page" : "pages"}`
                            : "Pages checked by server"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className={`${styles.docPrice} utp-tabular`}>
                    {item.quote ? item.quote.formattedTotal : "Price pending"}
                  </p>
                </div>

                <dl className={styles.list}>
                  <div className={styles.item}>
                    <dt className={styles.label}>Print colour</dt>
                    <dd className={styles.value}>
                      {item.settings.colorMode === "color"
                        ? "Colour"
                        : "Black & white"}
                    </dd>
                  </div>
                  <div className={styles.item}>
                    <dt className={styles.label}>Paper size</dt>
                    <dd className={styles.value}>
                      {item.settings.paperSize || "Pending"}
                    </dd>
                  </div>
                  <div className={styles.item}>
                    <dt className={styles.label}>Copies</dt>
                    <dd className={`${styles.value} utp-tabular`}>
                      {item.settings.copies}
                    </dd>
                  </div>
                  <div className={styles.item}>
                    <dt className={styles.label}>Orientation</dt>
                    <dd className={styles.value}>
                      {item.settings.orientation === "landscape"
                        ? "Landscape"
                        : "Portrait"}
                    </dd>
                  </div>
                  <div className={styles.item}>
                    <dt className={styles.label}>Page range</dt>
                    <dd className={styles.value}>
                      {formatSelectedPages(item.settings, item.pageCount)}
                    </dd>
                  </div>
                  <div className={styles.item}>
                    <dt className={styles.label}>Print sides</dt>
                    <dd className={styles.value}>
                      {item.settings.sides === "double"
                        ? "Double-sided"
                        : "Single-sided"}
                      {docPrintableSides !== null
                        ? ` (${docPrintableSides} printable ${docPrintableSides === 1 ? "side" : "sides"})`
                        : ""}
                    </dd>
                  </div>
                  {item.settings.specialInstructions && (
                    <div className={styles.itemFull}>
                      <dt className={styles.label}>Special instructions</dt>
                      <dd className={styles.value}>
                        {item.settings.specialInstructions}
                      </dd>
                    </div>
                  )}
                </dl>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Total Payable Row */}
      <div className={styles.totalRow}>
        <p className={styles.totalLabel}>
          {quote
            ? `Total payable (${quote.currencyCode})`
            : "Total payable"}
        </p>
        <p className={`${styles.totalValue} utp-tabular`}>
          {quote ? quote.formattedTotal : "Unavailable"}
        </p>
      </div>
    </Card>
  );
}
