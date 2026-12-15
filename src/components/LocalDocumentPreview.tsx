"use client";

import { AlertCircle, ExternalLink, FileText, Image as ImageIcon } from "lucide-react";
import type { LocalSelectedDocument } from "@/types";
import { formatFileSize } from "./UploadDropzone";
import styles from "./LocalDocumentPreview.module.css";

export interface LocalDocumentPreviewProps {
  documents: LocalSelectedDocument[];
  activeDocumentId: string | null;
  onSelectDocument: (documentId: string) => void;
}

export function LocalDocumentPreview({
  documents,
  activeDocumentId,
  onSelectDocument,
}: LocalDocumentPreviewProps) {
  if (documents.length === 0) {
    return null;
  }

  const activeDoc =
    documents.find((doc) => doc.id === activeDocumentId) ?? documents[0];

  if (!activeDoc) return null;

  return (
    <section
      aria-labelledby="local-preview-heading"
      className={styles.panel}
    >
      <div className={styles.header}>
        <div className={styles.titleRow}>
          {activeDoc.previewKind === "image" ? (
            <ImageIcon size={18} className={styles.titleIcon} aria-hidden="true" />
          ) : (
            <FileText size={18} className={styles.titleIcon} aria-hidden="true" />
          )}
          <h3 id="local-preview-heading" className={styles.title}>
            Local document preview
          </h3>
        </div>

        {activeDoc.previewUrl && (
          <a
            href={activeDoc.previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.externalLink}
          >
            <span>Open full view</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>

      {documents.length > 1 && (
        <div
          role="tablist"
          aria-label="Preview selected document"
          className={styles.tabs}
        >
          {documents.map((doc, idx) => {
            const isActive = doc.id === activeDoc.id;
            return (
              <button
                key={doc.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectDocument(doc.id)}
                className={[
                  styles.tab,
                  isActive ? styles.tabActive : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="utp-tabular">{idx + 1}.</span>
                <span className={styles.tabName}>{doc.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className={styles.metaBar}>
        <span className={styles.metaChip}>{activeDoc.fileTypeLabel}</span>
        <span className={`${styles.metaChip} utp-tabular`}>
          {formatFileSize(activeDoc.size)}
        </span>
        <span className={`${styles.metaChip} utp-tabular`}>
          {activeDoc.pageCount !== null
            ? `${activeDoc.pageCount} ${activeDoc.pageCount === 1 ? "page" : "pages"}`
            : "Pages checked by server"}
        </span>
      </div>

      {activeDoc.validationError ? (
        <div role="alert" className={styles.errorBox}>
          <AlertCircle size={20} className={styles.errorIcon} aria-hidden="true" />
          <p className={styles.errorText}>{activeDoc.validationError}</p>
        </div>
      ) : activeDoc.previewUrl && activeDoc.previewKind === "image" ? (
        <div className={styles.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeDoc.previewUrl}
            alt={`Local preview of ${activeDoc.name}`}
            className={styles.previewImage}
          />
        </div>
      ) : activeDoc.previewUrl && activeDoc.previewKind === "pdf" ? (
        <div className={styles.frame}>
          <iframe
            src={activeDoc.previewUrl}
            title={`Local PDF preview of ${activeDoc.name}`}
            className={styles.previewIframe}
          />
        </div>
      ) : (
        <div className={styles.fallbackBox}>
          <p className={styles.mutedText}>
            Preview unavailable in this browser. The file is ready for upload.
          </p>
        </div>
      )}
    </section>
  );
}
