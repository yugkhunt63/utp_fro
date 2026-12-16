"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Printer, Search, Store } from "lucide-react";
import { CmykStrip } from "./CmykStrip";
import { PortalContext } from "./PortalContext";
import styles from "./CustomerPortalShell.module.css";

const CUSTOMER_NAV_ITEMS = [
  { href: "/customer", label: "Home", icon: Home, exact: true },
  { href: "/customer/shops", label: "Shops", icon: Store, exact: false },
  { href: "/customer/order", label: "Track Order", icon: Search, exact: false },
];

export interface CustomerPortalShellProps {
  children: ReactNode;
}

export function CustomerPortalShell({ children }: CustomerPortalShellProps) {
  const pathname = usePathname();
  const [shopName, setShopName] = useState<string | undefined>(undefined);

  useEffect(() => {
    setShopName(undefined);
  }, [pathname]);

  const contextValue = useMemo(
    () => ({
      portal: "customer" as const,
      setCustomerShopName: setShopName,
    }),
    []
  );

  const trimmedShopName = shopName?.trim();

  return (
    <PortalContext.Provider value={contextValue}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <CmykStrip />
          <div className={styles.inner}>
            <div className={styles.brandGroup}>
              <Link href="/customer" className={styles.brand}>
                <Printer
                  size={20}
                  className={styles.brandIcon}
                  aria-hidden="true"
                />
                <span>UTP</span>
              </Link>
              {trimmedShopName && (
                <span className={styles.shopBadge}>
                  <Store
                    size={14}
                    className={styles.shopIcon}
                    aria-hidden="true"
                  />
                  <span>{trimmedShopName}</span>
                </span>
              )}
            </div>

            <nav aria-label="Customer navigation" className={styles.nav}>
              {CUSTOMER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={[
                      styles.navLink,
                      isActive ? styles.navLinkActive : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>

        <div className={styles.main}>{children}</div>
      </div>
    </PortalContext.Provider>
  );
}
