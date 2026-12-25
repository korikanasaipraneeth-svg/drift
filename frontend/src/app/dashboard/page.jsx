import { redirect } from "next/navigation";
import { getSessionUser } from "@backend/lib/auth";
import { getDashboardPathForRole } from "@backend/lib/rbac";

export default function DashboardRouterPage() {
  const user = getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  redirect(getDashboardPathForRole(user.role));
}
