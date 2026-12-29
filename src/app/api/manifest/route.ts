import { NextRequest, NextResponse } from "next/server";

export function GET(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase();
  const isMultiplex =
    host.startsWith("logistic.") ||
    host.startsWith("logistics.") ||
    host.startsWith("aduanas.") ||
    host.startsWith("multiplex.");

  if (isMultiplex) {
    return NextResponse.json(
      {
        name: "Multiplex Logistics",
        short_name: "Multiplex",
        description: "Control de Importaciones, Cargas Marítimas, Aéreas y Despacho Aduanal.",
        start_url: "/",
        display: "standalone",
        background_color: "#0F172A",
        theme_color: "#0284C7",
        orientation: "portrait-primary",
        icons: [
          {
            src: "/multiplex-icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/manifest+json",
        },
      }
    );
  }

  return NextResponse.json(
    {
      name: "OpsFlow — Control de Procesos",
      short_name: "OpsFlow",
      description: "Plataforma multiempresa de control de procesos, etapas, alertas y reportes.",
      start_url: "/",
      display: "standalone",
      background_color: "#0F172A",
      theme_color: "#0F172A",
      icons: [
        {
          src: "/icon-192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/icon-512.png",
          sizes: "512x512",
          type: "image/png",
        },
      ],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
      },
    }
  );
}
