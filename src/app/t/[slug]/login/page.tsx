"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Building2, Lock, Mail } from "lucide-react";
import { DEMO_TENANTS } from "@/lib/demo-tenants";

export default function TenantLoginPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const tenant = DEMO_TENANTS[params.slug];
  const [email, setEmail] = useState("sofia@printbee.com");
  const [password, setPassword] = useState("OpsFlow2025!");

  if (!tenant) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Empresa no encontrada.</p>
      </main>
    );
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/t/${tenant.slug}`);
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
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Correo electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl font-semibold text-sm text-slate-950 shadow-sm hover:opacity-95"
            style={{ backgroundColor: tenant.primaryColor }}
          >
            Iniciar Sesión en {tenant.name}
          </button>
        </form>
      </div>
    </main>
  );
}
