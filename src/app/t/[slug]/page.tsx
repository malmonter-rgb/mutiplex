import { notFound, redirect } from "next/navigation";
import { DEMO_TENANTS } from "@/lib/demo-tenants";
import { getSession } from "@/lib/auth";
import TenantWorkspace from "@/components/TenantWorkspace";

export default async function TenantPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tenant = DEMO_TENANTS[slug];

  if (!tenant) {
    notFound();
  }

  const session = await getSession();
  if (!session || (!session.isSuperAdmin && session.activeTenantSlug !== slug)) {
    redirect(`/t/${slug}/login`);
  }

  return <TenantWorkspace initialTenant={tenant} />;
}
