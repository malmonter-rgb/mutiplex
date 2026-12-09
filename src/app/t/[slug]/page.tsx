import { notFound } from "next/navigation";
import { DEMO_TENANTS } from "@/lib/demo-tenants";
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

  return <TenantWorkspace initialTenant={tenant} />;
}
