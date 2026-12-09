import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEMO_TENANTS, type TenantConfig } from "@/lib/demo-tenants";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string; code: string }> }
) {
  const { slug, code } = await params;
  let tenant: TenantConfig | undefined = DEMO_TENANTS[slug];

  try {
    const dbTenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { settings: true },
    });
    const settings = (dbTenant?.settings as Record<string, unknown>) || {};
    const ws = settings.workspaceState as { tenant?: TenantConfig } | undefined;
    if (ws?.tenant) tenant = ws.tenant;
  } catch {
    // fallback
  }

  if (!tenant) {
    return NextResponse.json({ error: "Empresa no encontrada" }, { status: 404 });
  }

  const proc = tenant.processes.find((p) => p.code.toLowerCase() === code.toLowerCase());
  if (!proc) {
    return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 });
  }

  const tpl = tenant.templates.find((t) => t.id === proc.templateId) || tenant.templates[0];
  const stages = tpl
    ? tpl.stageIds
        .map((id) => tenant!.stages.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
    : tenant.stages;

  return NextResponse.json(
    {
      tenant: {
        name: tenant.name,
        primaryColor: tenant.primaryColor,
        accentColor: tenant.accentColor,
      },
      process: proc,
      stages,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
