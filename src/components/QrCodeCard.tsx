"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Printer, RotateCcw, Share2 } from "lucide-react";
import { normalizeCustomerUploadUrl } from "@/lib/customerApi";
import type { ShopQrData } from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import styles from "./QrCodeCard.module.css";

export interface QrCodeCardProps {
  loading: boolean;
  error: string | null;
  qrData: ShopQrData | null;
  onRetryLoad: () => void;
}

function buildDownloadFilename(shopSlug?: string): string {
  const sanitized = shopSlug
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return sanitized ? `utp-qr-${sanitized}.png` : "utp-shop-qr.png";
}

export function QrCodeCard({
  loading,
  error,
  qrData,
  onRetryLoad,
}: QrCodeCardProps) {
  const [generatedDataUrl, setGeneratedDataUrl] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const canonicalUrl = normalizeCustomerUploadUrl(qrData?.customerUploadUrl);
  const apiQrImageUrl = qrData?.qrImageUrl?.trim() || "";

  useEffect(() => {
    let active = true;

    if (!canonicalUrl || apiQrImageUrl) {
      setGeneratedDataUrl(null);
      setGenerationError(null);
      return;
    }

    QRCode.toDataURL(canonicalUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: "M",
    })
      .then((dataUrl) => {
        if (!active) return;
        setGeneratedDataUrl(dataUrl);
        setGenerationError(null);
      })
      .catch(() => {
        if (!active) return;
        setGeneratedDataUrl(null);
        setGenerationError("Unable to render QR code preview.");
      });

    return () => {
      active = false;
    };
  }, [canonicalUrl, apiQrImageUrl]);

  const previewSrc = apiQrImageUrl || generatedDataUrl || "";
  const hasDestination = Boolean(canonicalUrl);

  const handleDownload = async () => {
    if (!previewSrc || isDownloading) return;

    setDownloadError(null);
    setShareFeedback(null);
    setIsDownloading(true);

    try {
      const filename = buildDownloadFilename(qrData?.shopSlug);

      if (previewSrc.startsWith("data:")) {
        const link = document.createElement("a");
        link.href = previewSrc;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }

      const response = await fetch(previewSrc);
      if (!response.ok) {
        throw new Error("Failed to download QR image");
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      try {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      setDownloadError("Unable to download QR code. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrintQr = () => {
    if (!previewSrc) return;
    setDownloadError(null);
    setShareFeedback(null);

    const printWindow = window.open("", "_blank", "width=520,height=640");
    if (!printWindow) {
      window.print();
      return;
    }

    const doc = printWindow.document;
    doc.title = "UTP Shop QR Code";

    const container = doc.createElement("div");
    container.style.fontFamily = "system-ui, sans-serif";
    container.style.textAlign = "center";
    container.style.padding = "32px";
    container.style.color = "#14213d";

    const heading = doc.createElement("h1");
    heading.textContent = qrData?.shopName?.trim() || "UTP Upload & Take Print";
    heading.style.margin = "0 0 8px";
    heading.style.fontSize = "24px";

    const caption = doc.createElement("p");
    caption.textContent = "Scan this QR code to upload documents for printing";
    caption.style.margin = "0 0 20px";
    caption.style.fontSize = "14px";

    const img = doc.createElement("img");
    img.src = previewSrc;
    img.alt = "Shop QR code";
    img.style.width = "260px";
    img.style.height = "260px";
    img.style.display = "block";
    img.style.margin = "0 auto 16px";

    const urlText = doc.createElement("p");
    urlText.textContent = canonicalUrl;
    urlText.style.fontSize = "12px";
    urlText.style.wordBreak = "break-all";

    container.append(heading, caption, img, urlText);
    doc.body.appendChild(container);

    img.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
    if (img.complete) {
      printWindow.focus();
      printWindow.print();
    }
  };

  const handleShareOrCopy = async () => {
    if (!canonicalUrl) return;
    setDownloadError(null);

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: qrData?.shopName?.trim()
            ? `${qrData.shopName.trim()} — UTP Print Upload`
            : "UTP Print Upload",
          url: canonicalUrl,
        });
        setShareFeedback("Shared");
        return;
      }

      await navigator.clipboard.writeText(canonicalUrl);
      setShareFeedback("Link copied");
    } catch {
      try {
        await navigator.clipboard.writeText(canonicalUrl);
        setShareFeedback("Link copied");
      } catch {
        setDownloadError("Unable to copy upload link from this browser.");
      }
    }
  };

  const supportsNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <Card as="section" aria-labelledby="qr-code-heading">
      <h2 id="qr-code-heading" className={styles.title}>
        Shop QR code
      </h2>

      {loading && <p className={styles.mutedText}>Loading shop QR code…</p>}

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

      {!loading && !error && !hasDestination && (
        <p className={styles.mutedText}>
          Shop QR code is unavailable because no customer upload URL has been
          loaded for this shop yet.
        </p>
      )}

      {!loading && !error && hasDestination && (
        <div className={styles.content}>
          <div className={styles.shopMeta}>
            {qrData?.shopName?.trim() && (
              <p className={styles.shopName}>{qrData.shopName.trim()}</p>
            )}
            <p className={styles.shopUrl}>{canonicalUrl}</p>
          </div>

          {generationError ? (
            <p role="alert" className={styles.errorText}>
              {generationError}
            </p>
          ) : previewSrc ? (
            <div className={styles.previewFrame}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewSrc}
                alt={
                  qrData?.shopName?.trim()
                    ? `QR code for ${qrData.shopName.trim()}`
                    : "Shop upload QR code"
                }
                className={styles.qrImage}
              />
            </div>
          ) : (
            <p className={styles.mutedText}>Generating QR preview…</p>
          )}

          {downloadError && (
            <p role="alert" className={styles.errorText}>
              {downloadError}
            </p>
          )}

          {shareFeedback && (
            <p role="status" className={styles.successText}>
              <Check size={15} aria-hidden="true" />
              <span>{shareFeedback}</span>
            </p>
          )}

          <div className={styles.actionsRow}>
            <Button
              type="button"
              variant="primary"
              disabled={!previewSrc || isDownloading}
              loading={isDownloading}
              onClick={() => void handleDownload()}
            >
              <Download size={16} aria-hidden="true" />
              {isDownloading ? "Downloading…" : "Download QR code"}
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={!previewSrc}
              onClick={handlePrintQr}
            >
              <Printer size={16} aria-hidden="true" />
              Print QR
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={!canonicalUrl}
              onClick={() => void handleShareOrCopy()}
            >
              {supportsNativeShare ? (
                <Share2 size={16} aria-hidden="true" />
              ) : (
                <Copy size={16} aria-hidden="true" />
              )}
              {supportsNativeShare ? "Share link" : "Copy link"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
