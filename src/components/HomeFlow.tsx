"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Palette,
  Printer,
  QrCode,
  Search,
  Store,
} from "lucide-react";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import { TextField } from "./TextField";
import styles from "./HomeFlow.module.css";

type RoleTab = "shopkeeper" | "customer";

interface FlowStep {
  id: string;
  shortLabel: string;
  title: string;
  badgeLabel: string;
  badgeVariant: "info" | "success" | "neutral";
  description: string;
  details: string[];
  href?: string;
  ctaLabel?: string;
  interactiveKind?: "shop_slug" | "order_code";
}

const SHOPKEEPER_STEPS: FlowStep[] = [
  {
    id: "register",
    shortLabel: "Register",
    title: "Register your shop",
    badgeLabel: "Step 1 · Shopkeeper",
    badgeVariant: "info",
    description:
      "Start here to create a shop account with your shop name, address, owner email, and password.",
    details: [
      "Validates shop name, address, email format, and matching passwords.",
      "Links directly to login if your shop email is already registered.",
    ],
    href: "/admin/register",
    ctaLabel: "Open Registration Page",
  },
  {
    id: "login",
    shortLabel: "Log in",
    title: "Shopkeeper login",
    badgeLabel: "Step 2 · Shopkeeper",
    badgeVariant: "info",
    description:
      "Sign in with your shopkeeper credentials to access your orders dashboard and shop settings.",
    details: [
      "Includes accessible Show/Hide password toggle and inline validation.",
      "Navigates to /admin/orders after confirmed authentication.",
    ],
    href: "/admin/login",
    ctaLabel: "Open Login Page",
  },
  {
    id: "dashboard",
    shortLabel: "Dashboard",
    title: "Shopkeeper dashboard",
    badgeLabel: "Step 3 · Shopkeeper",
    badgeVariant: "info",
    description:
      "Inspect your shop overview, live print queue, document previews, QR code (download, print, share), pricing, order history, and account settings.",
    details: [
      "Includes responsive sidebar and top bar navigation across all dashboard sections.",
      "Provides a development-only UI preview toggle when inspecting without an active backend.",
    ],
    href: "/admin/dashboard",
    ctaLabel: "Open Shopkeeper Dashboard",
  },
  {
    id: "orders",
    shortLabel: "Live queue",
    title: "Orders dashboard",
    badgeLabel: "Step 4 · Shopkeeper",
    badgeVariant: "info",
    description:
      "Manage the live print queue, filter by token or status, start or retry printing, cancel before printing, and confirm pickup codes.",
    details: [
      "Shows Queued, Printing, Printed, and Cash due counts across the shop queue.",
      "Keeps payment and print status separate and prevents duplicate print clicks.",
    ],
    href: "/admin/orders",
    ctaLabel: "Open Orders Dashboard",
  },
  {
    id: "settings",
    shortLabel: "Settings & QR",
    title: "Shop settings & QR code",
    badgeLabel: "Step 4 · Shopkeeper",
    badgeVariant: "info",
    description:
      "Configure per-page print prices, enable or disable connected printers, and download your shop QR code.",
    details: [
      "Sets prices by paper size, colour mode, and single/double-sided rules.",
      "Downloads a QR image pointing to your shop's /shop/[slug] page.",
    ],
    href: "/admin/settings",
    ctaLabel: "Open Shop Settings",
  },
];

const CUSTOMER_STEPS: FlowStep[] = [
  {
    id: "shop-upload",
    shortLabel: "Upload",
    title: "Open shop & upload document",
    badgeLabel: "Step 1 · No login required",
    badgeVariant: "success",
    description:
      "Customers scan the shop QR code (or enter a shop slug below) to open the shop's upload page without creating an account.",
    details: [
      "Accepts one PDF, Word document (.doc or .docx), or image with real upload progress.",
      "Retains your active order link if this browser already has an order at that shop.",
    ],
    interactiveKind: "shop_slug",
  },
  {
    id: "options-payment",
    shortLabel: "Options & Pay",
    title: "Preview, print options & payment",
    badgeLabel: "Step 2 · Inside /shop/[slug]",
    badgeVariant: "neutral",
    description:
      "After uploading on /shop/[slug], review the printable preview, select paper size, colour, sides, orientation, pages, and copies, then pay online or choose cash at pickup.",
    details: [
      "Only combinations supported by at least one enabled printer can be selected.",
      "Calculates live quotes from the server before order confirmation.",
    ],
  },
  {
    id: "order-status",
    shortLabel: "Track order",
    title: "Track order status & pickup code",
    badgeLabel: "Step 3 · No login required",
    badgeVariant: "success",
    description:
      "Enter your order tracking code below (or follow the redirect after checkout) to view your token, pickup code, and live print progress.",
    details: [
      "Tracks Queued → Printing → Printed → Collected automatically.",
      "Keeps the one-time pickup code scoped strictly to the checkout browser.",
    ],
    interactiveKind: "order_code",
  },
];

export function HomeFlow() {
  const router = useRouter();
  const shopSlugInputRef = useRef<HTMLInputElement>(null);
  const orderCodeInputRef = useRef<HTMLInputElement>(null);

  const [role, setRole] = useState<RoleTab>("shopkeeper");
  const [stepIndex, setStepIndex] = useState(0);

  const [shopSlug, setShopSlug] = useState("");
  const [shopSlugError, setShopSlugError] = useState<string | undefined>(
    undefined
  );

  const [orderCode, setOrderCode] = useState("");
  const [orderCodeError, setOrderCodeError] = useState<string | undefined>(
    undefined
  );

  const steps = role === "shopkeeper" ? SHOPKEEPER_STEPS : CUSTOMER_STEPS;
  const currentStep = steps[stepIndex] ?? steps[0];

  const handleRoleChange = (nextRole: RoleTab) => {
    setRole(nextRole);
    setStepIndex(0);
    setShopSlugError(undefined);
    setOrderCodeError(undefined);
  };

  const handleOpenShop = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = shopSlug.trim();
    if (!trimmed) {
      setShopSlugError("Enter a shop slug from the shop's QR link.");
      shopSlugInputRef.current?.focus();
      return;
    }
    setShopSlugError(undefined);
    router.push(`/shop/${encodeURIComponent(trimmed)}`);
  };

  const handleTrackOrder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = orderCode.trim();
    if (!trimmed) {
      setOrderCodeError("Enter your order tracking code.");
      orderCodeInputRef.current?.focus();
      return;
    }
    setOrderCodeError(undefined);
    router.push(`/order/${encodeURIComponent(trimmed)}`);
  };

  return (
    <>
      <AppHeader wide />
      <main className="utp-main utp-main--wide">
        <div className={styles.container}>
          <Card as="section" aria-labelledby="utp-home-heading">
            <div className={styles.heroRow}>
              <div className={styles.hero}>
                <h1 id="utp-home-heading" className={styles.heroTitle}>
                  UTP — Upload &amp; Take Print
                </h1>
                <p className={styles.heroSubtitle}>
                  Choose a workflow below and step through each screen on its own
                  page.
                </p>
              </div>
              <Link href="/preview" className={styles.previewLink}>
                <Palette size={16} aria-hidden="true" />
                <span>UI Design Preview</span>
              </Link>
            </div>
          </Card>

          <div
            role="tablist"
            aria-label="Select workflow"
            className={styles.roleTabs}
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === "shopkeeper"}
              onClick={() => handleRoleChange("shopkeeper")}
              className={[
                styles.roleTab,
                role === "shopkeeper" ? styles.roleTabActive : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <Store size={16} aria-hidden="true" />
              <span>Shopkeeper flow</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === "customer"}
              onClick={() => handleRoleChange("customer")}
              className={[
                styles.roleTab,
                role === "customer" ? styles.roleTabActive : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <QrCode size={16} aria-hidden="true" />
              <span>Customer flow</span>
            </button>
          </div>

          <div
            role="navigation"
            aria-label="Step selector"
            className={styles.stepper}
          >
            {steps.map((step, index) => {
              const isActive = index === stepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => setStepIndex(index)}
                  className={[
                    styles.stepButton,
                    isActive ? styles.stepButtonActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <span className={styles.stepBadge}>{index + 1}</span>
                  <span>{step.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <Card as="section" aria-labelledby="active-step-heading">
            <div className={styles.activeCard}>
              <div className={styles.cardTop}>
                <p className={styles.stepCounter}>
                  Step {stepIndex + 1} of {steps.length}
                </p>
                <StatusBadge
                  variant={currentStep.badgeVariant}
                  label={currentStep.badgeLabel}
                />
              </div>

              <h2 id="active-step-heading" className={styles.stepHeading}>
                {currentStep.title}
              </h2>

              <p className={styles.stepBody}>{currentStep.description}</p>

              <ul className={styles.highlights}>
                {currentStep.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>

              {currentStep.href && currentStep.ctaLabel && (
                <Link
                  href={currentStep.href}
                  className={styles.routeLinkPrimary}
                >
                  <span>{currentStep.ctaLabel}</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </Link>
              )}

              {currentStep.interactiveKind === "shop_slug" && (
                <form
                  onSubmit={handleOpenShop}
                  noValidate
                  className={styles.inlineForm}
                >
                  <TextField
                    ref={shopSlugInputRef}
                    label="Shop slug"
                    type="text"
                    name="shopSlug"
                    value={shopSlug}
                    error={shopSlugError}
                    onChange={(event) => {
                      setShopSlug(event.target.value);
                      if (shopSlugError) setShopSlugError(undefined);
                    }}
                  />
                  <Button type="submit" variant="primary">
                    <Printer size={16} aria-hidden="true" />
                    Open shop upload page
                  </Button>
                </form>
              )}

              {currentStep.interactiveKind === "order_code" && (
                <form
                  onSubmit={handleTrackOrder}
                  noValidate
                  className={styles.inlineForm}
                >
                  <TextField
                    ref={orderCodeInputRef}
                    label="Order tracking code"
                    type="text"
                    name="orderCode"
                    value={orderCode}
                    error={orderCodeError}
                    onChange={(event) => {
                      setOrderCode(event.target.value);
                      if (orderCodeError) setOrderCodeError(undefined);
                    }}
                  />
                  <Button type="submit" variant="primary">
                    <Search size={16} aria-hidden="true" />
                    Open order status page
                  </Button>
                </form>
              )}

              <div className={styles.navFooter}>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Previous step
                </Button>
                {stepIndex < steps.length - 1 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setStepIndex((prev) =>
                        Math.min(steps.length - 1, prev + 1)
                      )
                    }
                  >
                    Next step
                    <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                ) : role === "shopkeeper" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleRoleChange("customer")}
                  >
                    Switch to Customer flow
                    <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleRoleChange("shopkeeper")}
                  >
                    Switch to Shopkeeper flow
                    <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
