import type { Metadata } from "next";
import { AppHeader, RegisterForm } from "@/components";

export const metadata: Metadata = {
  title: "Register your shop — UTP",
  description: "Register your xerox shop on UTP to configure pricing and manage orders.",
};

export default function AdminRegisterPage() {
  return (
    <>
      <AppHeader />
      <main className="utp-main">
        <RegisterForm />
      </main>
    </>
  );
}
