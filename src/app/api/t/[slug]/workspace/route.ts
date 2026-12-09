import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug);

    const [tenant, templates, clients, clientLevels, processes, members, notifications, messages, reports] =
      await Promise.all([
        prisma.tenant.findUniqueOrThrow({ where: { id: ctx.tenantId } }),
        prisma.processTemplate.findMany({
          where: { tenantId: ctx.tenantId },
          include: { stages: { orderBy: { order: "asc" } } },
        }),
        prisma.client.findMany({
          where: { tenantId: ctx.tenantId },
          include: { level: true },
          orderBy: { name: "asc" },
        }),
        prisma.clientLevel.findMany({
          where: { tenantId: ctx.tenantId },
          orderBy: { priority: "desc" },
        }),
        prisma.process.findMany({
          where: { tenantId: ctx.tenantId },
          include: {
            client: { include: { level: true } },
            currentStage: true,
            assignedTo: { select: { id: true, name: true, email: true } },
            activities: { orderBy: { createdAt: "asc" } },
          },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.membership.findMany({
          where: { tenantId: ctx.tenantId, active: true },
          include: { user: { select: { id: true, name: true, email: true } } },
        }),
        prisma.notification.findMany({
          where: { tenantId: ctx.tenantId, userId: ctx.userId },
          orderBy: { createdAt: "desc" },
          take: 25,
        }),
        prisma.message.findMany({
          where: { tenantId: ctx.tenantId },
          include: {
            sender: { select: { id: true, name: true } },
            recipient: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        prisma.reportLog.findMany({
          where: { tenantId: ctx.tenantId },
          orderBy: { generatedAt: "desc" },
          take: 10,
        }),
      ]);

    return NextResponse.json({
      tenant,
      role: ctx.role,
      templates,
      clients,
      clientLevels,
      processes,
      members,
      notifications,
      messages,
      reports,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg.startsWith("FORBIDDEN") ? 403 : 404;
    return NextResponse.json({ error: msg }, { status });
  }
}
