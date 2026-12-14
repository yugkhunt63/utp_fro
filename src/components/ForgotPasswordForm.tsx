"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Mail, Printer, Send } from "lucide-react";
import { requestPasswordReset } from "@/lib/shopkeeperApi";
import type { ForgotPasswordResult } from "@/types";
import { Button } from "./Button";
import { TextField } from "./TextField";
import styles from "./AuthForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ForgotPasswordFormProps {
  onRequestReset?: (email: string) => Promise<ForgotPasswordResult>;
}

export function ForgotPasswordForm({
  onRequestReset = requestPasswordReset,
}: ForgotPasswordFormProps) {
  const emailRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | undefined>(
    undefined
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Please enter your registered email address.");
      setFormError(undefined);
      setSuccessMessage(undefined);
      emailRef.current?.focus();
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      setFormError(undefined);
      setSuccessMessage(undefined);
      emailRef.current?.focus();
      return;
    }

    setEmailError(undefined);
    setFormError(undefined);
    setSuccessMessage(undefined);
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await onRequestReset(trimmedEmail);
      if (result.status === "success") {
        setSuccessMessage(result.message);
      } else {
        setFormError(result.message);
      }
    } catch {
      setFormError("Unable to connect. Please try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <section
        aria-labelledby="forgot-password-heading"
        className={styles.authShell}
      >
        <div className={styles.hero}>
          <span className={styles.heroBrandPill}>
            <Printer size={13} aria-hidden="true" />
            <span>UTP Shopkeeper Counter</span>
          </span>
          <h1 id="forgot-password-heading" className={styles.heroTitle}>
            Forgot password
          </h1>
          <p className={styles.heroDescription}>
            Enter your shopkeeper email to request a password reset link.
          </p>
        </div>

        <div className={styles.sheet}>
          <nav aria-label="Shopkeeper account mode" className={styles.authTabs}>
            <Link href="/admin/login" className={styles.authTab}>
              Log in
            </Link>
            <Link href="/admin/register" className={styles.authTab}>
              Register shop
            </Link>
          </nav>

          <form onSubmit={handleSubmit} noValidate className={styles.form}>
            <TextField
              ref={emailRef}
              label="Registered email"
              type="email"
              name="email"
              placeholder="Enter your shopkeeper email"
              autoComplete="username"
              inputMode="email"
              required
              startIcon={<Mail size={18} />}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) setEmailError(undefined);
                if (formError) setFormError(undefined);
                if (successMessage) setSuccessMessage(undefined);
              }}
              error={emailError}
              disabled={isSubmitting}
            />

            {formError && (
              <p role="alert" className={styles.formError}>
                <AlertCircle
                  size={16}
                  className={styles.formErrorIcon}
                  aria-hidden="true"
                />
                <span>{formError}</span>
              </p>
            )}

            {successMessage && (
              <p role="status" className={styles.formSuccess}>
                <CheckCircle2
                  size={16}
                  className={styles.formErrorIcon}
                  aria-hidden="true"
                />
                <span>{successMessage}</span>
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={isSubmitting}
              className={styles.submitButton}
            >
              {isSubmitting ? (
                <KeyRound size={17} aria-hidden="true" />
              ) : (
                <Send size={17} aria-hidden="true" />
              )}
              {isSubmitting ? "Sending link…" : "Send reset link"}
            </Button>
          </form>

          <div className={styles.footer}>
            <p className={styles.authPrompt}>
              <Link href="/admin/login" className={styles.authLink}>
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Back to Shopkeeper login</span>
              </Link>
            </p>
            <p className={styles.customerNote}>
              Customers scanning a shop QR code do not need an account.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
