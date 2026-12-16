import { redirect } from "next/navigation";

export default function LegacyAdminOrdersRedirectPage() {
  redirect("/shopkeeper/orders");
}
