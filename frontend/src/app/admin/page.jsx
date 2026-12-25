import { redirect } from "next/navigation";
import { getSessionUser } from "@backend/lib/auth";
import { ROLES, getDashboardPathForRole } from "@backend/lib/rbac";
import AdminDashboardClient from "@/components/dashboard/AdminDashboardClient";

export default function AdminPage() {
  const user = getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  if (user.role !== ROLES.ADMIN) {
    redirect(getDashboardPathForRole(user.role));
  }
  return <AdminDashboardClient user={user} />;
}
