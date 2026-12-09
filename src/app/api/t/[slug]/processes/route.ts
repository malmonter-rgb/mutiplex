import { NextResponse } from "next/server";
import { z } from "zod";
import { NotificationType, ProcessPriority, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

const createProcessSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  clientId: z.string().min(1),
  templateId: z.string().min(1),
  priority: z.nativeEnum(ProcessPriority).default(ProcessPriority.MEDIUM),
  assignedToId: z.string().optional(),
  dueDate: z.string().datetime().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug, Role.MANAGER);
    const body = createProcessSchema.parse(await req.json());

    // Strict multi-tenant FK validation
    const [client, firstStage, count, tenant] = await Promise.all([
      prisma.client.findFirst({ where: { id: body.clientId, tenantId: ctx.tenantId } }),
      prisma.stage.findFirst({
        where: { templateId: body.templateId, tenantId: ctx.tenantId },
        orderBy: { order: "asc" },
      }),
      prisma.process.count({ where: { tenantId: ctx.tenantId } }),
      prisma.tenant.findUniqueOrThrow({ where: { id: ctx.tenantId } }),
    ]);

    if (!client || !firstStage) {
      return NextResponse.json({ error: "Cliente o plantilla no pertenece a esta empresa" }, { status: 400 });
    }

    const prefix =
      (tenant.settings as { codePrefix?: string } | null)?.codePrefix ||
      tenant.slug.slice(0, 3).toUpperCase();
    const code = `${prefix}-${new Date().getFullYear()}-${String(count + 1).padStart(3, "0")}`;

    const created = await prisma.process.create({
      data: {
        tenantId: ctx.tenantId,
        code,
        title: body.title,
        description: body.description,
        clientId: client.id,
        templateId: body.templateId,
        currentStageId: firstStage.id,
        priority: body.priority,
        assignedToId: body.assignedToId,
        createdById: ctx.userId,
        dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
      },
    });

    if (body.assignedToId) {
      await prisma.notification.create({
        data: {
          tenantId: ctx.tenantId,
          userId: body.assignedToId,
          type: NotificationType.PROCESS_ASSIGNED,
          title: `Nuevo proceso asignado: ${code}`,
          body: body.title,
          processId: created.id,
        },
      });
    }

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
