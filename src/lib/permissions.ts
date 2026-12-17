import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DEFAULT_TENANT_ID } from "@/lib/prisma";
import type { AppRole, SessionUser } from "@/types";

export type PermissionAction =
  | "dashboard:view"
  | "imports:manage"
  | "products:view"
  | "products:write"
  | "products:publish"
  | "products:delete"
  | "categories:manage"
  | "pricing:view"
  | "pricing:manage"
  | "currencies:manage"
  | "suppliers:manage"
  | "orders:view"
  | "orders:manage"
  | "customers:view"
  | "settings:manage"
  | "users:manage";

const ROLE_PERMISSIONS: Record<AppRole, PermissionAction[]> = {
  ADMIN: [
    "dashboard:view",
    "imports:manage",
    "products:view",
    "products:write",
    "products:publish",
    "products:delete",
    "categories:manage",
    "pricing:view",
    "pricing:manage",
    "currencies:manage",
    "suppliers:manage",
    "orders:view",
    "orders:manage",
    "customers:view",
    "settings:manage",
    "users:manage",
  ],
  STAFF: [
    "dashboard:view",
    "imports:manage",
    "products:view",
    "products:write",
    "categories:manage",
    "pricing:view",
    "suppliers:manage",
    "orders:view",
    "orders:manage",
    "customers:view",
  ],
  CUSTOMER: [],
};

export function hasPermission(role: AppRole | string | undefined, action: PermissionAction): boolean {
  if (!role || !(role in ROLE_PERMISSIONS)) {
    return false;
  }
  return ROLE_PERMISSIONS[role as AppRole].includes(action);
}

export function canAccessAdminSpace(role: AppRole | string | undefined): boolean {
  return role === "ADMIN" || role === "STAFF";
}

/**
 * Récupère l'utilisateur connecté côté serveur via Better Auth.
 * Retourne null si la session est absente ou si la base de données est inaccessible.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const reqHeaders = await headers();
    const session = await auth.api.getSession({
      headers: reqHeaders,
    });

    if (!session || !session.user) {
      return null;
    }

    const rawUser = session.user as Record<string, unknown>;
    const role = (rawUser.role as AppRole) || "CUSTOMER";
    const isActive = rawUser.isActive !== false;

    if (!isActive) {
      return null;
    }

    return {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role,
      tenantId: (rawUser.tenantId as string) || DEFAULT_TENANT_ID,
      image: session.user.image ?? null,
      phone: (rawUser.phone as string) ?? null,
      isActive,
    };
  } catch {
    return null;
  }
}

/**
 * Exige une session ADMIN ou STAFF pour accéder aux pages d'administration.
 * Redirige vers /login si non connecté, ou vers / avec erreur si simple CUSTOMER.
 */
export async function requireAdminAccess(
  requiredPermission?: PermissionAction
): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?callbackUrl=/admin/dashboard");
  }

  if (!canAccessAdminSpace(user.role)) {
    redirect("/?error=unauthorized_admin_access");
  }

  if (requiredPermission && !hasPermission(user.role, requiredPermission)) {
    redirect("/admin/dashboard?error=insufficient_permissions");
  }

  return user;
}
