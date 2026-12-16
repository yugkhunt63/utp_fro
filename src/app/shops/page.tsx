import { redirect } from "next/navigation";

export default function LegacyShopsRedirectPage() {
  redirect("/customer/shops");
}
