"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  CUSTOMER_DOCUMENT_ACCEPT,
  createLocalSelectedDocument,
  revokeLocalDocumentUrl,
  uploadMultipleShopDocuments,
} from "@/lib/customerApi";
import type {
  ConfirmedUploadReference,
  LocalSelectedDocument,
  UploadDocumentPayload,
  UploadDocumentResult,
  UploadProgressState,
} from "@/types";
import { Button } from "./Button";
import { LocalDocumentPreview } from "./LocalDocumentPreview";
import { StatusBadge } from "./StatusBadge";
import { TextField } from "./TextField";
import { UploadDropzone, formatFileSize } from "./UploadDropzone";
import { UploadProgress } from "./UploadProgress";
import styles from "./FileUploader.module.css";

const INITIAL_PROGRESS: UploadProgressState = {
  phase: "idle",
  loadedBytes: 0,
  totalBytes: null,
  percent: null,
};

export interface FileUploaderProps {
  shopLoaded: boolean;
  shopSlug?: string;
  allowLocalInspectionWhenOffline?: boolean;
  initialDocuments?: LocalSelectedDocument[];
  initialCustomerName?: string;
  confirmedUpload?: ConfirmedUploadReference | null;
  onDocumentsChange?: (documents: LocalSelectedDocument[]) => void;
  onUpload?: (payload: UploadDocumentPayload) => Promise<UploadDocumentResult>;
  onUploadConfirmed?: (
    upload: ConfirmedUploadReference,
    customerName?: string
  ) => void;
  onContinueToPrintSettings?: (params: {
    uploads: ConfirmedUploadReference[];
    documents: LocalSelectedDocument[];
    customerName?: string;
  }) => void;
  onResetUpload?: () => void;
}

export function FileUploader({
  shopLoaded,
  shopSlug = "",
  allowLocalInspectionWhenOffline = false,
  initialDocuments = [],
  initialCustomerName = "",
  onDocumentsChange,
  onUpload,
  onUploadConfirmed,
  onContinueToPrintSettings,
  onResetUpload,
}: FileUploaderProps) {
  const uploadingRef = useRef(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetIdRef = useRef<string | null>(null);
  const documentsRef = useRef<LocalSelectedDocument[]>(initialDocuments);

  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [documents, setDocuments] =
    useState<LocalSelectedDocument[]>(initialDocuments);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(
    initialDocuments[0]?.id ?? null
  );
  const [progress, setProgress] =
    useState<UploadProgressState>(INITIAL_PROGRESS);
  const [activeUploadFileName, setActiveUploadFileName] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    documentsRef.current = documents;
  }, [documents]);

  const commitDocuments = (next: LocalSelectedDocument[]) => {
    documentsRef.current = next;
    setDocuments(next);
    onDocumentsChange?.(next);
  };

  const handleAddFiles = async (files: File[]) => {
    if (files.length === 0) return;

    const prepared = await Promise.all(
      files.map((file) => createLocalSelectedDocument(file))
    );

    const next = [...documentsRef.current, ...prepared];
    commitDocuments(next);
    setActivePreviewId(prepared[0]?.id ?? null);
    setProgress(INITIAL_PROGRESS);
    setActiveUploadFileName("");
    setErrorMessage(null);
    setCanRetry(false);
  };

  const handleRemoveDocument = (docId: string) => {
    const target = documentsRef.current.find((d) => d.id === docId);
    if (target) {
      revokeLocalDocumentUrl(target.previewUrl);
    }

    const remaining = documentsRef.current.filter((d) => d.id !== docId);
    commitDocuments(remaining);

    if (activePreviewId === docId) {
      setActivePreviewId(remaining[0]?.id ?? null);
    }
    if (remaining.length === 0) {
      setProgress(INITIAL_PROGRESS);
      setErrorMessage(null);
      setCanRetry(false);
      onResetUpload?.();
    }
  };

  const handleRequestReplace = (docId: string) => {
    replaceTargetIdRef.current = docId;
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const replacementFile = event.target.files?.[0];
    event.target.value = "";
    const targetId = replaceTargetIdRef.current;
    replaceTargetIdRef.current = null;

    if (!replacementFile || !targetId) return;

    const nextDoc = await createLocalSelectedDocument(replacementFile);
    const oldDoc = documentsRef.current.find((d) => d.id === targetId);
    if (oldDoc) {
      revokeLocalDocumentUrl(oldDoc.previewUrl);
    }

    const next = documentsRef.current.map((doc) =>
      doc.id === targetId ? nextDoc : doc
    );
    commitDocuments(next);
    setActivePreviewId(nextDoc.id);
    setProgress(INITIAL_PROGRESS);
    setErrorMessage(null);
    setCanRetry(false);
  };

  const pickerEnabled = shopLoaded || allowLocalInspectionWhenOffline;
  const validDocuments = documents.filter((doc) => !doc.validationError);
  const invalidDocuments = documents.filter((doc) => Boolean(doc.validationError));
  const hasValidReadySelection =
    shopLoaded &&
    validDocuments.length > 0 &&
    invalidDocuments.length === 0 &&
    !isUploading;

  const executeUploadAndContinue = async () => {
    if (
      !hasValidReadySelection ||
      uploadingRef.current ||
      validDocuments.length === 0
    ) {
      return;
    }

    uploadingRef.current = true;
    setIsUploading(true);
    setErrorMessage(null);
    setCanRetry(false);

    const trimmedName = customerName.trim() || undefined;
    const effectiveSlug = shopSlug.trim() || validDocuments[0]?.uploadedReference?.shopSlug || "";

    // Fast path if every selected document already has a server upload confirmation
    const alreadyConfirmed = validDocuments
      .map((d) => d.uploadedReference)
      .filter((ref): ref is ConfirmedUploadReference => Boolean(ref));

    if (alreadyConfirmed.length === validDocuments.length) {
      uploadingRef.current = false;
      setIsUploading(false);
      if (onContinueToPrintSettings) {
        onContinueToPrintSettings({
          uploads: alreadyConfirmed,
          documents: validDocuments,
          customerName: trimmedName,
        });
      } else if (alreadyConfirmed[0]) {
        onUploadConfirmed?.(alreadyConfirmed[0], trimmedName);
      }
      return;
    }

    setActiveUploadFileName(validDocuments[0]?.name ?? "");
    setProgress({
      phase: "uploading",
      loadedBytes: 0,
      totalBytes: null,
      percent: null,
    });

    try {
      const result = await uploadMultipleShopDocuments({
        shopSlug: effectiveSlug,
        documents: validDocuments,
        customerName: trimmedName,
        uploadSingle: onUpload,
        onProgress: (batchProgress) => {
          setActiveUploadFileName(
            batchProgress.totalFiles > 1
              ? `${batchProgress.activeFileName} (${batchProgress.activeIndex + 1}/${batchProgress.totalFiles})`
              : batchProgress.activeFileName
          );
          setProgress(batchProgress.activeProgress);
        },
      });

      if (result.status === "confirmed") {
        const updatedDocs = validDocuments.map((doc, idx) => ({
          ...doc,
          uploadStatus: "confirmed" as const,
          uploadError: null,
          uploadedReference: result.uploads[idx] ?? doc.uploadedReference,
        }));

        commitDocuments(updatedDocs);
        setProgress({
          phase: "confirmed",
          loadedBytes: updatedDocs.reduce((sum, d) => sum + d.size, 0),
          totalBytes: updatedDocs.reduce((sum, d) => sum + d.size, 0),
          percent: 100,
        });

        if (onContinueToPrintSettings) {
          onContinueToPrintSettings({
            uploads: result.uploads,
            documents: updatedDocs,
            customerName: trimmedName,
          });
        } else if (result.uploads[0]) {
          onUploadConfirmed?.(result.uploads[0], trimmedName);
        }
        return;
      }

      const nextDocs = documentsRef.current.map((doc) => {
        if (doc.id === result.failedDocumentId) {
          return {
            ...doc,
            uploadStatus: "error" as const,
            uploadError: result.message,
          };
        }
        const matchedConfirmed = result.confirmedUploads.find(
          (u) => u.fileName === doc.name
        );
        if (matchedConfirmed) {
          return {
            ...doc,
            uploadStatus: "confirmed" as const,
            uploadError: null,
            uploadedReference: matchedConfirmed,
          };
        }
        return doc;
      });
      commitDocuments(nextDocs);

      setProgress({
        phase: "error",
        loadedBytes: 0,
        totalBytes: null,
        percent: null,
      });
      setErrorMessage(result.message);
      setCanRetry(result.status === "unavailable");
    } catch {
      setProgress({
        phase: "error",
        loadedBytes: 0,
        totalBytes: null,
        percent: null,
      });
      setErrorMessage("Upload connection failed. Please retry.");
      setCanRetry(true);
    } finally {
      uploadingRef.current = false;
      setIsUploading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void executeUploadAndContinue();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.form}>
      <input
        ref={replaceInputRef}
        type="file"
        accept={CUSTOMER_DOCUMENT_ACCEPT}
        hidden
        disabled={!pickerEnabled || isUploading}
        onChange={(event) => void handleReplaceFileChange(event)}
      />

      <UploadDropzone
        label="Select documents to print"
        accept={CUSTOMER_DOCUMENT_ACCEPT}
        multiple
        hasSelectedFiles={documents.length > 0}
        disabled={!pickerEnabled || isUploading}
        onFilesSelected={(files) => void handleAddFiles(files)}
      />

      {documents.length > 0 && (
        <div className={styles.documentsSection}>
          <div className={styles.documentsHeader}>
            <h2 className={styles.documentsTitle}>
              Selected documents ({documents.length})
            </h2>
            {invalidDocuments.length > 0 && (
              <p role="alert" className={styles.inlineWarning}>
                Remove or replace invalid files to continue.
              </p>
            )}
          </div>

          <ul className={styles.documentList}>
            {documents.map((doc) => {
              const isFocused =
                (activePreviewId ?? documents[0]?.id) === doc.id;
              const isInvalid = Boolean(doc.validationError);

              return (
                <li
                  key={doc.id}
                  className={[
                    styles.documentItem,
                    isInvalid ? styles.documentItemError : "",
                    isFocused && !isInvalid ? styles.documentItemActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div className={styles.documentTop}>
                    <div className={styles.documentMain}>
                      <span className={styles.docIconBox} aria-hidden="true">
                        {doc.previewKind === "image" ? (
                          <ImageIcon size={20} />
                        ) : (
                          <FileText size={20} />
                        )}
                      </span>
                      <div className={styles.docMeta}>
                        <p className={styles.docName}>{doc.name}</p>
                        <p className={styles.docSpecs}>
                          <span>{doc.fileTypeLabel}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="utp-tabular">
                            {formatFileSize(doc.size)}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="utp-tabular">
                            {doc.pageCount !== null
                              ? `${doc.pageCount} ${doc.pageCount === 1 ? "page" : "pages"}`
                              : "Pages checked on upload"}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className={styles.docStatus}>
                      {isInvalid ? (
                        <StatusBadge
                          variant="danger"
                          icon={AlertCircle}
                          label="Invalid file"
                        />
                      ) : doc.uploadStatus === "confirmed" ? (
                        <StatusBadge
                          variant="success"
                          icon={CheckCircle2}
                          label="Uploaded"
                        />
                      ) : doc.uploadStatus === "error" ? (
                        <StatusBadge
                          variant="danger"
                          icon={AlertCircle}
                          label="Upload failed"
                        />
                      ) : (
                        <StatusBadge
                          variant="info"
                          icon={CheckCircle2}
                          label="Ready"
                        />
                      )}
                    </div>
                  </div>

                  {doc.validationError && (
                    <p role="alert" className={styles.docErrorText}>
                      {doc.validationError}
                    </p>
                  )}

                  {doc.uploadError && !doc.validationError && (
                    <p role="alert" className={styles.docErrorText}>
                      {doc.uploadError}
                    </p>
                  )}

                  <div className={styles.docActions}>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isUploading}
                      onClick={() => setActivePreviewId(doc.id)}
                    >
                      <Eye size={15} aria-hidden="true" />
                      <span>Preview</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!pickerEnabled || isUploading}
                      onClick={() => handleRequestReplace(doc.id)}
                    >
                      <RefreshCw size={15} aria-hidden="true" />
                      <span>Replace</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isUploading}
                      onClick={() => handleRemoveDocument(doc.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Remove</span>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <LocalDocumentPreview
        documents={documents}
        activeDocumentId={activePreviewId}
        onSelectDocument={(docId) => setActivePreviewId(docId)}
      />

      <TextField
        label="Your name (optional)"
        type="text"
        name="customerName"
        autoComplete="name"
        placeholder="Leave blank for Guest"
        value={customerName}
        disabled={!pickerEnabled || isUploading}
        onChange={(event) => setCustomerName(event.target.value)}
      />

      {!shopLoaded && allowLocalInspectionWhenOffline && (
        <p role="status" className={styles.offlineHint}>
          Local file validation and preview are active. Connect the backend shop
          API to enable server upload and Continue to Print Settings.
        </p>
      )}

      <UploadProgress
        progress={progress}
        fileName={activeUploadFileName || documents[0]?.name || ""}
        errorMessage={errorMessage}
      />

      <div className={styles.actions}>
        {canRetry ? (
          <Button
            type="button"
            variant="primary"
            fullWidth
            loading={isUploading}
            disabled={!hasValidReadySelection}
            onClick={() => void executeUploadAndContinue()}
          >
            {!isUploading && <RotateCcw size={17} aria-hidden="true" />}
            <span>
              {isUploading ? "Uploading…" : "Retry & Continue to Print Settings"}
            </span>
          </Button>
        ) : (
          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={isUploading}
            disabled={!hasValidReadySelection}
          >
            {!isUploading && <ArrowRight size={17} aria-hidden="true" />}
            <span>
              {isUploading ? "Uploading documents…" : "Continue to Print Settings"}
            </span>
          </Button>
        )}
      </div>
    </form>
  );
}
