"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Building2, Plus, ExternalLink, Power, Users, Layers } from "lucide-react";
import { DEMO_TENANTS, type TenantConfig } from "@/lib/demo-tenants";

interface ManagedCompany {
  slug: string;
  name: string;
  industry: string;
  primaryColor: string;
  active: boolean;
  usersCount: number;
  processesCount: number;
}

export default function SuperAdminPage() {
  const [companies, setCompanies] = useState<ManagedCompany[]>(
    Object.values(DEMO_TENANTS).map((t: TenantConfig) => ({
      slug: t.slug,
      name: t.name,
      industry: t.industry,
      primaryColor: t.primaryColor,
      active: true,
      usersCount: t.team.length,
      processesCount: t.processes.length,
    }))
  );

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#10B981");
  const [managerEmail, setManagerEmail] = useState("");

  function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    setCompanies((prev) => [
      {
        slug,
        name: name.trim(),
        industry: industry.trim() || "Servicios Empresariales",
        primaryColor,
        active: true,
        usersCount: 1,
        processesCount: 0,
      },
      ...prev,
    ]);
    setName("");
    setIndustry("");
    setManagerEmail("");
    setShowCreate(false);
  }

  function toggleCompany(slug: string) {
    setCompanies((prev) =>
      prev.map((c) => (c.slug === slug ? { ...c, active: !c.active } : c))
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" /> Consola Superadministrador
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold">Gestión Global de Empresas</h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Solo tú tienes acceso a esta vista. Cada empresa opera aislada en su propia ruta.
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300"
          >
            <Plus className="w-4 h-4" /> Nueva Empresa
          </button>
        </header>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-slate-400">Empresas Registradas</p>
            <p className="text-3xl font-bold mt-1">{companies.length}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-slate-400">Empresas Activas</p>
            <p className="text-3xl font-bold mt-1 text-emerald-400">
              {companies.filter((c) => c.active).length}
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-slate-400">Total Procesos Activos</p>
            <p className="text-3xl font-bold mt-1">
              {companies.reduce((acc, c) => acc + c.processesCount, 0)}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {companies.map((c) => (
            <div
              key={c.slug}
              className={`bg-slate-900 border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 ${
                c.active ? "border-slate-800" : "border-red-900/60 opacity-65"
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-950 font-bold"
                  style={{ backgroundColor: c.primaryColor }}
                >
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-base">{c.name}</h2>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        c.active ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {c.active ? "Activa" : "Suspendida"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{c.industry} · <span className="font-mono">/t/{c.slug}</span></p>
                  <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {c.usersCount} usuarios</span>
                    <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {c.processesCount} procesos</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleCompany(c.slug)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  <Power className="w-3.5 h-3.5" /> {c.active ? "Suspender" : "Activar"}
                </button>
                <Link
                  href={`/t/${c.slug}/login`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  Login Empresa
                </Link>
                {DEMO_TENANTS[c.slug] && (
                  <Link
                    href={`/t/${c.slug}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-950"
                    style={{ backgroundColor: c.primaryColor }}
                  >
                    Abrir <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {showCreate && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
            <form
              onSubmit={handleCreateCompany}
              className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4"
            >
              <h3 className="font-bold text-lg">Crear Nueva Empresa</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nombre de la Empresa</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Imprenta Norte"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Rubro / Industria</label>
                  <input
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="Ej. Diseño y Rotulación"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Correo del Gerente / Dueño inicial</label>
                  <input
                    type="email"
                    value={managerEmail}
                    onChange={(e) => setManagerEmail(e.target.value)}
                    placeholder="gerencia@empresa.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Color de Marca</label>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-16 rounded bg-slate-950 border border-slate-800 cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-xs rounded-xl border border-slate-700 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-400 text-slate-950"
                >
                  Crear Empresa
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
