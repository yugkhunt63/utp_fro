"use client";

import { useId, useRef } from "react";
import type { ChangeEvent } from "react";
import { FileText, RefreshCw, UploadCloud } from "lucide-react";
import { Button } from "./Button";
import styles from "./UploadDropzone.module.css";

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export interface UploadDropzoneProps {
  label?: string;
  accept?: string;
  selectedFile: { name: string; size: number } | null;
  disabled?: boolean;
  onFileSelected: (file: File) => void;
}

export function UploadDropzone({
  label = "Choose document or image",
  accept = ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*",
  selectedFile,
  disabled = false,
  onFileSelected,
}: UploadDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div className={styles.wrapper}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        hidden
        disabled={disabled}
        onChange={handleChange}
      />

      {selectedFile ? (
        <div className={styles.fileCard}>
          <div className={styles.fileMeta}>
            <span className={styles.fileIcon} aria-hidden="true">
              <FileText size={22} />
            </span>
            <div className={styles.fileInfo}>
              <p className={styles.fileName}>{selectedFile.name}</p>
              <p className={styles.fileSize}>
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <RefreshCw size={16} aria-hidden="true" />
            <span>Change file</span>
          </Button>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className={styles.dropzone}
        >
          <span className={styles.iconCircle} aria-hidden="true">
            <UploadCloud size={26} />
          </span>
          <p className={styles.promptTitle}>Tap to select your file</p>
          <p className={styles.promptHint}>
            PDF, Word (.doc, .docx), or image
          </p>
        </button>
      )}
    </div>
  );
}
