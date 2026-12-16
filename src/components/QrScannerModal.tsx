"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import { AlertCircle, Camera, QrCode, RotateCcw, Store, X } from "lucide-react";
import { parseUtpShopSlugFromQr } from "@/lib/customerApi";
import { Button } from "./Button";
import styles from "./QrScannerModal.module.css";

export interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
}

type ScannerState =
  | { kind: "requesting" }
  | { kind: "scanning" }
  | { kind: "permission_denied"; message: string }
  | { kind: "camera_unavailable"; message: string }
  | { kind: "invalid_qr"; message: string; rawText: string };

export function QrScannerModal({ open, onClose }: QrScannerModalProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRequestRef = useRef<number | null>(null);
  const lastScanTimeRef = useRef(0);
  const activeRef = useRef(false);

  const [state, setState] = useState<ScannerState>({ kind: "requesting" });
  const [attemptKey, setAttemptKey] = useState(0);

  const stopCamera = useCallback(() => {
    if (frameRequestRef.current !== null) {
      window.cancelAnimationFrame(frameRequestRef.current);
      frameRequestRef.current = null;
    }

    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors during cleanup.
        }
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    activeRef.current = false;
    stopCamera();
    onClose();
  }, [onClose, stopCamera]);

  // Escape key handler
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose, open]);

  // Camera initialization + live QR decoding loop
  useEffect(() => {
    if (!open) {
      activeRef.current = false;
      stopCamera();
      return;
    }

    activeRef.current = true;
    setState({ kind: "requesting" });

    const startCamera = async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        if (!activeRef.current) return;
        setState({
          kind: "camera_unavailable",
          message:
            "Camera scanning is not available in this browser or context. Use Select Printing Shop or open the shop QR link directly.",
        });
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch (err) {
        if (
          err instanceof DOMException &&
          (err.name === "OverconstrainedError" || err.name === "ConstraintNotSatisfiedError")
        ) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } catch (fallbackErr) {
            handleCameraError(fallbackErr);
            return;
          }
        } else {
          handleCameraError(err);
          return;
        }
      }

      if (!activeRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Some browsers auto-play once metadata loads cleanly.
      }

      if (!activeRef.current) {
        stopCamera();
        return;
      }

      setState({ kind: "scanning" });
      scheduleNextFrame();
    };

    const handleCameraError = (err: unknown) => {
      if (!activeRef.current) return;
      const errName = err instanceof DOMException ? err.name : "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setState({
          kind: "permission_denied",
          message:
            "Camera permission was denied. Allow camera access in your browser settings and press Retry, or choose a printing shop manually.",
        });
        return;
      }

      setState({
        kind: "camera_unavailable",
        message:
          "No working camera was found or it is already in use by another app. You can still select a printing shop from the directory.",
      });
    };

    const scanFrame = (timestamp: number) => {
      if (!activeRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (
        video &&
        canvas &&
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        timestamp - lastScanTimeRef.current >= 90
      ) {
        lastScanTimeRef.current = timestamp;

        const targetWidth = Math.min(video.videoWidth, 640);
        const scale = targetWidth / video.videoWidth;
        const targetHeight = Math.max(1, Math.round(video.videoHeight * scale));

        if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
          canvas.width = targetWidth;
          canvas.height = targetHeight;
        }

        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
          const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
          const decoded = jsQR(imageData.data, targetWidth, targetHeight, {
            inversionAttempts: "attemptBoth",
          });

          if (decoded?.data) {
            const slug = parseUtpShopSlugFromQr(decoded.data);
            if (slug) {
              activeRef.current = false;
              stopCamera();
              onClose();
              router.push(`/customer/shop/${encodeURIComponent(slug)}`);
              return;
            }

            setState({
              kind: "invalid_qr",
              message:
                "Invalid UTP shop QR code. Please scan the QR code displayed at a UTP printing shop.",
              rawText: decoded.data,
            });
            return;
          }
        }
      }

      scheduleNextFrame();
    };

    const scheduleNextFrame = () => {
      if (!activeRef.current) return;
      frameRequestRef.current = window.requestAnimationFrame(scanFrame);
    };

    void startCamera();

    return () => {
      activeRef.current = false;
      stopCamera();
    };
  }, [attemptKey, onClose, open, router, stopCamera]);

  if (!open) return null;

  const handleRetryScan = () => {
    stopCamera();
    setAttemptKey((prev) => prev + 1);
  };

  return (
    <div
      className={styles.backdrop}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-scanner-heading"
        className={styles.dialog}
      >
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <QrCode size={20} className={styles.titleIcon} aria-hidden="true" />
            <h2 id="qr-scanner-heading" className={styles.title}>
              Scan Shop QR Code
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close QR scanner"
            onClick={handleClose}
            className={styles.closeButton}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className={styles.subtitle}>
          Point your camera at the printing shop&apos;s UTP QR code to open its
          document upload page automatically.
        </p>

        <div className={styles.viewportWrap}>
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={styles.video}
          />
          <canvas ref={canvasRef} className={styles.hiddenCanvas} aria-hidden="true" />

          {state.kind === "scanning" && (
            <div className={styles.reticleOverlay} aria-hidden="true">
              <div className={styles.reticleBox} />
            </div>
          )}

          {state.kind === "requesting" && (
            <div className={styles.statusOverlay}>
              <Camera size={28} aria-hidden="true" />
              <p className={styles.overlayText}>Requesting camera access…</p>
            </div>
          )}

          {(state.kind === "permission_denied" ||
            state.kind === "camera_unavailable" ||
            state.kind === "invalid_qr") && (
            <div role="alert" className={styles.errorOverlay}>
              <AlertCircle size={28} className={styles.errorIcon} aria-hidden="true" />
              <p className={styles.errorText}>{state.message}</p>
            </div>
          )}
        </div>

        <div className={styles.footerActions}>
          {(state.kind === "permission_denied" ||
            state.kind === "camera_unavailable" ||
            state.kind === "invalid_qr") && (
            <Button type="button" variant="primary" onClick={handleRetryScan}>
              <RotateCcw size={16} aria-hidden="true" />
              {state.kind === "invalid_qr" ? "Scan again" : "Retry camera"}
            </Button>
          )}

          <Link
            href="/customer/shops"
            onClick={handleClose}
            className={styles.directoryLink}
          >
            <Store size={16} aria-hidden="true" />
            <span>Select Printing Shop</span>
          </Link>

          <Button type="button" variant="secondary" onClick={handleClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
