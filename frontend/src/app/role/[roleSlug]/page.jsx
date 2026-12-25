import { redirect, notFound } from "next/navigation";
import { getSessionUser } from "@backend/lib/auth";
import { ROLES, ROLE_LABELS, getDashboardPathForRole } from "@backend/lib/rbac";
import RoleDashboardClient from "@/components/dashboard/RoleDashboardClient";

const SLUG_TO_ROLE = {
  "store-admin": ROLES.STORE_ADMIN,
  "product-manager": ROLES.PRODUCT_MANAGER,
  "inventory-manager": ROLES.INVENTORY_MANAGER,
  "sales-manager": ROLES.SALES_MANAGER,
  "order-manager": ROLES.ORDER_MANAGER,
  "customer-support": ROLES.CUSTOMER_SUPPORT,
  "marketing-manager": ROLES.MARKETING_MANAGER,
  "accountant": ROLES.ACCOUNTANT,
};

export default function RoleDashboardPage({ params }) {
  const { roleSlug } = params;
  const expectedRole = SLUG_TO_ROLE[roleSlug];
  if (!expectedRole) {
    notFound();
  }

  const user = getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  if (user.role !== expectedRole) {
    redirect(getDashboardPathForRole(user.role));
  }

  return (
    <RoleDashboardClient
      user={user}
      role={expectedRole}
      roleLabel={ROLE_LABELS[expectedRole]}
    />
  );
}
