"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  fetchCustomerOrderStatus,
  getSavedOrderPickupCode,
} from "@/lib/customerApi";
import type {
  CustomerOrderDetails,
  FetchCustomerOrderResult,
  OrderLifecycleStatus,
} from "@/types";
import { RefreshCw } from "lucide-react";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { OrderTracker } from "./OrderTracker";
import { StepBar } from "./StepBar";
import { TokenCard } from "./TokenCard";
import styles from "./CustomerOrderStatus.module.css";

const POLL_INTERVAL_MS = 5000;

function isTerminalStatus(status: OrderLifecycleStatus): boolean {
  return status === "collected" || status === "cancelled";
}

export interface CustomerOrderStatusProps {
  orderCode: string;
  loadOrderStatus?: (orderCode: string) => Promise<FetchCustomerOrderResult>;
}

export function CustomerOrderStatus({
  orderCode,
  loadOrderStatus = fetchCustomerOrderStatus,
}: CustomerOrderStatusProps) {
  const mountedRef = useRef(true);
  const refreshInFlightRef = useRef(false);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [order, setOrder] = useState<CustomerOrderDetails | null>(null);
  const [notFoundMessage, setNotFoundMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pickupCode, setPickupCode] = useState<string | null>(null);

  const refreshOrder = useCallback(
    async (options?: { manual?: boolean }) => {
      if (refreshInFlightRef.current) {
        return;
      }

      refreshInFlightRef.current = true;
      if (options?.manual) {
        setIsRefreshing(true);
      }

      try {
        const result = await loadOrderStatus(orderCode);
        if (!mountedRef.current) return;

        if (result.status === "success") {
          setOrder(result.order);
          setNotFoundMessage(null);
          setErrorMessage(null);
        } else if (result.status === "not_found") {
          setOrder(null);
          setNotFoundMessage(result.message);
          setErrorMessage(null);
        } else {
          setErrorMessage(result.message);
        }
      } catch {
        if (mountedRef.current) {
          setErrorMessage("Unable to refresh order status. Please try again.");
        }
      } finally {
        refreshInFlightRef.current = false;
        if (mountedRef.current) {
          setIsInitialLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [loadOrderStatus, orderCode]
  );

  useEffect(() => {
    mountedRef.current = true;
    setIsInitialLoading(true);
    setOrder(null);
    setNotFoundMessage(null);
    setErrorMessage(null);
    setPickupCode(getSavedOrderPickupCode(orderCode));
    void refreshOrder();

    return () => {
      mountedRef.current = false;
    };
  }, [orderCode, refreshOrder]);

  const shouldPoll = Boolean(
    order && !notFoundMessage && !isTerminalStatus(order.orderStatus)
  );

  useEffect(() => {
    if (!shouldPoll) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void refreshOrder();
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [shouldPoll, refreshOrder]);

  return (
    <>
      <AppHeader shopName={order?.shopName} />
      <main className="utp-main">
        <div className={styles.container}>
          <StepBar currentStep="token" />

          <div className={styles.topRow}>
            <h1 className={styles.heading}>Order status</h1>
            {order && !isTerminalStatus(order.orderStatus) && (
              <Button
                type="button"
                variant="secondary"
                loading={isRefreshing}
                onClick={() => void refreshOrder({ manual: true })}
              >
                {!isRefreshing && <RefreshCw size={16} aria-hidden="true" />}
                <span>{isRefreshing ? "Refreshing…" : "Refresh"}</span>
              </Button>
            )}
          </div>

          {order && errorMessage && (
            <div role="alert" className={styles.refreshBanner}>
              <p className={styles.bannerText}>{errorMessage}</p>
              <Button
                type="button"
                variant="secondary"
                loading={isRefreshing}
                onClick={() => void refreshOrder({ manual: true })}
              >
                Retry
              </Button>
            </div>
          )}

          {isInitialLoading && (
            <Card>
              <p className={styles.stateMessage}>Loading order status…</p>
            </Card>
          )}

          {!isInitialLoading && notFoundMessage && (
            <Card as="section" aria-label="Order not found">
              <div className={styles.stateBox}>
                <h2 className={styles.stateTitle}>Order not found</h2>
                <p role="alert" className={styles.errorText}>
                  {notFoundMessage}
                </p>
              </div>
            </Card>
          )}

          {!isInitialLoading && !order && !notFoundMessage && errorMessage && (
            <Card as="section" aria-label="Order status unavailable">
              <div className={styles.stateBox}>
                <h2 className={styles.stateTitle}>Order status unavailable</h2>
                <p role="alert" className={styles.errorText}>
                  {errorMessage}
                </p>
                <Button
                  type="button"
                  variant="primary"
                  loading={isRefreshing}
                  onClick={() => void refreshOrder({ manual: true })}
                >
                  Retry
                </Button>
              </div>
            </Card>
          )}

          {order && (
            <>
              <TokenCard
                shopName={order.shopName}
                token={order.token}
                pickupCode={pickupCode}
              />

              <OrderTracker order={order} />

              {order.shopSlug && (
                <div>
                  <Link
                    href={`/customer/shop/${encodeURIComponent(order.shopSlug)}`}
                    className={styles.shopLink}
                  >
                    Back to {order.shopName}
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
