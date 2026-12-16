import type { ReactNode } from "react";
import type { Metadata } from "next";
import { CustomerPortalShell } from "@/components";

export const metadata: Metadata = {
  title: "UTP Customer — Upload & Take Print",
  description:
    "Scan a shop QR code, choose a printing shop, upload documents, customize print settings, and track your order without signing in.",
};

export default function CustomerPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <CustomerPortalShell>{children}</CustomerPortalShell>;
}
