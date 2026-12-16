"use client";

import { useMemo } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, Printer, Store } from "lucide-react";
import { CmykStrip } from "./CmykStrip";
import { PortalContext } from "./PortalContext";
import styles from "./ShopkeeperPortalShell.module.css";

function isWorkspaceRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/shopkeeper/dashboard") ||
    pathname.startsWith("/shopkeeper/orders") ||
    pathname.startsWith("/shopkeeper/settings")
  );
}

export interface ShopkeeperPortalShellProps {
  children: ReactNode;
}

export function ShopkeeperPortalShell({
  children,
}: ShopkeeperPortalShellProps) {
  const pathname = usePathname();
  const inWorkspace = isWorkspaceRoute(pathname);

  const contextValue = useMemo(
    () => ({
      portal: "shopkeeper" as const,
    }),
    []
  );

  const loginActive =
    pathname === "/shopkeeper" || pathname === "/shopkeeper/login";
  const registerActive = pathname === "/shopkeeper/register";

  return (
    <PortalContext.Provider value={contextValue}>
      {inWorkspace ? (
        <>{children}</>
      ) : (
        <div className={styles.shell}>
          <header className={styles.header}>
            <CmykStrip />
            <div className={styles.inner}>
              <Link href="/shopkeeper" className={styles.brand}>
                <Printer
                  size={20}
                  className={styles.brandIcon}
                  aria-hidden="true"
                />
                <span>UTP — Shopkeeper Portal</span>
              </Link>

              <nav aria-label="Shopkeeper portal navigation" className={styles.nav}>
                <Link
                  href="/shopkeeper/login"
                  aria-current={loginActive ? "page" : undefined}
                  className={[
                    styles.navLink,
                    loginActive ? styles.navLinkActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <LogIn size={15} aria-hidden="true" />
                  <span>Log in</span>
                </Link>
                <Link
                  href="/shopkeeper/register"
                  aria-current={registerActive ? "page" : undefined}
                  className={[
                    styles.navLink,
                    registerActive ? styles.navLinkActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <Store size={15} aria-hidden="true" />
                  <span>Register shop</span>
                </Link>
              </nav>
            </div>
          </header>

          <main className="utp-main">{children}</main>
        </div>
      )}
    </PortalContext.Provider>
  );
}
