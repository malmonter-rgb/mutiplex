import Link from "next/link";
import { Building2, ArrowRight, ShieldCheck, Layers, Bell, MessageSquare } from "lucide-react";
import { DEMO_TENANTS } from "@/lib/demo-tenants";

export default function HomePage() {
  const tenants = Object.values(DEMO_TENANTS);

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-amber-400 text-xs font-semibold tracking-wide uppercase">
            <ShieldCheck className="w-4 h-4" /> Plataforma Multiempresa Marca Blanca
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            OpsFlow <span className="text-slate-400 font-normal">SaaS</span>
          </h1>
          <p className="text-slate-400 max-w-2xl mx-auto text-sm sm:text-base">
            Cada empresa opera como una aplicación completamente independiente con su propia marca,
            niveles de cliente, etapas de proceso, usuarios, mensajería interna, alertas y reportes.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {tenants.map((t) => (
            <Link
              key={t.slug}
              href={`/t/${t.slug}`}
              className="group relative rounded-2xl bg-slate-900 border border-slate-800 p-6 hover:border-slate-600 transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-slate-950"
                    style={{ backgroundColor: t.primaryColor }}
                  >
                    <Building2 className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-800 text-slate-300">
                    /t/{t.slug}
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold">{t.name}</h2>
                  <p className="text-sm text-slate-400">{t.industry}</p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {t.stages.length} etapas
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {t.clientLevels.length} niveles de cliente
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {t.processes.length} procesos activos
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm font-semibold pt-2 border-t border-slate-800">
                <span style={{ color: t.primaryColor }}>Entrar al espacio de {t.name}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 text-center text-xs text-slate-400 pt-4">
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col items-center gap-1.5">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Aislamiento estricto por empresa</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <span>Chat interno y actividades</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col items-center gap-1.5">
            <Bell className="w-4 h-4 text-emerald-400" />
            <span>Alertas SLA y reportes diarios</span>
          </div>
        </div>
      </div>
    </main>
  );
}
