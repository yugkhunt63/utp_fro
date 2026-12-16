"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Keyboard, X } from "lucide-react";
import { validateShopCode } from "@/lib/customerApi";
import type { ValidateShopCodeResult } from "@/types";
import { Button } from "./Button";
import { TextField } from "./TextField";
import styles from "./ShopCodeModal.module.css";

export interface ShopCodeModalProps {
  open: boolean;
  onClose: () => void;
  onValidateCode?: (shopCode: string) => Promise<ValidateShopCodeResult>;
}

export function ShopCodeModal({
  open,
  onClose,
  onValidateCode = validateShopCode,
}: ShopCodeModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const [shopCode, setShopCode] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const handleClose = useCallback(() => {
    if (isValidating) return;
    setShopCode("");
    setErrorMessage(null);
    onClose();
  }, [isValidating, onClose]);

  useEffect(() => {
    if (!open) return;

    setErrorMessage(null);
    const frameId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, handleClose]);

  if (!open) {
    return null;
  }

  const trimmedCode = shopCode.trim();
  const canContinue = trimmedCode.length > 0 && !isValidating;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedCode || submittingRef.current || isValidating) {
      return;
    }

    submittingRef.current = true;
    setIsValidating(true);
    setErrorMessage(null);

    try {
      const result = await onValidateCode(trimmedCode);
      if (result.status === "valid" && result.shop.slug.trim()) {
        setShopCode("");
        setErrorMessage(null);
        onClose();
        router.push(
          `/customer/shop/${encodeURIComponent(result.shop.slug.trim())}`
        );
        return;
      }

      setErrorMessage(
        result.status === "invalid" || result.status === "unavailable"
          ? result.message
          : "Unable to verify this shop code. Please try again."
      );
      inputRef.current?.focus();
    } catch {
      setErrorMessage(
        "Unable to connect to verify this shop code. Please try again."
      );
      inputRef.current?.focus();
    } finally {
      submittingRef.current = false;
      setIsValidating(false);
    }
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
        aria-labelledby="enter-shop-code-heading"
        className={styles.dialog}
      >
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <Keyboard
              size={20}
              className={styles.titleIcon}
              aria-hidden="true"
            />
            <h2 id="enter-shop-code-heading" className={styles.title}>
              Enter Shop Code
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close shop code dialog"
            disabled={isValidating}
            onClick={handleClose}
            className={styles.closeButton}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className={styles.subtitle}>
          Enter the printing shop&apos;s UTP code displayed at the counter to
          open its document upload page.
        </p>

        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <TextField
            ref={inputRef}
            label="Shop code"
            type="text"
            name="shopCode"
            placeholder="Enter shop code"
            autoComplete="off"
            required
            disabled={isValidating}
            value={shopCode}
            onChange={(event) => {
              setShopCode(event.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
          />

          {errorMessage && (
            <div role="alert" className={styles.errorBox}>
              <AlertCircle
                size={17}
                className={styles.errorIcon}
                aria-hidden="true"
              />
              <p className={styles.errorText}>{errorMessage}</p>
            </div>
          )}

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              disabled={isValidating}
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={isValidating}
              disabled={!canContinue}
            >
              {isValidating ? "Checking code…" : "Continue"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
