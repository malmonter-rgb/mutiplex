import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug);
    const tenant = await prisma.tenant.findUniqueOrThrow({
      where: { id: ctx.tenantId },
      select: { settings: true },
    });
    const settings = (tenant.settings as Record<string, unknown>) || {};
    return NextResponse.json(
      { workspaceState: settings.workspaceState ?? null },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 401 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const ctx = await requireTenantContext(slug);
    const body = await req.json();

    const tenant = await prisma.tenant.findUniqueOrThrow({
      where: { id: ctx.tenantId },
      select: { settings: true },
    });
    const currentSettings = (tenant.settings as Record<string, unknown>) || {};

    await prisma.tenant.update({
      where: { id: ctx.tenantId },
      data: {
        settings: {
          ...currentSettings,
          workspaceState: body.workspaceState,
        },
      },
    });

    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
