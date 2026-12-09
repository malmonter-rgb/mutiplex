import { notFound, redirect } from "next/navigation";
import { DEMO_TENANTS, type TenantConfig } from "@/lib/demo-tenants";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TenantWorkspace from "@/components/TenantWorkspace";

export const dynamic = "force-dynamic";

export default async function TenantPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const fallbackTenant = DEMO_TENANTS[slug];

  if (!fallbackTenant) {
    notFound();
  }

  const session = await getSession();
  if (!session || (!session.isSuperAdmin && session.activeTenantSlug !== slug)) {
    redirect(`/t/${slug}/login`);
  }

  let initialTenant: TenantConfig = fallbackTenant;
  try {
    const dbTenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { settings: true },
    });
    const settings = (dbTenant?.settings as Record<string, unknown>) || {};
    const ws = settings.workspaceState as { tenant?: TenantConfig } | undefined;
    if (ws?.tenant) {
      initialTenant = {
        ...fallbackTenant,
        ...ws.tenant,
      };
    }
  } catch {
    // fallback to default if DB read fails
  }

  return <TenantWorkspace initialTenant={initialTenant} />;
}
