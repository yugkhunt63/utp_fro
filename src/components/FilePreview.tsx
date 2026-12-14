"use client";

import type { UploadPreviewData } from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import styles from "./FilePreview.module.css";

export interface FilePreviewProps {
  loading: boolean;
  error: string | null;
  preview: UploadPreviewData | null;
  fallbackFileName: string;
  onRetry: () => void;
}

export function FilePreview({
  loading,
  error,
  preview,
  fallbackFileName,
  onRetry,
}: FilePreviewProps) {
  const displayName = preview?.fileName || fallbackFileName;

  return (
    <Card as="section" aria-labelledby="file-preview-heading">
      <div className={styles.header}>
        <h2 id="file-preview-heading" className={styles.title}>
          Document preview
        </h2>
        {preview?.status === "processing" && (
          <StatusBadge variant="info" label="Processing preview" />
        )}
        {preview?.status === "ready" && preview.pageCount !== null && (
          <StatusBadge
            variant="neutral"
            label={`${preview.pageCount} page${preview.pageCount === 1 ? "" : "s"}`}
          />
        )}
      </div>

      {loading && (
        <p className={styles.mutedText}>Loading document preview…</p>
      )}

      {!loading && error && (
        <div className={styles.stateBox}>
          <p role="alert" className={styles.errorText}>
            {error}
          </p>
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && preview?.status === "processing" && (
        <div className={styles.stateBox}>
          <p className={styles.mutedText}>
            {preview.statusMessage ||
              "Preparing printable preview for your file…"}
          </p>
          <Button type="button" variant="secondary" onClick={onRetry}>
            Refresh preview
          </Button>
        </div>
      )}

      {!loading && !error && preview?.status === "failed" && (
        <div className={styles.stateBox}>
          <p role="alert" className={styles.errorText}>
            {preview.statusMessage || "Unable to prepare printable preview."}
          </p>
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && preview?.status === "ready" && (
        <>
          <div className={styles.meta}>
            <span className={styles.fileName}>{displayName}</span>
            {preview.pageCount !== null && (
              <span>
                {preview.pageCount} total page
                {preview.pageCount === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {preview.previewUrl ? (
            <div className={styles.previewBox}>
              {preview.previewKind === "pdf" ? (
                <iframe
                  title={`Printable preview for ${displayName}`}
                  src={preview.previewUrl}
                  className={styles.previewFrame}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.previewUrl}
                  alt={`Printable preview for ${displayName}`}
                  className={styles.previewImage}
                />
              )}
            </div>
          ) : (
            <p className={styles.mutedText}>
              Printable layout verified. Preview image is not available for this
              file.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
