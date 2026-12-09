import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEMO_TENANTS, type TenantConfig } from "@/lib/demo-tenants";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  let tenant: TenantConfig | undefined = DEMO_TENANTS[slug];
  let machines: { status: string }[] = [
    { status: "EN_USO" },
    { status: "DISPONIBLE" },
    { status: "EN_USO" },
    { status: "DISPONIBLE" },
  ];

  try {
    const dbTenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { settings: true },
    });
    const settings = (dbTenant?.settings as Record<string, unknown>) || {};
    const ws = settings.workspaceState as { tenant?: TenantConfig; machines?: { status: string }[] } | undefined;
    if (ws?.tenant) tenant = ws.tenant;
    if (Array.isArray(ws?.machines)) machines = ws.machines;
  } catch {
    // fallback to default
  }

  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const maxCap = Math.max(tenant.team.length * 3, 1);
  const capacityPct = Math.min(100, Math.round((tenant.processes.length / maxCap) * 100));
  const machinesAvailable = machines.filter((m) => m.status === "DISPONIBLE").length;

  let slaAlerts = 0;
  const orders = tenant.processes.slice(0, 5).map((p) => {
    const tpl = tenant!.templates.find((t) => t.id === p.templateId) || tenant!.templates[0];
    const total = tpl ? tpl.stageIds.length : tenant!.stages.length;
    const idx = tpl ? Math.max(0, tpl.stageIds.indexOf(p.stageId)) : 0;
    const pct = total > 0 ? Math.round(((idx + 1) / total) * 100) : 0;
    const st = tenant!.stages.find((s) => s.id === p.stageId);
    const overdue = st?.maxHours ? p.hoursInStage > st.maxHours : false;
    if (overdue) slaAlerts++;
    return {
      code: p.code,
      title: p.title,
      clientName: p.clientName,
      stageName: st?.name || "En proceso",
      pct,
      dueDate: p.dueDate,
      overdue,
    };
  });

  return NextResponse.json(
    {
      tenantName: tenant.name,
      activeOrders: tenant.processes.length,
      slaAlerts,
      capacityPct,
      capacityLabel:
        capacityPct < 70
          ? "DISPONIBLE"
          : capacityPct < 90
          ? "MODERADA"
          : "SATURADO",
      machinesAvailable,
      machinesTotal: machines.length,
      orders,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
