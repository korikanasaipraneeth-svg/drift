import { getSessionUser } from "@backend/lib/auth";
import { AppError } from "@backend/middleware/api-handler";

export const ROLES = {
  ADMIN: "admin",
  STORE_ADMIN: "store_admin",
  PRODUCT_MANAGER: "product_manager",
  INVENTORY_MANAGER: "inventory_manager",
  SALES_MANAGER: "sales_manager",
  ORDER_MANAGER: "order_manager",
  CUSTOMER_SUPPORT: "customer_support",
  MARKETING_MANAGER: "marketing_manager",
  ACCOUNTANT: "accountant",
  CUSTOMER: "customer",
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: "Super Admin",
  [ROLES.STORE_ADMIN]: "Store Admin",
  [ROLES.PRODUCT_MANAGER]: "Product Manager",
  [ROLES.INVENTORY_MANAGER]: "Inventory Manager",
  [ROLES.SALES_MANAGER]: "Sales Manager",
  [ROLES.ORDER_MANAGER]: "Order Manager",
  [ROLES.CUSTOMER_SUPPORT]: "Customer Support",
  [ROLES.MARKETING_MANAGER]: "Marketing Manager",
  [ROLES.ACCOUNTANT]: "Accountant",
  [ROLES.CUSTOMER]: "Customer",
};

export const ROLE_DASHBOARD_PATHS = {
  [ROLES.ADMIN]: "/admin",
  [ROLES.STORE_ADMIN]: "/role/store-admin",
  [ROLES.PRODUCT_MANAGER]: "/role/product-manager",
  [ROLES.INVENTORY_MANAGER]: "/role/inventory-manager",
  [ROLES.SALES_MANAGER]: "/role/sales-manager",
  [ROLES.ORDER_MANAGER]: "/role/order-manager",
  [ROLES.CUSTOMER_SUPPORT]: "/role/customer-support",
  [ROLES.MARKETING_MANAGER]: "/role/marketing-manager",
  [ROLES.ACCOUNTANT]: "/role/accountant",
  [ROLES.CUSTOMER]: "/customer",
};

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: ["*"],
  [ROLES.STORE_ADMIN]: [
    "overview:read",
    "products:read", "products:write",
    "categories:read", "categories:write",
    "orders:read", "orders:write",
    "customers:read", "customers:write",
    "inventory:read", "inventory:write",
    "payments:read",
    "shipping:read", "shipping:write",
    "promotions:read", "promotions:write",
    "reports:read",
    "settings:read", "settings:write",
  ],
  [ROLES.PRODUCT_MANAGER]: [
    "products:read", "products:write",
    "categories:read", "categories:write",
    "attributes:read", "attributes:write",
    "variants:read", "variants:write",
    "reviews:read", "reviews:write",
  ],
  [ROLES.INVENTORY_MANAGER]: [
    "inventory:read", "inventory:write",
    "warehouses:read", "warehouses:write",
    "products:read",
    "reports:read",
  ],
  [ROLES.SALES_MANAGER]: [
    "sales:read", "sales:write",
    "orders:read", "orders:write",
    "customers:read",
    "products:read",
    "reports:read",
  ],
  [ROLES.ORDER_MANAGER]: [
    "orders:read", "orders:write",
    "shipping:read", "shipping:write",
    "returns:read", "returns:write",
    "customers:read",
  ],
  [ROLES.CUSTOMER_SUPPORT]: [
    "customers:read",
    "orders:read", "orders:write",
    "returns:read", "returns:write",
    "refunds:read",
  ],
  [ROLES.MARKETING_MANAGER]: [
    "promotions:read", "promotions:write",
    "coupons:read", "coupons:write",
    "products:read", "products:write",
    "customers:read",
    "reports:read",
  ],
  [ROLES.ACCOUNTANT]: [
    "payments:read", "payments:write",
    "refunds:read", "refunds:write",
    "orders:read",
    "reports:read",
  ],
  [ROLES.CUSTOMER]: [
    "customer:self",
  ],
};

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role] || [];
  if (perms.includes("*")) return true;
  return perms.includes(permission);
}

export function getDashboardPathForRole(role) {
  return ROLE_DASHBOARD_PATHS[role] || "/customer";
}

export function requireAuth(allowedRoles = null) {
  const user = getSessionUser();
  if (!user) {
    throw new AppError("Authentication required.", 401);
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new AppError("Forbidden: insufficient role permissions.", 403);
  }
  return user;
}

export function requirePermission(permission) {
  const user = requireAuth();
  if (!hasPermission(user.role, permission)) {
    throw new AppError(`Forbidden: missing permission '${permission}'.`, 403);
  }
  return user;
}
