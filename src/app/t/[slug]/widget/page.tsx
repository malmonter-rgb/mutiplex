"use client";

import React from "react";
import { useParams } from "next/navigation";
import { Building2, AlertTriangle, ExternalLink } from "lucide-react";
import { DEMO_TENANTS } from "@/lib/demo-tenants";

export default function TenantWidgetPage() {
  const params = useParams<{ slug: string }>();
  const tenant = DEMO_TENANTS[params.slug];

  if (!tenant) return null;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-3 flex items-start justify-center">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-950"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-bold text-sm leading-none">{tenant.name}</h1>
              <p className="text-[10px] text-slate-400 mt-0.5">Widget en vivo</p>
            </div>
          </div>
          <a
            href={`/t/${tenant.slug}`}
            target="_blank"
            rel="noreferrer"
            className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1"
          >
            Abrir <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="space-y-2">
          {tenant.processes.slice(0, 4).map((p) => {
            const tpl = tenant.templates.find((t) => t.id === p.templateId) || tenant.templates[0];
            const total = tpl ? tpl.stageIds.length : tenant.stages.length;
            const idx = tpl ? Math.max(0, tpl.stageIds.indexOf(p.stageId)) : 0;
            const pct = total > 0 ? Math.round(((idx + 1) / total) * 100) : 0;
            const st = tenant.stages.find((s) => s.id === p.stageId);
            const overdue = st?.maxHours ? p.hoursInStage > st.maxHours : false;

            return (
              <div
                key={p.id}
                className={`p-2.5 rounded-xl bg-slate-950/80 border space-y-1.5 ${
                  overdue ? "border-red-500/50" : "border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{p.title}</span>
                  {overdue && <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>{p.clientName}</span>
                  <span>{p.dueDate}</span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: total }).map((_, i) => (
                      <React.Fragment key={i}>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            i <= idx ? "bg-emerald-500" : "bg-slate-700"
                          }`}
                        />
                        {i < total - 1 && (
                          <span
                            className={`w-2.5 h-0.5 ${
                              i < idx ? "bg-emerald-500" : "bg-slate-800"
                            }`}
                          />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <span className="text-[10px] font-bold text-emerald-400">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
