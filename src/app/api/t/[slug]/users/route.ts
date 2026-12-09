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
  originalEmail: z.string().email().optional(),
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
    const lookupEmail = (body.originalEmail || body.email).toLowerCase().trim();
    const newEmail = body.email.toLowerCase().trim();

    let user = await prisma.user.findUnique({ where: { email: lookupEmail } });
    if (!user && newEmail !== lookupEmail) {
      user = await prisma.user.findUnique({ where: { email: newEmail } });
    }
    if (!user) {
      // If user didn't exist yet in DB, create them with the new email & password
      user = await prisma.user.create({
        data: {
          email: newEmail,
          name: body.name?.trim() || newEmail.split("@")[0],
          passwordHash: hashPassword(body.password || "OpsFlow2025!"),
        },
      });
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          email: newEmail,
          ...(body.name ? { name: body.name.trim() } : {}),
          ...(body.password ? { passwordHash: hashPassword(body.password) } : {}),
        },
      });
    }

    const updatedMembership = await prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: ctx.tenantId, userId: user.id } },
      update: {
        ...(body.role ? { role: body.role } : {}),
        ...(body.department !== undefined ? { department: body.department } : {}),
        ...(body.active !== undefined ? { active: body.active } : {}),
      },
      create: {
        tenantId: ctx.tenantId,
        userId: user.id,
        role: body.role || Role.OPERATOR,
        department: body.department,
      },
    });

    return NextResponse.json({ ok: true, email: newEmail, membership: updatedMembership });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Error modificando usuario" }, { status: 400 });
  }
}
