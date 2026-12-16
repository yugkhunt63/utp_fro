import type { Metadata } from "next";
import { ShopDirectory } from "@/components";

export const metadata: Metadata = {
  title: "Select Printing Shop — UTP",
  description:
    "Browse registered UTP printing shops, inspect supported printing services, and upload documents without signing in.",
};

export default function CustomerShopsPage() {
  return <ShopDirectory />;
}
