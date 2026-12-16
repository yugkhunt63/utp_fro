import type { Metadata } from "next";
import { CustomerHome } from "@/components";

export const metadata: Metadata = {
  title: "Customer Print Portal — UTP",
  description:
    "Scan a shop QR code, enter a shop code, or select a printing shop to upload documents and collect your print without logging in.",
};

export default function CustomerPortalPage() {
  return <CustomerHome />;
}
