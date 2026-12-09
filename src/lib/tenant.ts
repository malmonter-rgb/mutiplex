import { prisma } from "./prisma";
import { getSession } from "./auth";
import { Role } from "@prisma/client";

export interface TenantContext {
  tenantId: string;
  tenantSlug: string;
  userId: string;
  role: Role;
  isSuperAdmin: boolean;
}

const ROLE_WEIGHT: Record<Role, number> = {
  VIEWER: 1,
  OPERATOR: 2,
  MANAGER: 3,
  ADMIN: 4,
  OWNER: 5,
};

export function hasMinRole(actual: Role, required: Role): boolean {
  return ROLE_WEIGHT[actual] >= ROLE_WEIGHT[required];
}

/**
 * Resolves and validates that the current authenticated user has an active
 * membership in the requested tenant (strict multi-tenant isolation).
 */
export async function requireTenantContext(
  slug: string,
  minRole: Role = Role.VIEWER
): Promise<TenantContext> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }

  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    select: { id: true, slug: true },
  });

  if (!tenant) {
    throw new Error("TENANT_NOT_FOUND");
  }

  const membership = await prisma.membership.findUnique({
    where: {
      tenantId_userId: {
        tenantId: tenant.id,
        userId: session.userId,
      },
    },
    select: { role: true, active: true },
  });

  if (!membership || !membership.active) {
    if (!session.isSuperAdmin) {
      throw new Error("FORBIDDEN_TENANT");
    }
    return {
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      userId: session.userId,
      role: Role.OWNER,
      isSuperAdmin: true,
    };
  }

  if (!hasMinRole(membership.role, minRole)) {
    throw new Error("FORBIDDEN_ROLE");
  }

  return {
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    userId: session.userId,
    role: membership.role,
    isSuperAdmin: session.isSuperAdmin,
  };
}
