import type { Metadata } from "next";
import { AppHeader, ForgotPasswordForm } from "@/components";

export const metadata: Metadata = {
  title: "Forgot password — UTP",
  description: "Request a password reset link for your UTP shopkeeper account.",
};

export default function AdminForgotPasswordPage() {
  return (
    <>
      <AppHeader />
      <main className="utp-main">
        <ForgotPasswordForm />
      </main>
    </>
  );
}
