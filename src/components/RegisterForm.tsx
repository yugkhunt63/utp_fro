"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Lock, Mail, MapPin, Printer, Store } from "lucide-react";
import { registerShop } from "@/lib/shopkeeperApi";
import type { RegisterShopPayload, RegisterShopResult } from "@/types";
import { Button } from "./Button";
import { TextField } from "./TextField";
import styles from "./AuthForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RegisterFormProps {
  onRegister?: (payload: RegisterShopPayload) => Promise<RegisterShopResult>;
}

export function RegisterForm({
  onRegister = registerShop,
}: RegisterFormProps) {
  const router = useRouter();
  const passwordInputId = useId();
  const confirmPasswordInputId = useId();

  const shopNameRef = useRef<HTMLInputElement>(null);
  const shopAddressRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const [shopName, setShopName] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [shopNameError, setShopNameError] = useState<string | undefined>(
    undefined
  );
  const [shopAddressError, setShopAddressError] = useState<string | undefined>(
    undefined
  );
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(
    undefined
  );
  const [confirmPasswordError, setConfirmPasswordError] = useState<
    string | undefined
  >(undefined);
  const [formError, setFormError] = useState<{
    message: string;
    showLoginLink?: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const trimmedShopName = shopName.trim();
    const trimmedShopAddress = shopAddress.trim();
    const trimmedEmail = email.trim();

    let nextShopNameError: string | undefined;
    let nextShopAddressError: string | undefined;
    let nextEmailError: string | undefined;
    let nextPasswordError: string | undefined;
    let nextConfirmPasswordError: string | undefined;

    if (!trimmedShopName) {
      nextShopNameError = "Please enter your shop name.";
    }

    if (!trimmedShopAddress) {
      nextShopAddressError = "Please enter your shop address.";
    }

    if (!trimmedEmail) {
      nextEmailError = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextEmailError = "Please enter a valid email address.";
    }

    if (password.length === 0) {
      nextPasswordError = "Please enter a password.";
    }

    if (confirmPassword.length === 0) {
      nextConfirmPasswordError = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      nextConfirmPasswordError = "Passwords do not match.";
    }

    setShopNameError(nextShopNameError);
    setShopAddressError(nextShopAddressError);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmPasswordError(nextConfirmPasswordError);

    if (nextShopNameError) {
      shopNameRef.current?.focus();
      return false;
    }

    if (nextShopAddressError) {
      shopAddressRef.current?.focus();
      return false;
    }

    if (nextEmailError) {
      emailRef.current?.focus();
      return false;
    }

    if (nextPasswordError) {
      passwordRef.current?.focus();
      return false;
    }

    if (nextConfirmPasswordError) {
      confirmPasswordRef.current?.focus();
      return false;
    }

    return true;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    setFormError(null);

    if (!validate()) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await onRegister({
        shopName: shopName.trim(),
        shopAddress: shopAddress.trim(),
        email: email.trim(),
        password,
      });

      if (result.status === "success") {
        if (result.requiresLogin) {
          router.push("/admin/login?next=/admin/settings");
        } else {
          router.push("/admin/settings");
        }
        return;
      }

      if (result.status === "email_exists") {
        setFormError({
          message:
            result.message || "An account with this email is already registered.",
          showLoginLink: true,
        });
      } else {
        setFormError({
          message: result.message || "Unable to connect. Please try again.",
        });
      }
    } catch {
      setFormError({
        message: "Unable to connect. Please try again.",
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <section
        aria-labelledby="register-shop-heading"
        className={styles.authShell}
      >
        <div className={styles.hero}>
          <span className={styles.heroBrandPill}>
            <Printer size={13} aria-hidden="true" />
            <span>UTP Shopkeeper Counter</span>
          </span>
          <h1 id="register-shop-heading" className={styles.heroTitle}>
            Register your shop
          </h1>
          <p className={styles.heroDescription}>
            Create your shop account to set prices, manage printers, and share your QR code.
          </p>
        </div>

        <div className={styles.sheet}>
          <nav aria-label="Shopkeeper account mode" className={styles.authTabs}>
            <Link href="/admin/login" className={styles.authTab}>
              Log in
            </Link>
            <Link
              href="/admin/register"
              aria-current="page"
              className={`${styles.authTab} ${styles.authTabActive}`}
            >
              Register shop
            </Link>
          </nav>

          <form onSubmit={handleSubmit} noValidate className={styles.form}>
            <TextField
              ref={shopNameRef}
              label="Shop name"
              type="text"
              name="shopName"
              placeholder="Enter your shop name"
              autoComplete="organization"
              required
              startIcon={<Store size={18} />}
              value={shopName}
              onChange={(event) => {
                setShopName(event.target.value);
                if (shopNameError) setShopNameError(undefined);
                if (formError) setFormError(null);
              }}
              error={shopNameError}
              disabled={isSubmitting}
            />

            <TextField
              ref={shopAddressRef}
              label="Shop address"
              type="text"
              name="shopAddress"
              placeholder="Enter shop street & landmark"
              autoComplete="street-address"
              required
              startIcon={<MapPin size={18} />}
              value={shopAddress}
              onChange={(event) => {
                setShopAddress(event.target.value);
                if (shopAddressError) setShopAddressError(undefined);
                if (formError) setFormError(null);
              }}
              error={shopAddressError}
              disabled={isSubmitting}
            />

            <TextField
              ref={emailRef}
              label="Owner email"
              type="email"
              name="email"
              placeholder="Enter your email"
              autoComplete="email"
              inputMode="email"
              required
              startIcon={<Mail size={18} />}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) setEmailError(undefined);
                if (formError) setFormError(null);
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
              placeholder="Create a password"
              autoComplete="new-password"
              required
              startIcon={<Lock size={18} />}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (passwordError) setPasswordError(undefined);
                if (formError) setFormError(null);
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

            <TextField
              ref={confirmPasswordRef}
              id={confirmPasswordInputId}
              label="Confirm password"
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              placeholder="Confirm your password"
              autoComplete="new-password"
              required
              startIcon={<Lock size={18} />}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (confirmPasswordError) setConfirmPasswordError(undefined);
                if (formError) setFormError(null);
              }}
              error={confirmPasswordError}
              disabled={isSubmitting}
              inlineEndAdornment
              endAdornment={
                <button
                  type="button"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showConfirmPassword}
                  aria-controls={confirmPasswordInputId}
                  disabled={isSubmitting}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className={styles.iconToggle}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              }
            />

            {formError && (
              <p role="alert" className={styles.formError}>
                <AlertCircle
                  size={16}
                  className={styles.formErrorIcon}
                  aria-hidden="true"
                />
                <span>{formError.message}</span>
                {formError.showLoginLink && (
                  <Link href="/admin/login" className={styles.formErrorLink}>
                    Log in
                  </Link>
                )}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={isSubmitting}
              className={styles.submitButton}
            >
              <Store size={17} aria-hidden="true" />
              {isSubmitting ? "Registering…" : "Register shop"}
            </Button>
          </form>

          <div className={styles.footer}>
            <p className={styles.authPrompt}>
              <span>Already registered?</span>
              <Link href="/admin/login" className={styles.authLink}>
                Log in
              </Link>
            </p>
            <p className={styles.customerNote}>
              Customers can use UTP without an account.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
