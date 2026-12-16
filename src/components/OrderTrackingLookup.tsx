"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Printer, Search } from "lucide-react";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { TextField } from "./TextField";
import styles from "./OrderTrackingLookup.module.css";

export function OrderTrackingLookup() {
  const router = useRouter();
  const codeInputRef = useRef<HTMLInputElement>(null);

  const [trackingCode, setTrackingCode] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [isNavigating, setIsNavigating] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = trackingCode.trim();
    if (!trimmed) {
      setError("Please enter your order tracking code.");
      codeInputRef.current?.focus();
      return;
    }

    setError(undefined);
    setIsNavigating(true);
    router.push(`/customer/order/${encodeURIComponent(trimmed)}`);
  };

  return (
    <>
      <AppHeader />
      <main className="utp-main">
        <div className={styles.container}>
          <Link href="/customer" className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to customer home</span>
          </Link>

          <Card as="section" aria-labelledby="track-order-heading">
            <div className={styles.header}>
              <span className={styles.badge}>
                <Search size={14} aria-hidden="true" />
                <span>Guest order tracking · No login required</span>
              </span>
              <h1 id="track-order-heading" className={styles.title}>
                Track My Order
              </h1>
              <p className={styles.subtitle}>
                Enter the tracking code shown after checkout to view your
                token, pickup status, and payment balance.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className={styles.form}>
              <TextField
                ref={codeInputRef}
                label="Order tracking code"
                type="text"
                name="orderTrackingCode"
                placeholder="Enter your order tracking code"
                required
                startIcon={<Search size={18} />}
                value={trackingCode}
                error={error}
                disabled={isNavigating}
                onChange={(event) => {
                  setTrackingCode(event.target.value);
                  if (error) setError(undefined);
                }}
              />

              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={isNavigating}
              >
                <Search size={17} aria-hidden="true" />
                {isNavigating ? "Opening order…" : "View Order Status"}
              </Button>
            </form>

            <div className={styles.stagesInfo}>
              <p className={styles.stagesHeading}>Live print progress stages</p>
              <div className={styles.stagesRow}>
                <span className={styles.stagePill}>
                  <Clock size={14} aria-hidden="true" />
                  <span>Queued</span>
                </span>
                <span className={styles.stagePill}>
                  <Printer size={14} aria-hidden="true" />
                  <span>Printing</span>
                </span>
                <span className={styles.stagePill}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Printed &rarr; Collected</span>
                </span>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
