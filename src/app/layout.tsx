import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpsFlow — Control de Procesos Multiempresa",
  description: "Plataforma multiempresa marca blanca para control de procesos, etapas, mensajería, alertas y reportes.",
  manifest: "/api/manifest",
  icons: {
    icon: "/multiplex-icon.svg",
    apple: "/multiplex-icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Multiplex",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
