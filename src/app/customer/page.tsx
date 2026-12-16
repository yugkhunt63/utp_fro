import type { Metadata } from "next";
import { CustomerHome } from "@/components";

export const metadata: Metadata = {
  title: "Customer Print Portal — UTP",
  description:
    "Scan a shop QR code, select a printing shop, upload documents, and track your print order without logging in.",
};

export default function CustomerPortalPage() {
  return <CustomerHome />;
}
