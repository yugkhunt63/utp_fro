import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components";

export const metadata: Metadata = {
  title: "Forgot password — UTP",
  description: "Request a password reset link for your UTP shopkeeper account.",
};

export default function ShopkeeperForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
