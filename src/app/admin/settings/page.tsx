import { redirect } from "next/navigation";

export default function LegacyAdminSettingsRedirectPage() {
  redirect("/shopkeeper/settings");
}
