import type { Metadata } from "next";
import { RegisterForm } from "@/components";

export const metadata: Metadata = {
  title: "Register your shop — UTP",
  description:
    "Register your xerox shop on UTP to configure pricing, printers, and your shop QR code.",
};

export default function ShopkeeperRegisterPage() {
  return <RegisterForm />;
}
