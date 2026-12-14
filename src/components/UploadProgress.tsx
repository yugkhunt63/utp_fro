"use client";

import type { UploadProgressState } from "@/types";
import { StatusBadge } from "./StatusBadge";
import styles from "./UploadProgress.module.css";

export interface UploadProgressProps {
  progress: UploadProgressState;
  fileName: string;
  errorMessage?: string | null;
}

export function UploadProgress({
  progress,
  fileName,
  errorMessage,
}: UploadProgressProps) {
  if (progress.phase === "idle") {
    return null;
  }

  if (progress.phase === "error") {
    return (
      <div className={styles.container}>
        <p role="alert" className={styles.errorText}>
          {errorMessage || "Upload failed. Please try again."}
        </p>
      </div>
    );
  }

  if (progress.phase === "confirmed") {
    return (
      <div role="status" className={styles.container}>
        <div className={styles.row}>
          <StatusBadge variant="success" label="Upload confirmed" />
          <p className={styles.label}>{fileName}</p>
        </div>
      </div>
    );
  }

  const isWaiting = progress.phase === "waiting_confirmation";
  const isDeterminate = !isWaiting && progress.percent !== null;
  const clampedPercent =
    progress.percent !== null
      ? Math.max(0, Math.min(100, Math.round(progress.percent)))
      : null;

  return (
    <div className={styles.container}>
      <div className={styles.row}>
        <p role="status" className={styles.label}>
          {isWaiting ? "Waiting for confirmation" : `Uploading ${fileName}…`}
        </p>
        {isDeterminate && clampedPercent !== null && (
          <span className={styles.percent}>{clampedPercent}%</span>
        )}
      </div>

      <div
        role="progressbar"
        aria-label={
          isWaiting ? "Waiting for confirmation" : `Uploading ${fileName}`
        }
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={
          isWaiting
            ? 100
            : isDeterminate && clampedPercent !== null
              ? clampedPercent
              : undefined
        }
        className={styles.track}
      >
        {isWaiting ? (
          <div className={styles.fill} style={{ width: "100%" }} />
        ) : isDeterminate && clampedPercent !== null ? (
          <div className={styles.fill} style={{ width: `${clampedPercent}%` }} />
        ) : (
          <div className={styles.indeterminate} />
        )}
      </div>
    </div>
  );
}
