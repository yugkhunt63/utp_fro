"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Lock, LogIn, Mail, Printer } from "lucide-react";
import { isDevUiPreviewAllowed, loginShopkeeper } from "@/lib/shopkeeperApi";
import type { LoginCredentials, LoginResult } from "@/types";
import { Button } from "./Button";
import { TextField } from "./TextField";
import styles from "./AuthForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolveSafeRedirect(
  nextParam: string | null,
  fallback: string
): string {
  if (!nextParam) {
    return fallback;
  }
  if (nextParam.startsWith("/shopkeeper/") && !nextParam.startsWith("//")) {
    return nextParam;
  }
  if (nextParam.startsWith("/admin/") && !nextParam.startsWith("//")) {
    return nextParam.replace(/^\/admin\//, "/shopkeeper/");
  }
  return fallback;
}

export interface LoginFormProps {
  onAuthenticate?: (credentials: LoginCredentials) => Promise<LoginResult>;
  redirectTo?: string;
}

export function LoginForm({
  onAuthenticate = loginShopkeeper,
  redirectTo = "/shopkeeper/dashboard",
}: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const passwordInputId = useId();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(
    undefined
  );
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const trimmedEmail = email.trim();
    let nextEmailError: string | undefined;
    let nextPasswordError: string | undefined;

    if (!trimmedEmail) {
      nextEmailError = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextEmailError = "Please enter a valid email address.";
    }

    if (password.length === 0) {
      nextPasswordError = "Please enter your password.";
    }

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError) {
      emailRef.current?.focus();
      return false;
    }

    if (nextPasswordError) {
      passwordRef.current?.focus();
      return false;
    }

    return true;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    setFormError(undefined);

    if (!validate()) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await onAuthenticate({
        email: email.trim(),
        password,
      });

      if (result.status === "success") {
        const destination = resolveSafeRedirect(
          searchParams.get("next"),
          redirectTo
        );
        router.push(destination);
        return;
      }

      if (result.status === "invalid_credentials") {
        setFormError("Incorrect email or password.");
      } else {
        setFormError("Unable to connect. Please try again.");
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
        aria-labelledby="shopkeeper-login-heading"
        className={styles.authShell}
      >
        <div className={styles.hero}>
          <span className={styles.heroBrandPill}>
            <Printer size={13} aria-hidden="true" />
            <span>UTP Shopkeeper Counter</span>
          </span>
          <h1 id="shopkeeper-login-heading" className={styles.heroTitle}>
            Shopkeeper login
          </h1>
          <p className={styles.heroDescription}>
            Welcome back. Sign in to manage print orders for your shop.
          </p>
        </div>

        <div className={styles.sheet}>
          <nav aria-label="Shopkeeper account mode" className={styles.authTabs}>
            <Link
              href="/shopkeeper/login"
              aria-current="page"
              className={`${styles.authTab} ${styles.authTabActive}`}
            >
              Log in
            </Link>
            <Link href="/shopkeeper/register" className={styles.authTab}>
              Register shop
            </Link>
          </nav>

          <form onSubmit={handleSubmit} noValidate className={styles.form}>
            <TextField
              ref={emailRef}
              label="Email"
              type="email"
              name="email"
              placeholder="Enter your email"
              autoComplete="username"
              inputMode="email"
              required
              startIcon={<Mail size={18} />}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) setEmailError(undefined);
                if (formError) setFormError(undefined);
              }}
              error={emailError}
              disabled={isSubmitting}
            />

            <TextField
              ref={passwordRef}
              id={passwordInputId}
              label="Password"
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              startIcon={<Lock size={18} />}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (passwordError) setPasswordError(undefined);
                if (formError) setFormError(undefined);
              }}
              error={passwordError}
              disabled={isSubmitting}
              inlineEndAdornment
              endAdornment={
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  aria-controls={passwordInputId}
                  disabled={isSubmitting}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={styles.iconToggle}
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              }
            />

            <div className={styles.optionsRow}>
              <Link href="/shopkeeper/forgot-password" className={styles.forgotLink}>
                Forgot password?
              </Link>
            </div>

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

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={isSubmitting}
              className={styles.submitButton}
            >
              <LogIn size={17} aria-hidden="true" />
              {isSubmitting ? "Logging in…" : "Log in"}
            </Button>
          </form>

          <div className={styles.footer}>
            <p className={styles.authPrompt}>
              <span>New to UTP?</span>
              <Link href="/shopkeeper/register" className={styles.authLink}>
                Register your shop
              </Link>
            </p>
            {isDevUiPreviewAllowed() && (
              <Link
                href="/shopkeeper/dashboard?devPreview=1"
                className={styles.devPreviewLink}
              >
                <Eye size={14} aria-hidden="true" />
                <span>Inspect Dashboard UI (Dev Only)</span>
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
