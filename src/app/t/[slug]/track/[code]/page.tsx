"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Building2, CheckCircle2, Clock, Download, FileText, PackageCheck, ThumbsUp } from "lucide-react";
import type { TenantDocument, TenantProcess, TenantStage } from "@/lib/demo-tenants";

interface TrackData {
  tenant: { name: string; primaryColor: string; accentColor: string };
  process: TenantProcess;
  stages: TenantStage[];
}

export default function ClientTrackingPage() {
  const params = useParams<{ slug: string; code: string }>();
  const [data, setData] = useState<TrackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [approved, setApproved] = useState(false);

  useEffect(() => {
    fetch(`/api/t/${params.slug}/track/${encodeURIComponent(params.code)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [params.slug, params.code]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Cargando seguimiento en vivo...</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 max-w-md w-full text-center space-y-2">
          <h1 className="font-bold text-lg text-slate-900">Orden no encontrada</h1>
          <p className="text-sm text-slate-500">
            Verifica el código de seguimiento o contacta directamente a tu asesor.
          </p>
        </div>
      </main>
    );
  }

  const { tenant, process: proc, stages } = data;
  const currentStageIdx = Math.max(0, stages.findIndex((s) => s.id === proc.stageId));
  const currentStage = stages[currentStageIdx];
  const needsApproval = currentStage?.name.toLowerCase().includes("aprob");
  const clientDocs = (proc.documents || []).filter((d) => d.visibleToClient);

  function downloadDoc(doc: TenantDocument) {
    const a = document.createElement("a");
    if (doc.dataUrl) {
      a.href = doc.dataUrl;
      a.download = doc.name;
      a.click();
      return;
    }
    const blob = new Blob(
      [`Documento: ${doc.name}\nOperación: ${proc.code} — ${proc.title}\nCliente: ${proc.clientName}\nFecha: ${doc.uploadedAt}\n`],
      { type: "text/plain;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = doc.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div
          className="p-6 text-white flex items-center justify-between gap-4"
          style={{ backgroundColor: tenant.accentColor }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-950 font-bold"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg">{tenant.name}</h1>
              <p className="text-xs text-slate-300">Portal de Seguimiento en Vivo</p>
            </div>
          </div>
          <span className="font-mono text-xs px-3 py-1 rounded-full bg-white/15">
            {proc.code}
          </span>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-1">
            <span
              className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full text-white"
              style={{ backgroundColor: proc.clientLevelColor }}
            >
              {proc.clientName} · {proc.clientLevel}
            </span>
            <h2 className="text-xl font-bold text-slate-900 pt-1">{proc.title}</h2>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> {proc.startDate} → <strong>{proc.dueDate}</strong>
              </p>
              {(proc.originPort || proc.destinationPort) && (
                <span className="text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-lg">
                  🚢 {proc.originPort || "Origen"} → {proc.destinationPort || "Destino"}
                </span>
              )}
              {proc.incoterm && (
                <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg">
                  Incoterm {proc.incoterm}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Progreso de tu pedido
            </h3>
            <div className="space-y-2.5">
              {stages.map((st, idx) => {
                const completed = idx < currentStageIdx;
                const active = idx === currentStageIdx;
                return (
                  <div
                    key={st.id}
                    className={`flex items-center justify-between p-3 rounded-xl border ${
                      active
                        ? "border-slate-900 bg-slate-50"
                        : completed
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-slate-100 bg-white opacity-60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : active ? (
                        <PackageCheck
                          className="w-5 h-5 shrink-0"
                          style={{ color: tenant.primaryColor }}
                        />
                      ) : (
                        <span className="w-5 h-5 rounded-full border-2 border-slate-300 shrink-0" />
                      )}
                      <span className={`text-sm ${active ? "font-bold text-slate-900" : "text-slate-700"}`}>
                        {st.name}
                      </span>
                    </div>
                    {active && (
                      <span
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-slate-950"
                        style={{ backgroundColor: tenant.primaryColor }}
                      >
                        Etapa Actual
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {clientDocs.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Documentos Disponibles
              </h3>
              <div className="space-y-2">
                {clientDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{doc.name}</p>
                        <p className="text-[11px] text-slate-400">{doc.uploadedAt}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadDoc(doc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white shrink-0 hover:opacity-90"
                      style={{ backgroundColor: tenant.primaryColor }}
                    >
                      <Download className="w-3.5 h-3.5" /> Descargar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {needsApproval && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
              <p className="text-sm font-semibold text-amber-950">
                Tu orden espera confirmación para pasar a producción.
              </p>
              {approved ? (
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                  <CheckCircle2 className="w-5 h-5" /> ¡Diseño aprobado! Nuestro equipo ya fue notificado.
                </div>
              ) : (
                <button
                  onClick={() => setApproved(true)}
                  className="w-full py-2.5 rounded-xl font-semibold text-sm text-slate-950 flex items-center justify-center gap-2 shadow-sm hover:opacity-95"
                  style={{ backgroundColor: tenant.primaryColor }}
                >
                  <ThumbsUp className="w-4 h-4" /> Aprobar Diseño y Autorizar Producción
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
