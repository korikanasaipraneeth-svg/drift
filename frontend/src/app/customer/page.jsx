import { redirect } from "next/navigation";
import { getSessionUser } from "@backend/lib/auth";
import { ROLES, getDashboardPathForRole } from "@backend/lib/rbac";
import CustomerPortalClient from "@/components/dashboard/CustomerPortalClient";

export default function CustomerPage() {
  const user = getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  if (user.role !== ROLES.CUSTOMER) {
    redirect(getDashboardPathForRole(user.role));
  }
  return <CustomerPortalClient user={user} />;
}
