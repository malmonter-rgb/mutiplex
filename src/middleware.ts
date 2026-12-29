import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SUBDOMAIN_TO_TENANT: Record<string, string> = {
  printbee: "print-bee",
  "print-bee": "print-bee",
  acme: "acme-logistics",
  logistic: "multiplex",
  logistics: "multiplex",
  aduanas: "multiplex",
  multiplex: "multiplex",
};

export function middleware(req: NextRequest) {
  const host = req.headers.get("host") || "";
  const subdomain = host.split(".")[0]?.toLowerCase();
  const tenantSlug = SUBDOMAIN_TO_TENANT[subdomain];
  const { pathname } = req.nextUrl;

  if (
    tenantSlug &&
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/_next") &&
    !pathname.includes(".")
  ) {
    // Strictly isolate this subdomain to its own tenant only
    if (pathname.startsWith("/superadmin") || (pathname.startsWith("/t/") && !pathname.startsWith(`/t/${tenantSlug}`))) {
      const url = req.nextUrl.clone();
      url.pathname = `/t/${tenantSlug}`;
      return NextResponse.redirect(url);
    }

    if (!pathname.startsWith(`/t/${tenantSlug}`)) {
      const url = req.nextUrl.clone();
      url.pathname = pathname === "/" ? `/t/${tenantSlug}` : `/t/${tenantSlug}${pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
