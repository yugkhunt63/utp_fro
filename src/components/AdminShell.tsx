"use client";

import { useState } from "react";
import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  ClipboardList,
  Eye,
  History,
  IndianRupee,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Printer,
  QrCode,
  Settings,
  Store,
  User,
  X,
} from "lucide-react";
import { CmykStrip } from "./CmykStrip";
import styles from "./AdminShell.module.css";

export interface AdminSectionItem {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  badge?: string;
}

export interface AdminShellProps {
  shopName?: string;
  currentPath: "/admin/dashboard" | "/admin/orders" | "/admin/settings";
  pageTitle?: string;
  sections?: AdminSectionItem[];
  activeSection?: string;
  onSelectSection?: (sectionId: string) => void;
  devPreviewActive?: boolean;
  onExitDevPreview?: () => void;
  onLogout?: () => void;
  isLoggingOut?: boolean;
  children: ReactNode;
}

const DEFAULT_SIDEBAR_ITEMS: Array<{
  id: string;
  href?: "/admin/dashboard" | "/admin/orders" | "/admin/settings";
  sectionId?: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}> = [
  { id: "overview", href: "/admin/dashboard", sectionId: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "queue", href: "/admin/dashboard", sectionId: "queue", label: "Print Queue", icon: ListChecks },
  { id: "orders", href: "/admin/orders", label: "All Orders", icon: ClipboardList },
  { id: "qr", href: "/admin/dashboard", sectionId: "qr", label: "Shop QR", icon: QrCode },
  { id: "pricing", href: "/admin/dashboard", sectionId: "pricing", label: "Pricing", icon: IndianRupee },
  { id: "history", href: "/admin/dashboard", sectionId: "history", label: "History", icon: History },
  { id: "profile", href: "/admin/dashboard", sectionId: "profile", label: "Shop Profile", icon: Store },
  { id: "settings", href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
  shopName,
  currentPath,
  sections,
  activeSection,
  onSelectSection,
  devPreviewActive = false,
  onExitDevPreview,
  onLogout,
  isLoggingOut = false,
  children,
}: AdminShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const trimmedShopName = shopName?.trim();

  const handleNotificationClick = () => {
    if (onSelectSection) {
      onSelectSection("queue");
    }
    setMenuOpen(false);
  };

  const handleProfileClick = () => {
    if (onSelectSection) {
      onSelectSection("profile");
    }
    setMenuOpen(false);
  };

  const renderSidebarNav = () => (
    <div className={styles.navList}>
      {DEFAULT_SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const badge =
          item.sectionId && sections
            ? sections.find((s) => s.id === item.sectionId)?.badge
            : undefined;

        if (item.sectionId && onSelectSection && currentPath === "/admin/dashboard") {
          const isActive = activeSection === item.sectionId;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "true" : undefined}
              onClick={() => {
                onSelectSection(item.sectionId!);
                setMenuOpen(false);
              }}
              className={[
                styles.navButton,
                isActive ? styles.navLinkActive : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className={styles.navItemMain}>
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {badge && (
                <span className={`${styles.navBadge} utp-tabular`}>{badge}</span>
              )}
            </button>
          );
        }

        const isActive =
          item.href === currentPath && (!item.sectionId || item.sectionId === "overview");
        const targetHref =
          item.sectionId && item.sectionId !== "overview"
            ? `/admin/dashboard?section=${item.sectionId}${devPreviewActive ? "&devPreview=1" : ""}`
            : devPreviewActive && item.href === "/admin/dashboard"
              ? "/admin/dashboard?devPreview=1"
              : item.href ?? "/admin/dashboard";

        return (
          <Link
            key={item.id}
            href={targetHref}
            aria-current={isActive ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
            className={[styles.navLink, isActive ? styles.navLinkActive : ""]
              .filter(Boolean)
              .join(" ")}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}

      {onExitDevPreview ? (
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            onExitDevPreview();
          }}
          className={styles.navButton}
        >
          <span className={styles.navItemMain}>
            <LogOut size={17} aria-hidden="true" />
            <span>Exit Preview</span>
          </span>
        </button>
      ) : onLogout ? (
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={() => {
            setMenuOpen(false);
            onLogout();
          }}
          className={styles.navButton}
        >
          <span className={styles.navItemMain}>
            <LogOut size={17} aria-hidden="true" />
            <span>{isLoggingOut ? "Logging out…" : "Logout"}</span>
          </span>
        </button>
      ) : (
        <Link
          href="/admin/login"
          onClick={() => setMenuOpen(false)}
          className={styles.navLink}
        >
          <LogOut size={17} aria-hidden="true" />
          <span>Logout</span>
        </Link>
      )}
    </div>
  );

  return (
    <div className={styles.shell}>
      <CmykStrip />

      {/* Top Navigation Bar (Desktop, Tablet & Mobile) */}
      <header className={styles.topBar} aria-label="Shopkeeper panel header">
        <div className={styles.topBarLeft}>
          <Link href="/" className={styles.brand}>
            <Printer size={20} className={styles.brandIcon} aria-hidden="true" />
            <span>UTP — Shopkeeper Panel</span>
          </Link>

          {devPreviewActive && (
            <span className={styles.previewBadge}>
              <Eye size={13} aria-hidden="true" />
              <span>Dev UI Preview</span>
            </span>
          )}
        </div>

        <div className={styles.topBarRight}>
          {trimmedShopName && (
            <span className={styles.topShopPill}>
              <Store size={14} aria-hidden="true" />
              <span>{trimmedShopName}</span>
            </span>
          )}

          {onSelectSection ? (
            <button
              type="button"
              aria-label="Open print queue notifications"
              onClick={handleNotificationClick}
              className={styles.iconActionButton}
            >
              <Bell size={18} aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/admin/orders"
              aria-label="Open live queue"
              className={styles.iconActionButton}
            >
              <Bell size={18} aria-hidden="true" />
            </Link>
          )}

          {onSelectSection ? (
            <button
              type="button"
              aria-label="Open shop profile"
              onClick={handleProfileClick}
              className={styles.iconActionButton}
            >
              <User size={18} aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/admin/dashboard?section=profile"
              aria-label="Open shop profile"
              className={styles.iconActionButton}
            >
              <User size={18} aria-hidden="true" />
            </Link>
          )}

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className={styles.menuToggle}
          >
            {menuOpen ? (
              <X size={18} aria-hidden="true" />
            ) : (
              <Menu size={18} aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* Collapsible mobile & tablet drawer menu */}
      {menuOpen && (
        <nav aria-label="Shopkeeper mobile menu" className={styles.mobileMenu}>
          {trimmedShopName && (
            <p className={styles.shopTitle}>
              <Store size={15} aria-hidden="true" />
              <span>{trimmedShopName}</span>
            </p>
          )}
          {renderSidebarNav()}
        </nav>
      )}

      <div className={styles.bodyLayout}>
        {/* Desktop Sidebar */}
        <aside className={styles.sidebar} aria-label="Shopkeeper sidebar">
          <div className={styles.sidebarBody}>
            {trimmedShopName && (
              <p className={styles.shopTitle}>
                <Store size={15} aria-hidden="true" />
                <span>{trimmedShopName}</span>
              </p>
            )}
            <nav aria-label="Shopkeeper navigation" className={styles.sidebarNav}>
              {renderSidebarNav()}
            </nav>
          </div>
        </aside>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
