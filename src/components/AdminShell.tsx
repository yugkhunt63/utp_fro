"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Eye,
  History,
  IndianRupee,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  QrCode,
  Settings,
  Sliders,
  Store,
  User,
  X,
} from "lucide-react";
import type {
  DashboardNotificationItem,
  ShopAvailabilityState,
} from "@/types";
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
  shopEmail?: string | null;
  availability?: ShopAvailabilityState;
  notifications?: DashboardNotificationItem[];
  currentPath:
    | "/shopkeeper/dashboard"
    | "/shopkeeper/orders"
    | "/shopkeeper/settings";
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

interface SidebarNavEntry {
  id: string;
  href?: "/shopkeeper/dashboard" | "/shopkeeper/orders" | "/shopkeeper/settings";
  sectionId?: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}

const WORKSPACE_ITEMS: SidebarNavEntry[] = [
  {
    id: "overview",
    href: "/shopkeeper/dashboard",
    sectionId: "overview",
    label: "Dashboard Overview",
    icon: LayoutDashboard,
  },
  {
    id: "queue",
    href: "/shopkeeper/dashboard",
    sectionId: "queue",
    label: "Live Print Queue",
    icon: ListChecks,
  },
  {
    id: "orders",
    href: "/shopkeeper/orders",
    label: "All Orders",
    icon: ClipboardList,
  },
  {
    id: "payments",
    href: "/shopkeeper/dashboard",
    sectionId: "payments",
    label: "Payments",
    icon: CreditCard,
  },
  {
    id: "history",
    href: "/shopkeeper/dashboard",
    sectionId: "history",
    label: "Order History",
    icon: History,
  },
];

const SHOP_MANAGEMENT_ITEMS: SidebarNavEntry[] = [
  {
    id: "qr",
    href: "/shopkeeper/dashboard",
    sectionId: "qr",
    label: "Shop QR Code",
    icon: QrCode,
  },
  {
    id: "pricing",
    href: "/shopkeeper/dashboard",
    sectionId: "pricing",
    label: "Pricing Management",
    icon: IndianRupee,
  },
  {
    id: "printers",
    href: "/shopkeeper/dashboard",
    sectionId: "printers",
    label: "Printer Management",
    icon: Sliders,
  },
  {
    id: "profile",
    href: "/shopkeeper/dashboard",
    sectionId: "profile",
    label: "Shop Profile",
    icon: Store,
  },
  {
    id: "settings",
    href: "/shopkeeper/settings",
    label: "Settings",
    icon: Settings,
  },
];

export function AdminShell({
  shopName,
  shopEmail,
  availability,
  notifications = [],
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const trimmedShopName = shopName?.trim();
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        setAccountOpen(false);
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const renderNavItem = (item: SidebarNavEntry, collapsed: boolean) => {
    const Icon = item.icon;
    const badge =
      item.sectionId && sections
        ? sections.find((s) => s.id === item.sectionId)?.badge
        : undefined;

    if (
      item.sectionId &&
      onSelectSection &&
      currentPath === "/shopkeeper/dashboard"
    ) {
      const isActive = activeSection === item.sectionId;
      return (
        <button
          key={item.id}
          type="button"
          title={collapsed ? item.label : undefined}
          aria-label={item.label}
          aria-current={isActive ? "true" : undefined}
          onClick={() => {
            onSelectSection(item.sectionId!);
            setMenuOpen(false);
          }}
          className={[
            styles.navButton,
            collapsed ? styles.navItemCollapsed : "",
            isActive ? styles.navLinkActive : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span className={styles.navItemMain}>
            <Icon size={17} aria-hidden="true" />
            {!collapsed && <span>{item.label}</span>}
          </span>
          {!collapsed && badge && (
            <span className={`${styles.navBadge} utp-tabular`}>{badge}</span>
          )}
        </button>
      );
    }

    const isActive =
      item.href === currentPath &&
      (!item.sectionId || item.sectionId === "overview");
    const targetHref =
      item.sectionId && item.sectionId !== "overview"
        ? `/shopkeeper/dashboard?section=${item.sectionId}${devPreviewActive ? "&devPreview=1" : ""}`
        : devPreviewActive && item.href
          ? `${item.href}?devPreview=1`
          : item.href ?? "/shopkeeper/dashboard";

    return (
      <Link
        key={item.id}
        href={targetHref}
        title={collapsed ? item.label : undefined}
        aria-label={item.label}
        aria-current={isActive ? "page" : undefined}
        onClick={() => setMenuOpen(false)}
        className={[
          styles.navLink,
          collapsed ? styles.navItemCollapsed : "",
          isActive ? styles.navLinkActive : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Icon size={17} aria-hidden="true" />
        {!collapsed && <span>{item.label}</span>}
      </Link>
    );
  };

  const renderSidebarNav = (collapsed: boolean) => (
    <>
      <div className={styles.navGroup}>
        {!collapsed && <p className={styles.navGroupLabel}>Workspace</p>}
        <div className={styles.navList}>
          {WORKSPACE_ITEMS.map((item) => renderNavItem(item, collapsed))}
        </div>
      </div>

      <div className={styles.navGroup}>
        {!collapsed && <p className={styles.navGroupLabel}>Shop Management</p>}
        <div className={styles.navList}>
          {SHOP_MANAGEMENT_ITEMS.map((item) => renderNavItem(item, collapsed))}

          {onLogout ? (
            <button
              type="button"
              title={collapsed ? "Logout" : undefined}
              aria-label="Logout"
              disabled={isLoggingOut}
              onClick={() => {
                setMenuOpen(false);
                onLogout();
              }}
              className={[
                styles.navButton,
                collapsed ? styles.navItemCollapsed : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className={styles.navItemMain}>
                <LogOut size={17} aria-hidden="true" />
                {!collapsed && (
                  <span>{isLoggingOut ? "Logging out…" : "Logout"}</span>
                )}
              </span>
            </button>
          ) : onExitDevPreview ? (
            <button
              type="button"
              title={collapsed ? "Exit Preview" : undefined}
              aria-label="Exit Preview"
              onClick={() => {
                setMenuOpen(false);
                onExitDevPreview();
              }}
              className={[
                styles.navButton,
                collapsed ? styles.navItemCollapsed : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className={styles.navItemMain}>
                <LogOut size={17} aria-hidden="true" />
                {!collapsed && <span>Exit Preview</span>}
              </span>
            </button>
          ) : (
            <Link
              href="/shopkeeper/login"
              title={collapsed ? "Logout" : undefined}
              aria-label="Logout"
              onClick={() => setMenuOpen(false)}
              className={[
                styles.navLink,
                collapsed ? styles.navItemCollapsed : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <LogOut size={17} aria-hidden="true" />
              {!collapsed && <span>Logout</span>}
            </Link>
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className={styles.shell}>
      <CmykStrip />

      <header className={styles.topBar} aria-label="Shopkeeper panel header">
        <div className={styles.topBarLeft}>
          <button
            type="button"
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            aria-expanded={!sidebarCollapsed}
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className={styles.collapseToggle}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" />
            )}
          </button>

          <Link href="/shopkeeper/dashboard" className={styles.brand}>
            <Printer size={20} className={styles.brandIcon} aria-hidden="true" />
            <span>UTP — Shopkeeper Panel</span>
          </Link>

          {devPreviewActive && (
            <span className={styles.previewBadge}>
              <Eye size={13} aria-hidden="true" />
              <span>Development Mode</span>
            </span>
          )}
        </div>

        <div className={styles.topBarRight}>
          {availability && (
            <span className={styles.availabilityPill}>
              <span
                className={[
                  styles.availabilityDot,
                  availability.isAvailable
                    ? styles.availabilityOnline
                    : styles.availabilityOffline,
                ].join(" ")}
                aria-hidden="true"
              />
              <span>{availability.label}</span>
            </span>
          )}

          {trimmedShopName && (
            <span className={styles.topShopPill}>
              <Store size={14} aria-hidden="true" />
              <span>{trimmedShopName}</span>
            </span>
          )}

          {/* Notifications Dropdown */}
          <div ref={notifRef} className={styles.popoverAnchor}>
            <button
              type="button"
              aria-expanded={notificationsOpen}
              aria-haspopup="true"
              aria-label="Notifications"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setAccountOpen(false);
              }}
              className={styles.iconActionButton}
            >
              <Bell size={18} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className={styles.unreadBadge}>{unreadCount}</span>
              )}
            </button>

            {notificationsOpen && (
              <div
                role="region"
                aria-label="Recent notifications"
                className={styles.dropdown}
              >
                <div className={styles.dropdownHeader}>
                  <p className={styles.dropdownTitle}>Notifications</p>
                  {onSelectSection && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSection("queue");
                        setNotificationsOpen(false);
                      }}
                      className={styles.dropdownAction}
                      style={{ width: "auto", minHeight: "auto", fontSize: "0.75rem" }}
                    >
                      View queue
                    </button>
                  )}
                </div>

                {notifications.length > 0 ? (
                  <ul className={styles.dropdownList}>
                    {notifications.slice(0, 4).map((item) => (
                      <li key={item.id} className={styles.dropdownNotifItem}>
                        <p className={styles.dropdownNotifTitle}>{item.title}</p>
                        <p className={styles.dropdownNotifMsg}>{item.message}</p>
                        <p className={styles.dropdownNotifTime}>
                          {item.timeLabel}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.dropdownSubtext}>
                    No recent shop notifications.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Account Menu Dropdown */}
          <div ref={accountRef} className={styles.popoverAnchor}>
            <button
              type="button"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-label="Shopkeeper account menu"
              onClick={() => {
                setAccountOpen((prev) => !prev);
                setNotificationsOpen(false);
              }}
              className={styles.accountButton}
            >
              <User size={16} aria-hidden="true" />
              <ChevronDown size={14} aria-hidden="true" />
            </button>

            {accountOpen && (
              <div role="menu" className={styles.dropdown}>
                <div className={styles.dropdownHeader}>
                  <div>
                    <p className={styles.dropdownTitle}>
                      {trimmedShopName || "Shopkeeper Account"}
                    </p>
                    {shopEmail && (
                      <p className={styles.dropdownSubtext}>{shopEmail}</p>
                    )}
                  </div>
                </div>

                <div className={styles.dropdownList}>
                  {onSelectSection && currentPath === "/shopkeeper/dashboard" ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectSection("profile");
                        setAccountOpen(false);
                      }}
                      className={styles.dropdownAction}
                    >
                      <Store size={15} aria-hidden="true" />
                      <span>Shop Profile</span>
                    </button>
                  ) : (
                    <Link
                      href={
                        devPreviewActive
                          ? "/shopkeeper/dashboard?section=profile&devPreview=1"
                          : "/shopkeeper/dashboard?section=profile"
                      }
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className={styles.dropdownAction}
                    >
                      <Store size={15} aria-hidden="true" />
                      <span>Shop Profile</span>
                    </Link>
                  )}

                  <Link
                    href={
                      devPreviewActive
                        ? "/shopkeeper/settings?devPreview=1"
                        : "/shopkeeper/settings"
                    }
                    role="menuitem"
                    onClick={() => setAccountOpen(false)}
                    className={styles.dropdownAction}
                  >
                    <Settings size={15} aria-hidden="true" />
                    <span>Settings</span>
                  </Link>

                  {onLogout ? (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isLoggingOut}
                      onClick={() => {
                        setAccountOpen(false);
                        onLogout();
                      }}
                      className={`${styles.dropdownAction} ${styles.dropdownActionDanger}`}
                    >
                      <LogOut size={15} aria-hidden="true" />
                      <span>{isLoggingOut ? "Logging out…" : "Logout"}</span>
                    </button>
                  ) : (
                    <Link
                      href="/shopkeeper/login"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className={`${styles.dropdownAction} ${styles.dropdownActionDanger}`}
                    >
                      <LogOut size={15} aria-hidden="true" />
                      <span>Logout</span>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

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

      {/* Mobile Sidebar Drawer */}
      {menuOpen && (
        <div
          className={styles.mobileDrawerBackdrop}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMenuOpen(false);
            }
          }}
        >
          <nav
            aria-label="Shopkeeper mobile navigation"
            className={styles.mobileDrawer}
          >
            <div className={styles.mobileDrawerHeader}>
              <span className={styles.brand}>
                <Printer size={18} className={styles.brandIcon} aria-hidden="true" />
                <span>UTP Menu</span>
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
                className={styles.iconActionButton}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            {trimmedShopName && (
              <p className={styles.shopTitle}>
                <Store size={15} aria-hidden="true" />
                <span>{trimmedShopName}</span>
              </p>
            )}
            {renderSidebarNav(false)}
          </nav>
        </div>
      )}

      <div className={styles.bodyLayout}>
        <aside
          className={[
            styles.sidebar,
            sidebarCollapsed ? styles.sidebarCollapsed : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label="Shopkeeper sidebar navigation"
        >
          <div className={styles.sidebarBody}>
            {!sidebarCollapsed && trimmedShopName && (
              <p className={styles.shopTitle}>
                <Store size={15} aria-hidden="true" />
                <span>{trimmedShopName}</span>
              </p>
            )}
            {renderSidebarNav(sidebarCollapsed)}
          </div>
        </aside>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
