import type { ReactNode } from "react";
import type { Metadata } from "next";
import { ShopkeeperPortalShell } from "@/components";

export const metadata: Metadata = {
  title: "UTP Shopkeeper Portal",
  description:
    "Sign in, register your xerox shop, manage live print queues, configure per-page pricing, printers, and shop QR codes.",
};

export default function ShopkeeperPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <ShopkeeperPortalShell>{children}</ShopkeeperPortalShell>;
}
