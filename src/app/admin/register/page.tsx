import { redirect } from "next/navigation";

export default function LegacyAdminRegisterRedirectPage() {
  redirect("/shopkeeper/register");
}
