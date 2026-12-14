"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { RotateCcw, Upload } from "lucide-react";
import type {
  ConfirmedUploadReference,
  UploadDocumentResult,
  UploadProgressState,
} from "@/types";
import { Button } from "./Button";
import { TextField } from "./TextField";
import { UploadDropzone } from "./UploadDropzone";
import { UploadProgress } from "./UploadProgress";
import styles from "./FileUploader.module.css";

const ACCEPTED_FILE_TYPES =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*";

const INITIAL_PROGRESS: UploadProgressState = {
  phase: "idle",
  loadedBytes: 0,
  totalBytes: null,
  percent: null,
};

export interface FileUploaderProps {
  shopLoaded: boolean;
  confirmedUpload: ConfirmedUploadReference | null;
  onUpload: (payload: {
    file: File;
    customerName?: string;
    onProgress: (progress: UploadProgressState) => void;
  }) => Promise<UploadDocumentResult>;
  onUploadConfirmed: (
    upload: ConfirmedUploadReference,
    customerName?: string
  ) => void;
  onResetUpload?: () => void;
}

export function FileUploader({
  shopLoaded,
  confirmedUpload,
  onUpload,
  onUploadConfirmed,
  onResetUpload,
}: FileUploaderProps) {
  const uploadingRef = useRef(false);

  const [customerName, setCustomerName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] =
    useState<UploadProgressState>(INITIAL_PROGRESS);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelected = (file: File) => {
    setSelectedFile(file);
    setProgress(INITIAL_PROGRESS);
    setErrorMessage(null);
    setCanRetry(false);
  };

  const executeUpload = async () => {
    if (!shopLoaded || !selectedFile || uploadingRef.current || isUploading) {
      return;
    }

    uploadingRef.current = true;
    setIsUploading(true);
    setErrorMessage(null);
    setCanRetry(false);
    setProgress({
      phase: "uploading",
      loadedBytes: 0,
      totalBytes: null,
      percent: null,
    });

    try {
      const trimmedName = customerName.trim();
      const result = await onUpload({
        file: selectedFile,
        customerName: trimmedName || undefined,
        onProgress: (nextProgress) => {
          setProgress(nextProgress);
        },
      });

      if (result.status === "confirmed") {
        setProgress({
          phase: "confirmed",
          loadedBytes: selectedFile.size,
          totalBytes: selectedFile.size,
          percent: 100,
        });
        onUploadConfirmed(result.upload, trimmedName || undefined);
        return;
      }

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
    void executeUpload();
  };

  const handleChooseAnother = () => {
    setSelectedFile(null);
    setProgress(INITIAL_PROGRESS);
    setErrorMessage(null);
    setCanRetry(false);
    onResetUpload?.();
  };

  if (confirmedUpload) {
    return (
      <div className={styles.confirmedCard}>
        <UploadProgress
          progress={{
            phase: "confirmed",
            loadedBytes: 0,
            totalBytes: null,
            percent: 100,
          }}
          fileName={confirmedUpload.fileName}
        />
        <p className={styles.confirmedText}>
          Your file is uploaded and ready for print options.
        </p>
        <Button
          type="button"
          variant="secondary"
          onClick={handleChooseAnother}
        >
          Upload another file
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.form}>
      <UploadDropzone
        label="Document or image"
        accept={ACCEPTED_FILE_TYPES}
        selectedFile={
          selectedFile
            ? { name: selectedFile.name, size: selectedFile.size }
            : null
        }
        disabled={!shopLoaded || isUploading}
        onFileSelected={handleFileSelected}
      />

      <TextField
        label="Your name (optional)"
        type="text"
        name="customerName"
        autoComplete="name"
        placeholder="Leave blank for Guest"
        value={customerName}
        disabled={!shopLoaded || isUploading}
        onChange={(event) => setCustomerName(event.target.value)}
      />

      <UploadProgress
        progress={progress}
        fileName={selectedFile?.name ?? ""}
        errorMessage={errorMessage}
      />

      <div className={styles.actions}>
        {canRetry ? (
          <Button
            type="button"
            variant="primary"
            fullWidth
            loading={isUploading}
            disabled={!shopLoaded || !selectedFile || isUploading}
            onClick={() => void executeUpload()}
          >
            {!isUploading && <RotateCcw size={17} aria-hidden="true" />}
            <span>{isUploading ? "Uploading…" : "Retry"}</span>
          </Button>
        ) : (
          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={isUploading}
            disabled={!shopLoaded || !selectedFile || isUploading}
          >
            {!isUploading && <Upload size={17} aria-hidden="true" />}
            <span>{isUploading ? "Uploading…" : "Upload file"}</span>
          </Button>
        )}
      </div>
    </form>
  );
}
