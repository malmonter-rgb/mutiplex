"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Building2, Lock, Mail, AlertCircle } from "lucide-react";
import { DEMO_TENANTS } from "@/lib/demo-tenants";

export default function TenantLoginPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const tenant = DEMO_TENANTS[params.slug];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!tenant) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Empresa no encontrada.</p>
      </main>
    );
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Usuario o contraseña incorrectos");
        setLoading(false);
        return;
      }
      const hasAccess =
        data.user?.isSuperAdmin ||
        (Array.isArray(data.tenants) &&
          data.tenants.some((t: { slug: string }) => t.slug === tenant.slug));
      if (!hasAccess) {
        setError("Tu usuario no tiene acceso a esta empresa.");
        setLoading(false);
        return;
      }
      router.push(`/t/${tenant.slug}`);
      router.refresh();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div
          className="p-6 text-white flex items-center gap-3"
          style={{ backgroundColor: tenant.accentColor }}
        >
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-950 font-bold"
            style={{ backgroundColor: tenant.primaryColor }}
          >
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg">{tenant.name}</h1>
            <p className="text-xs text-slate-300">Acceso privado de equipo</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Correo electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@empresa.com"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl font-semibold text-sm text-slate-950 shadow-sm hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: tenant.primaryColor }}
          >
            {loading ? "Verificando..." : `Iniciar Sesión en ${tenant.name}`}
          </button>
        </form>
      </div>
    </main>
  );
}
