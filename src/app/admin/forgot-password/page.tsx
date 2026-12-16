import { redirect } from "next/navigation";

export default function LegacyAdminForgotPasswordRedirectPage() {
  redirect("/shopkeeper/forgot-password");
}
