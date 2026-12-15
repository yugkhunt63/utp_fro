"use client";

import { useId, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { FileText, FolderOpen, RefreshCw, UploadCloud } from "lucide-react";
import { CUSTOMER_DOCUMENT_ACCEPT } from "@/lib/customerApi";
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
  multiple?: boolean;
  hasSelectedFiles?: boolean;
  selectedFile?: { name: string; size: number } | null;
  disabled?: boolean;
  onFileSelected?: (file: File) => void;
  onFilesSelected?: (files: File[]) => void;
}

export function UploadDropzone({
  label = "Upload documents",
  accept = CUSTOMER_DOCUMENT_ACCEPT,
  multiple = false,
  hasSelectedFiles = false,
  selectedFile = null,
  disabled = false,
  onFileSelected,
  onFilesSelected,
}: UploadDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const emitFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    if (onFilesSelected) {
      onFilesSelected(files);
    } else if (onFileSelected && files[0]) {
      onFileSelected(files[0]);
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    emitFiles(event.target.files);
    event.target.value = "";
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    emitFiles(event.dataTransfer.files);
  };

  const openPicker = () => {
    if (!disabled) {
      inputRef.current?.click();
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
        multiple={multiple}
        hidden
        disabled={disabled}
        onChange={handleChange}
      />

      {!multiple && selectedFile ? (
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
            onClick={openPicker}
          >
            <RefreshCw size={16} aria-hidden="true" />
            <span>Change file</span>
          </Button>
        </div>
      ) : (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={[
            styles.dropzone,
            isDragging ? styles.dropzoneDragging : "",
            disabled ? styles.dropzoneDisabled : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span className={styles.iconCircle} aria-hidden="true">
            <UploadCloud size={26} />
          </span>
          <p className={styles.promptTitle}>
            {isDragging
              ? "Drop your documents here"
              : hasSelectedFiles
                ? "Drag and drop more documents here"
                : "Drag and drop your documents here"}
          </p>
          <p className={styles.promptHint}>
            Supports multiple PDF, JPG, or PNG files
          </p>
          <Button
            type="button"
            variant={hasSelectedFiles ? "secondary" : "primary"}
            disabled={disabled}
            onClick={openPicker}
          >
            <FolderOpen size={17} aria-hidden="true" />
            <span>{hasSelectedFiles ? "Add More Files" : "Browse Files"}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
