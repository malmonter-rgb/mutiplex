import { NextResponse } from "next/server";
import { z } from "zod";
import { ProcessStatus, ReportType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

const reportSchema = z.object({
  type: z.nativeEnum(ReportType).default(ReportType.DAILY),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug, Role.MANAGER);
    const { type } = reportSchema.parse(await req.json());

    const now = new Date();
    const hoursBack = type === ReportType.DAILY ? 24 : 24 * 7;
    const periodStart = new Date(now.getTime() - hoursBack * 3600 * 1000);

    const processes = await prisma.process.findMany({
      where: { tenantId: ctx.tenantId },
      include: { currentStage: true, client: { include: { level: true } } },
    });

    const openProcesses = processes.filter(
      (p) => p.status !== ProcessStatus.COMPLETED && p.status !== ProcessStatus.CANCELLED
    );
    const completedInPeriod = processes.filter(
      (p) => p.status === ProcessStatus.COMPLETED && p.updatedAt >= periodStart
    );

    const slaBreaches = openProcesses.filter((p) => {
      const maxH = p.currentStage.maxHours;
      if (!maxH) return false;
      const elapsedH = (now.getTime() - p.stageEnteredAt.getTime()) / 3600000;
      return elapsedH > maxH;
    });

    const byStage: Record<string, number> = {};
    for (const p of openProcesses) {
      byStage[p.currentStage.name] = (byStage[p.currentStage.name] || 0) + 1;
    }

    const report = await prisma.reportLog.create({
      data: {
        tenantId: ctx.tenantId,
        type,
        periodStart,
        periodEnd: now,
        summaryJson: {
          activeProcesses: openProcesses.length,
          completedInPeriod: completedInPeriod.length,
          slaBreaches: slaBreaches.length,
          byStage,
        },
      },
    });

    return NextResponse.json(report, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
