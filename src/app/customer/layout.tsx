import type { ReactNode } from "react";
import type { Metadata } from "next";
import { CustomerPortalShell } from "@/components";

export const metadata: Metadata = {
  title: "UTP Customer — Upload & Take Print",
  description:
    "Scan a shop QR code, enter a shop code, or choose a printing shop to upload documents and customize print settings without signing in.",
};

export default function CustomerPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <CustomerPortalShell>{children}</CustomerPortalShell>;
}
