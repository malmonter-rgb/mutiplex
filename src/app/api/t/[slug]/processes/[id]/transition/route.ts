import { NextResponse } from "next/server";
import { z } from "zod";
import { NotificationType, ProcessStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

const transitionSchema = z.object({
  stageId: z.string().min(1),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const ctx = await requireTenantContext(slug, Role.OPERATOR);
    const { stageId } = transitionSchema.parse(await req.json());

    const [proc, targetStage] = await Promise.all([
      prisma.process.findFirst({ where: { id, tenantId: ctx.tenantId } }),
      prisma.stage.findFirst({ where: { id: stageId, tenantId: ctx.tenantId } }),
    ]);

    if (!proc || !targetStage) {
      return NextResponse.json({ error: "Proceso o etapa no encontrado en esta empresa" }, { status: 404 });
    }

    const updated = await prisma.process.update({
      where: { id: proc.id },
      data: {
        currentStageId: targetStage.id,
        stageEnteredAt: new Date(),
        status: targetStage.isFinal ? ProcessStatus.COMPLETED : ProcessStatus.IN_PROGRESS,
      },
    });

    if (proc.assignedToId) {
      await prisma.notification.create({
        data: {
          tenantId: ctx.tenantId,
          userId: proc.assignedToId,
          type: NotificationType.STAGE_CHANGED,
          title: `${proc.code} movido a ${targetStage.name}`,
          body: `El proceso "${proc.title}" cambió de etapa.`,
          processId: proc.id,
        },
      });
    }

    return NextResponse.json(updated);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
