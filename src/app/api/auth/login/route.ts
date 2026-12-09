import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = loginSchema.parse(await req.json());
    const user = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
      include: {
        memberships: {
          where: { active: true },
          include: { tenant: { select: { id: true, slug: true, name: true, primaryColor: true } } },
        },
      },
    });

    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 });
    }

    const defaultTenant = user.memberships[0]?.tenant;
    if (!defaultTenant && !user.isSuperAdmin) {
      return NextResponse.json({ error: "Usuario sin empresas activas" }, { status: 403 });
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      isSuperAdmin: user.isSuperAdmin,
      activeTenantSlug: defaultTenant?.slug ?? "print-bee",
    });

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, isSuperAdmin: user.isSuperAdmin },
      tenants: user.memberships.map((m) => ({
        ...m.tenant,
        role: m.role,
        department: m.department,
      })),
    });
  } catch (error) {
    return NextResponse.json({ error: "Error en inicio de sesión", detail: String(error) }, { status: 400 });
  }
}
