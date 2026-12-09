import { NextResponse } from "next/server";
import { z } from "zod";
import { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

const messageSchema = z.object({
  content: z.string().min(1),
  processId: z.string().optional(),
  recipientId: z.string().optional(),
  channel: z.string().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug);
    const body = messageSchema.parse(await req.json());

    const msg = await prisma.message.create({
      data: {
        tenantId: ctx.tenantId,
        senderId: ctx.userId,
        processId: body.processId,
        recipientId: body.recipientId,
        channel: body.channel,
        content: body.content,
      },
      include: {
        sender: { select: { id: true, name: true } },
      },
    });

    if (body.recipientId) {
      await prisma.notification.create({
        data: {
          tenantId: ctx.tenantId,
          userId: body.recipientId,
          type: NotificationType.NEW_MESSAGE,
          title: `Nuevo mensaje de ${msg.sender.name}`,
          body: body.content.slice(0, 120),
          processId: body.processId,
        },
      });
    }

    return NextResponse.json(msg, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
