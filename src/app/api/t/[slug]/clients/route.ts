import { NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

const createClientSchema = z.object({
  name: z.string().min(2),
  contactName: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  levelName: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug, Role.MANAGER);
    const body = createClientSchema.parse(await req.json());

    const level =
      (body.levelName
        ? await prisma.clientLevel.findFirst({
            where: { tenantId: ctx.tenantId, name: body.levelName },
          })
        : null) ??
      (await prisma.clientLevel.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { priority: "desc" },
      }));

    if (!level) {
      return NextResponse.json({ error: "No hay niveles de cliente configurados" }, { status: 400 });
    }

    const client = await prisma.client.create({
      data: {
        tenantId: ctx.tenantId,
        name: body.name.trim(),
        contactName: body.contactName?.trim(),
        email: body.email?.trim(),
        phone: body.phone?.trim(),
        levelId: level.id,
        notes: body.notes?.trim(),
      },
      include: { level: true },
    });

    return NextResponse.json(client, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Error creando cliente" }, { status: 400 });
  }
}
