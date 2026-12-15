import type { Metadata } from "next";
import { ShopDirectory } from "@/components";

export const metadata: Metadata = {
  title: "Select Printing Shop — UTP",
  description:
    "Browse registered UTP printing shops, check availability and supported services, and upload documents without logging in.",
};

export default function SelectShopPage() {
  return <ShopDirectory />;
}
