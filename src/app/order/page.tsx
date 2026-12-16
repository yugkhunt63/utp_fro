import { redirect } from "next/navigation";

export default function LegacyOrderLookupRedirectPage() {
  redirect("/customer/order");
}
