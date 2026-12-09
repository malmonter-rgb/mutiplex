import { NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@prisma/client";
import { scryptSync, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.nativeEnum(Role).default(Role.OPERATOR),
  department: z.string().optional(),
});

const updateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).optional(),
  password: z.string().min(6).optional(),
  role: z.nativeEnum(Role).optional(),
  department: z.string().optional(),
  active: z.boolean().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug, Role.MANAGER);
    const body = createUserSchema.parse(await req.json());
    const email = body.email.toLowerCase().trim();

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: body.name.trim(),
          passwordHash: hashPassword(body.password),
        },
      });
    }

    const membership = await prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: ctx.tenantId, userId: user.id } },
      update: {
        role: body.role,
        department: body.department,
        active: true,
      },
      create: {
        tenantId: ctx.tenantId,
        userId: user.id,
        role: body.role,
        department: body.department,
      },
    });

    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email }, membership }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Error creando usuario" }, { status: 400 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug, Role.MANAGER);
    const body = updateUserSchema.parse(await req.json());
    const email = body.email.toLowerCase().trim();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    const membership = await prisma.membership.findUnique({
      where: { tenantId_userId: { tenantId: ctx.tenantId, userId: user.id } },
    });
    if (!membership) {
      return NextResponse.json({ error: "Usuario no pertenece a esta empresa" }, { status: 403 });
    }

    if (body.name || body.password) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(body.name ? { name: body.name.trim() } : {}),
          ...(body.password ? { passwordHash: hashPassword(body.password) } : {}),
        },
      });
    }

    const updatedMembership = await prisma.membership.update({
      where: { id: membership.id },
      data: {
        ...(body.role ? { role: body.role } : {}),
        ...(body.department !== undefined ? { department: body.department } : {}),
        ...(body.active !== undefined ? { active: body.active } : {}),
      },
    });

    return NextResponse.json({ ok: true, membership: updatedMembership });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Error modificando usuario" }, { status: 400 });
  }
}
