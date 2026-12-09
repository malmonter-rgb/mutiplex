"use client";

import React, { useMemo, useState } from "react";
import {
  Kanban,
  MessageSquare,
  Bell,
  BarChart3,
  Settings,
  Plus,
  CheckCircle2,
  Circle,
  AlertTriangle,
  ArrowRight,
  Send,
  Download,
  Building2,
  Users,
  Clock,
  Search,
  Phone,
  Mail,
  ExternalLink,
  UserCheck,
  X,
  CalendarRange,
} from "lucide-react";
import type { TenantConfig, TenantProcess } from "@/lib/demo-tenants";

type TabId = "kanban" | "clients" | "capacity" | "messages" | "alerts" | "reports" | "settings";

export default function TenantWorkspace({ initialTenant }: { initialTenant: TenantConfig }) {
  const [tenant, setTenant] = useState<TenantConfig>(initialTenant);
  const [activeTab, setActiveTab] = useState<TabId>("kanban");
  const [newMessage, setNewMessage] = useState("");
  const [selectedProcessCode, setSelectedProcessCode] = useState<string>("");
  const [newProcTitle, setNewProcTitle] = useState("");
  const [newProcClient, setNewProcClient] = useState(initialTenant.clients[0]?.name || "Nuevo Cliente");
  const [showNewModal, setShowNewModal] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [clientLevelFilter, setClientLevelFilter] = useState("ALL");
  const [selectedClientId, setSelectedClientId] = useState<string>(initialTenant.clients[0]?.id || "");
  const [kanbanClientFilter, setKanbanClientFilter] = useState<string | null>(null);
  const [kanbanSearch, setKanbanSearch] = useState("");
  const [kanbanPaceFilter, setKanbanPaceFilter] = useState<"ALL" | "GOOD" | "SLOW">("ALL");
  const [drawerProcessId, setDrawerProcessId] = useState<string | null>(null);
  const [newUserName, setNewUserName] = useState("");
  const [newUserDept, setNewUserDept] = useState("Producción");
  const [newUserRole, setNewUserRole] = useState("GERENCIA");
  const [newUserPerms, setNewUserPerms] = useState<string[]>(["Crear procesos", "Mover etapas", "Ver reportes", "Ver Gantt"]);
  const [teamPermissions, setTeamPermissions] = useState<Record<string, string[]>>({
    "Carlos Mendoza": ["Control Total", "Crear procesos", "Mover etapas", "Ver reportes", "Ver Gantt"],
    "Sofía Ramírez": ["Gerencia", "Crear procesos", "Mover etapas", "Ver reportes", "Ver Gantt"],
    "Diego Torres": ["Mover etapas", "Chat interno"],
    "Valeria Cruz": ["Mover etapas", "Chat interno"],
  });

  const ALL_PERMS = ["Crear procesos", "Mover etapas", "Gestionar clientes", "Ver reportes", "Ver Gantt", "Configurar empresa"];

  function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    if (!newUserName.trim()) return;
    const uname = newUserName.trim();
    setTenant((prev) => ({
      ...prev,
      team: [...prev.team, { name: uname, role: newUserRole, department: newUserDept }],
    }));
    setTeamPermissions((prev) => ({ ...prev, [uname]: newUserPerms }));
    setNewUserName("");
  }

  function toggleNewUserPerm(perm: string) {
    setNewUserPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  const drawerProcess = useMemo(
    () => tenant.processes.find((p) => p.id === drawerProcessId) || null,
    [tenant.processes, drawerProcessId]
  );

  const unreadAlerts = useMemo(
    () => tenant.notifications.filter((n) => !n.read).length,
    [tenant.notifications]
  );

  const slaBreaches = useMemo(() => {
    return tenant.processes.filter((p) => {
      const stage = tenant.stages.find((s) => s.id === p.stageId);
      return stage ? p.hoursInStage > stage.maxHours : false;
    });
  }, [tenant.processes, tenant.stages]);

  function advanceStage(proc: TenantProcess) {
    const idx = tenant.stages.findIndex((s) => s.id === proc.stageId);
    if (idx === -1 || idx >= tenant.stages.length - 1) return;
    const nextStage = tenant.stages[idx + 1];

    setTenant((prev) => ({
      ...prev,
      processes: prev.processes.map((p) =>
        p.id === proc.id ? { ...p, stageId: nextStage.id, hoursInStage: 0 } : p
      ),
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: `${proc.code} movido a ${nextStage.name}`,
          body: `"${proc.title}" avanzó de etapa correctamente.`,
          type: "STAGE_CHANGED",
          read: false,
          time: "Ahora",
        },
        ...prev.notifications,
      ],
    }));
  }

  function toggleActivity(procId: string, actId: string) {
    setTenant((prev) => ({
      ...prev,
      processes: prev.processes.map((p) =>
        p.id === procId
          ? {
              ...p,
              activities: p.activities.map((a) =>
                a.id === actId ? { ...a, done: !a.done } : a
              ),
            }
          : p
      ),
    }));
  }

  function handleCreateProcess(e: React.FormEvent) {
    e.preventDefault();
    if (!newProcTitle.trim()) return;
    const firstStage = tenant.stages[0];
    const level = tenant.clientLevels[0];
    const codePrefix = tenant.slug.slice(0, 2).toUpperCase();
    const newCode = `${codePrefix}-2025-00${tenant.processes.length + 1}`;

    const created: TenantProcess = {
      id: `p-${Date.now()}`,
      code: newCode,
      title: newProcTitle.trim(),
      clientName: newProcClient.trim() || "Cliente General",
      clientLevel: level.name,
      clientLevelColor: level.color,
      stageId: firstStage.id,
      priority: "HIGH",
      assignee: tenant.team[0]?.name || "Sin asignar",
      startDate: "05 Dic 2026",
      dueDate: "08 Dic 2026",
      hoursInStage: 0,
      activities: [
        { id: `a-${Date.now()}`, title: "Revisión inicial y validación", assignee: tenant.team[0]?.name || "Equipo", done: false },
      ],
    };

    setTenant((prev) => ({
      ...prev,
      processes: [created, ...prev.processes],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: `Nuevo proceso creado: ${newCode}`,
          body: created.title,
          type: "PROCESS_ASSIGNED",
          read: false,
          time: "Ahora",
        },
        ...prev.notifications,
      ],
    }));
    setNewProcTitle("");
    setShowNewModal(false);
  }

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setTenant((prev) => ({
      ...prev,
      messages: [
        {
          id: `m-${Date.now()}`,
          sender: prev.team[0]?.name || "Usuario",
          role: prev.team[0]?.department || "Equipo",
          processCode: selectedProcessCode || undefined,
          content: newMessage.trim(),
          time: "Ahora",
        },
        ...prev.messages,
      ],
    }));
    setNewMessage("");
  }

  function markAllRead() {
    setTenant((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }

  function exportCsvReport(kind: "DIARIO" | "SEMANAL") {
    const rows = [
      ["Codigo", "Titulo", "Cliente", "Nivel", "Etapa", "Responsable", "HorasEnEtapa"],
      ...tenant.processes.map((p) => {
        const st = tenant.stages.find((s) => s.id === p.stageId)?.name || "";
        return [p.code, p.title, p.clientName, p.clientLevel, st, p.assignee, String(p.hoursInStage)];
      }),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tenant.slug}-reporte-${kind.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setReportNotice(`Reporte ${kind} generado y descargado para ${tenant.name}.`);
  }

  const navItems: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "kanban", label: tenant.processPlural, icon: <Kanban className="w-5 h-5" /> },
    { id: "clients", label: "Clientes", icon: <UserCheck className="w-5 h-5" /> },
    { id: "capacity", label: "Capacidad / Gantt", icon: <CalendarRange className="w-5 h-5" /> },
    { id: "messages", label: "Mensajes", icon: <MessageSquare className="w-5 h-5" /> },
    { id: "alerts", label: "Alertas", icon: <Bell className="w-5 h-5" />, badge: unreadAlerts },
    { id: "reports", label: "Reportes", icon: <BarChart3 className="w-5 h-5" /> },
    { id: "settings", label: "Empresa", icon: <Settings className="w-5 h-5" /> },
  ];

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    return tenant.clients.filter((c) => {
      const matchesLevel = clientLevelFilter === "ALL" || c.level === clientLevelFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.contactName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q);
      return matchesLevel && matchesQuery;
    });
  }, [tenant.clients, clientSearch, clientLevelFilter]);

  const activeClient = useMemo(
    () => tenant.clients.find((c) => c.id === selectedClientId) || filteredClients[0] || null,
    [tenant.clients, selectedClientId, filteredClients]
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex md:w-64 flex-col justify-between text-white p-5 shrink-0"
        style={{ backgroundColor: tenant.accentColor }}
      >
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-950 font-bold shrink-0"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base truncate">{tenant.name}</h1>
              <p className="text-xs text-slate-300 truncate">{tenant.industry}</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active ? "text-slate-950 font-semibold" : "text-slate-200 hover:bg-white/10"
                  }`}
                  style={active ? { backgroundColor: tenant.primaryColor } : undefined}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-red-500 text-white font-bold">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 text-xs text-slate-400">
          Entorno privado de <span className="text-white font-semibold">{tenant.name}</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-slate-950 font-bold shrink-0"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-slate-900 truncate">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Espacio aislado: <span className="font-mono">/t/{tenant.slug}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {slaBreaches.length > 0 && (
              <button
                onClick={() => setActiveTab("alerts")}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold border border-red-200"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {slaBreaches.length} alerta(s) SLA
              </button>
            )}
            <button
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-950 shadow-sm hover:opacity-95 transition-opacity"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Nueva {tenant.processSingular}</span>
              <span className="sm:hidden">Nueva</span>
            </button>
          </div>
        </header>

        {/* TAB: KANBAN */}
        {activeTab === "kanban" && (
          <div className="p-4 sm:p-6 overflow-x-auto flex-1 space-y-4">
            {/* Search & Pace Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={kanbanSearch}
                  onChange={(e) => setKanbanSearch(e.target.value)}
                  placeholder="Buscar por código, título o cliente..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  onClick={() => setKanbanPaceFilter("ALL")}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    kanbanPaceFilter === "ALL" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  Todos
                </button>
                <button
                  onClick={() => setKanbanPaceFilter("GOOD")}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    kanbanPaceFilter === "GOOD" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  A buen ritmo
                </button>
                <button
                  onClick={() => setKanbanPaceFilter("SLOW")}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    kanbanPaceFilter === "SLOW" ? "bg-red-600 text-white" : "bg-red-50 text-red-700"
                  }`}
                >
                  Lentos / Atrasados
                </button>
              </div>
            </div>

            {kanbanClientFilter && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-950">
                <span>Filtrado por cliente: {kanbanClientFilter}</span>
                <button
                  onClick={() => setKanbanClientFilter(null)}
                  className="hover:text-red-600"
                  title="Quitar filtro"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div className="flex gap-4 min-w-max pb-4">
              {tenant.stages.map((stage) => {
                const q = kanbanSearch.trim().toLowerCase();
                const stageProcs = tenant.processes.filter((p) => {
                  if (p.stageId !== stage.id) return false;
                  if (kanbanClientFilter && p.clientName !== kanbanClientFilter) return false;
                  if (
                    q &&
                    !p.code.toLowerCase().includes(q) &&
                    !p.title.toLowerCase().includes(q) &&
                    !p.clientName.toLowerCase().includes(q)
                  ) {
                    return false;
                  }
                  const ratio = stage.maxHours ? p.hoursInStage / stage.maxHours : 0;
                  if (kanbanPaceFilter === "GOOD" && ratio >= 0.65) return false;
                  if (kanbanPaceFilter === "SLOW" && ratio < 0.65) return false;
                  return true;
                });
                return (
                  <div
                    key={stage.id}
                    className="w-80 bg-slate-100/90 rounded-2xl p-3.5 border border-slate-200/80 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: stage.color }}
                        />
                        <h3 className="font-semibold text-sm text-slate-800">{stage.name}</h3>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">
                        {stageProcs.length}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {stageProcs.map((proc) => {
                        const ratio = stage.maxHours ? proc.hoursInStage / stage.maxHours : 0;
                        const isOverdue = ratio > 1;
                        const pace = isOverdue
                          ? { label: "Lento / Atrasado", cls: "bg-red-50 text-red-700 border-red-200" }
                          : ratio >= 0.65
                          ? { label: "Ritmo lento", cls: "bg-amber-50 text-amber-800 border-amber-200" }
                          : { label: "A buen ritmo", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
                        return (
                          <div
                            key={proc.id}
                            className={`bg-white rounded-xl p-3.5 shadow-sm border space-y-3 ${
                              isOverdue ? "border-red-300 ring-1 ring-red-100" : "border-slate-200"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-mono font-semibold text-slate-500">
                                {proc.code}
                              </span>
                              <span
                                className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                                style={{ backgroundColor: proc.clientLevelColor }}
                              >
                                {proc.clientLevel}
                              </span>
                            </div>

                            <div>
                              <button
                                onClick={() => setDrawerProcessId(proc.id)}
                                className="text-left font-semibold text-sm text-slate-900 leading-snug hover:underline"
                              >
                                {proc.title}
                              </button>
                              <p className="text-xs text-slate-500 mt-0.5">{proc.clientName}</p>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className={`px-2 py-0.5 rounded-md border font-semibold ${pace.cls}`}>
                                {pace.label}
                              </span>
                              <span className="text-slate-500 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {proc.startDate} → {proc.dueDate}
                              </span>
                            </div>

                            {isOverdue && (
                              <div className="flex items-center gap-1.5 text-xs text-red-700 bg-red-50 px-2.5 py-1.5 rounded-lg">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                <span>SLA excedido ({proc.hoursInStage}h / {stage.maxHours}h)</span>
                              </div>
                            )}

                            {/* Activities checklist */}
                            {proc.activities.length > 0 && (
                              <div className="space-y-1.5 pt-1 border-t border-slate-100">
                                {proc.activities.map((act) => (
                                  <button
                                    key={act.id}
                                    onClick={() => toggleActivity(proc.id, act.id)}
                                    className="w-full flex items-start gap-2 text-left text-xs text-slate-600 hover:text-slate-900"
                                  >
                                    {act.done ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                    ) : (
                                      <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                    )}
                                    <span className={act.done ? "line-through text-slate-400" : ""}>
                                      {act.title}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> {proc.dueDate}
                              </span>
                              <div className="flex items-center gap-2.5">
                                <a
                                  href={`/t/${tenant.slug}/track/${proc.code}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
                                  title="Abrir portal de seguimiento para el cliente"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                                {!stage.isFinal && (
                                  <button
                                    onClick={() => advanceStage(proc)}
                                    className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:underline"
                                  >
                                    Avanzar <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {stageProcs.length === 0 && (
                        <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">
                          Sin procesos en esta etapa
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: CLIENTS (Consulta de Clientes Específicos 360°) */}
        {activeTab === "clients" && (
          <div className="p-4 sm:p-6 max-w-6xl w-full mx-auto grid lg:grid-cols-12 gap-5">
            {/* Left: Search & Client List */}
            <div className="lg:col-span-5 space-y-3">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Buscar cliente, contacto o correo..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setClientLevelFilter("ALL")}
                    className={`text-xs px-2.5 py-1 rounded-lg font-medium ${
                      clientLevelFilter === "ALL" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Todos
                  </button>
                  {tenant.clientLevels.map((lvl) => (
                    <button
                      key={lvl.name}
                      onClick={() => setClientLevelFilter(lvl.name)}
                      className={`text-xs px-2.5 py-1 rounded-lg font-medium ${
                        clientLevelFilter === lvl.name ? "text-white" : "bg-slate-100 text-slate-600"
                      }`}
                      style={clientLevelFilter === lvl.name ? { backgroundColor: lvl.color } : undefined}
                    >
                      {lvl.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {filteredClients.map((c) => {
                  const count = tenant.processes.filter((p) => p.clientName === c.name).length;
                  const selected = activeClient?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedClientId(c.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        selected
                          ? "bg-white border-slate-900 shadow-sm ring-1 ring-slate-900/10"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-sm text-slate-900">{c.name}</h4>
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: c.levelColor }}
                        >
                          {c.level}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{c.contactName}</p>
                      <p className="text-xs text-slate-400 mt-1.5">
                        {count} {count === 1 ? "proceso activo" : "procesos activos"} · SLA {c.slaHours}h
                      </p>
                    </button>
                  );
                })}
                {filteredClients.length === 0 && (
                  <div className="bg-white p-6 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                    No se encontraron clientes con ese criterio.
                  </div>
                )}
              </div>
            </div>

            {/* Right: 360° Client Detail */}
            <div className="lg:col-span-7">
              {activeClient ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold text-slate-900">{activeClient.name}</h3>
                        <span
                          className="text-xs font-semibold px-2.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: activeClient.levelColor }}
                        >
                          {activeClient.level}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">Contacto: {activeClient.contactName}</p>
                    </div>
                    <button
                      onClick={() => {
                        setKanbanClientFilter(activeClient.name);
                        setActiveTab("kanban");
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-950"
                      style={{ backgroundColor: tenant.primaryColor }}
                    >
                      Ver en Kanban <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <span>{activeClient.phone}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-slate-400" />
                      <span className="truncate">{activeClient.email}</span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                    <p className="text-xs font-bold text-amber-950">Notas Técnicas / Producción</p>
                    <p className="text-xs text-amber-900">{activeClient.notes}</p>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {tenant.processPlural} de este cliente
                    </h4>
                    {tenant.processes
                      .filter((p) => p.clientName === activeClient.name)
                      .map((p) => {
                        const stage = tenant.stages.find((s) => s.id === p.stageId);
                        return (
                          <div
                            key={p.id}
                            className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-mono font-bold text-slate-500">{p.code}</span>
                                <span
                                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                                  style={{ backgroundColor: stage?.color || "#64748B" }}
                                >
                                  {stage?.name}
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-slate-900 mt-1">{p.title}</p>
                              <p className="text-xs text-slate-500">Responsable: {p.assignee} · Entrega: {p.dueDate}</p>
                            </div>
                            <a
                              href={`/t/${tenant.slug}/track/${p.code}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                            >
                              Seguimiento <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* TAB: CAPACITY / GANTT */}
        {activeTab === "capacity" && (() => {
          const days = ["Hoy", "Mañana", "Día 3", "Día 4", "Día 5", "Día 6", "Día 7"];
          const maxPerMember = 3; // Capacidad recomendada simultánea por persona
          const totalCapacity = Math.max(tenant.team.length * maxPerMember, 1);
          const overallPct = Math.min(100, Math.round((tenant.processes.length / totalCapacity) * 100));
          const statusInfo =
            overallPct < 70
              ? {
                  label: "CAPACIDAD DISPONIBLE — Puedes aceptar nuevos clientes",
                  bg: "bg-emerald-50 border-emerald-200 text-emerald-900",
                  dot: "bg-emerald-500",
                }
              : overallPct < 90
              ? {
                  label: "CARGA MODERADA — Aceptar clientes VIP o con entrega flexible",
                  bg: "bg-amber-50 border-amber-200 text-amber-900",
                  dot: "bg-amber-500",
                }
              : {
                  label: "EQUIPO SATURADO — Reprogramar entregas antes de tomar nuevos clientes",
                  bg: "bg-red-50 border-red-200 text-red-900",
                  dot: "bg-red-500",
                };

          function getBarSpan(dueDate: string): { start: number; span: number } {
            const d = dueDate.toLowerCase();
            if (d.includes("hoy")) return { start: 0, span: 1 };
            if (d.includes("mañana")) return { start: 0, span: 2 };
            const match = d.match(/(\d+)/);
            const num = match ? Math.min(7, Math.max(2, parseInt(match[1], 10))) : 3;
            return { start: 0, span: num };
          }

          return (
            <div className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
              {/* Semáforo de decisión */}
              <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${statusInfo.bg}`}>
                <div className="flex items-center gap-3">
                  <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${statusInfo.dot}`} />
                  <div>
                    <p className="font-bold text-sm">{statusInfo.label}</p>
                    <p className="text-xs opacity-80">
                      Ocupación actual del equipo: <strong>{overallPct}%</strong> ({tenant.processes.length} procesos activos de {totalCapacity} espacios óptimos).
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowNewModal(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-950 shadow-sm"
                  style={{ backgroundColor: tenant.primaryColor }}
                >
                  + Asignar Nuevo Trabajo
                </button>
              </div>

              {/* Diagrama Gantt por Equipo */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      Diagrama Gantt — Disponibilidad de Equipos y Procesos (7 días)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Visualiza la carga por responsable y los espacios libres para nuevos clientes.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[760px]">
                    {/* Header days */}
                    <div className="grid grid-cols-12 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <div className="col-span-3 p-3 border-r border-slate-200">Equipo / Responsable</div>
                      <div className="col-span-9 grid grid-cols-7">
                        {days.map((d) => (
                          <div key={d} className="p-3 text-center border-r last:border-r-0 border-slate-200">
                            {d}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Rows per team member */}
                    {tenant.team.map((member) => {
                      const memberProcs = tenant.processes.filter((p) => p.assignee === member.name);
                      const loadPct = Math.min(100, Math.round((memberProcs.length / maxPerMember) * 100));
                      return (
                        <div key={member.name} className="grid grid-cols-12 border-b last:border-b-0 border-slate-100">
                          <div className="col-span-3 p-3.5 border-r border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-sm text-slate-900 truncate">{member.name}</p>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                  loadPct === 0
                                    ? "bg-emerald-100 text-emerald-800"
                                    : loadPct < 70
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {loadPct}%
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">{member.department}</p>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(loadPct, 4)}%`,
                                  backgroundColor: loadPct >= 70 ? "#F59E0B" : "#10B981",
                                }}
                              />
                            </div>
                          </div>

                          <div className="col-span-9 p-2.5 space-y-2 bg-white">
                            {memberProcs.length > 0 ? (
                              memberProcs.map((proc) => {
                                const stage = tenant.stages.find((s) => s.id === proc.stageId);
                                const { start, span } = getBarSpan(proc.dueDate);
                                return (
                                  <div key={proc.id} className="grid grid-cols-7 gap-1 items-center">
                                    <div
                                      style={{
                                        gridColumn: `${start + 1} / span ${span}`,
                                        backgroundColor: stage?.color || tenant.primaryColor,
                                      }}
                                      className="rounded-lg px-2.5 py-1.5 text-white text-xs shadow-sm flex items-center justify-between gap-2 overflow-hidden"
                                      title={`${proc.code} — ${proc.title} (${proc.clientName})`}
                                    >
                                      <span className="font-semibold truncate">
                                        {proc.code} · {proc.clientName}
                                      </span>
                                      <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded shrink-0">
                                        {stage?.name}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <div className="h-full min-h-[44px] flex items-center justify-center rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 text-xs font-medium text-emerald-700">
                                Disponible toda la semana — listo para nuevos clientes
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB: MESSAGES */}
        {activeTab === "messages" && (
          <div className="p-4 sm:p-6 max-w-3xl w-full mx-auto space-y-4">
            <form
              onSubmit={handleSendMessage}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={selectedProcessCode}
                  onChange={(e) => setSelectedProcessCode(e.target.value)}
                  className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
                >
                  <option value="">Chat General del Equipo</option>
                  {tenant.processes.map((p) => (
                    <option key={p.id} value={p.code}>
                      Orden {p.code} — {p.clientName}
                    </option>
                  ))}
                </select>
                <input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Escribe un mensaje para el equipo..."
                  className="flex-1 text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-slate-300"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-slate-950"
                  style={{ backgroundColor: tenant.primaryColor }}
                >
                  <Send className="w-4 h-4" /> Enviar
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {tenant.messages.map((m) => (
                <div key={m.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{m.sender}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {m.role}
                      </span>
                      {m.processCode && (
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          {m.processCode}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{m.time}</span>
                  </div>
                  <p className="text-sm text-slate-700">{m.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: ALERTS */}
        {activeTab === "alerts" && (
          <div className="p-4 sm:p-6 max-w-3xl w-full mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">Centro de Alertas y Notificaciones</h3>
              <button
                onClick={markAllRead}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
              >
                Marcar todas como leídas
              </button>
            </div>
            <div className="space-y-2.5">
              {tenant.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                    n.read ? "bg-white border-slate-200" : "bg-amber-50/70 border-amber-200"
                  }`}
                >
                  <div className="space-y-1">
                    <h4 className="font-semibold text-sm text-slate-900">{n.title}</h4>
                    <p className="text-xs text-slate-600">{n.body}</p>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{n.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: REPORTS */}
        {activeTab === "reports" && (
          <div className="p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <p className="text-xs text-slate-500">Procesos Abiertos</p>
                <p className="text-3xl font-bold mt-1">{tenant.processes.length}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <p className="text-xs text-slate-500">Alertas SLA</p>
                <p className="text-3xl font-bold mt-1 text-red-600">{slaBreaches.length}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 col-span-2 sm:col-span-1">
                <p className="text-xs text-slate-500">Usuarios Activos</p>
                <p className="text-3xl font-bold mt-1">{tenant.team.length}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">Reportes Diarios y Semanales</h3>
                  <p className="text-xs text-slate-500">
                    Exporta el estado actual de procesos abiertos por etapa y nivel de cliente.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => exportCsvReport("DIARIO")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-950"
                    style={{ backgroundColor: tenant.primaryColor }}
                  >
                    <Download className="w-4 h-4" /> Reporte Diario (CSV)
                  </button>
                  <button
                    onClick={() => exportCsvReport("SEMANAL")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white"
                  >
                    <Download className="w-4 h-4" /> Reporte Semanal (CSV)
                  </button>
                </div>
              </div>

              {reportNotice && (
                <div className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-xl">
                  {reportNotice}
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                {tenant.stages.map((st) => {
                  const count = tenant.processes.filter((p) => p.stageId === st.id).length;
                  const pct = tenant.processes.length ? Math.round((count / tenant.processes.length) * 100) : 0;
                  return (
                    <div key={st.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span>{st.name}</span>
                        <span>{count} ({pct}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: st.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB: SETTINGS (White-Label Config) */}
        {activeTab === "settings" && (
          <div className="p-4 sm:p-6 max-w-3xl w-full mx-auto space-y-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-slate-900">Configuración Marca Blanca — {tenant.name}</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre de la Empresa</label>
                  <input
                    value={tenant.name}
                    onChange={(e) => setTenant((p) => ({ ...p, name: e.target.value }))}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Color Principal</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={tenant.primaryColor}
                      onChange={(e) => setTenant((p) => ({ ...p, primaryColor: e.target.value }))}
                      className="h-9 w-14 rounded border border-slate-200 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-slate-500">{tenant.primaryColor}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4" /> Usuarios y Permisos Específicos — {tenant.name}
              </h3>

              {/* Add new user with granular permissions */}
              <form onSubmit={handleAddUser} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-bold text-slate-700">Crear nuevo usuario con permisos específicos</p>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  <input
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Nombre completo"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    value={newUserDept}
                    onChange={(e) => setNewUserDept(e.target.value)}
                    placeholder="Área (ej. Diseño)"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="GERENCIA">GERENCIA</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="OPERATOR">OPERADOR</option>
                    <option value="VIEWER">SOLO LECTURA</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_PERMS.map((perm) => {
                    const active = newUserPerms.includes(perm);
                    return (
                      <button
                        type="button"
                        key={perm}
                        onClick={() => toggleNewUserPerm(perm)}
                        className={`text-[11px] px-2.5 py-1 rounded-lg border font-medium ${
                          active
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {perm}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-950"
                  style={{ backgroundColor: tenant.primaryColor }}
                >
                  + Agregar Usuario
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {tenant.team.map((u) => (
                  <div key={u.name} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-semibold text-slate-800">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.department}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(teamPermissions[u.name] || ["Mover etapas"]).map((p) => (
                          <span key={p} className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Nav (PWA) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex justify-around py-2 px-1 z-30">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium ${
                active ? "text-slate-950 font-bold" : "text-slate-500"
              }`}
            >
              {item.icon}
              <span>{item.id === "kanban" ? "Procesos" : item.label}</span>
              {item.badge ? (
                <span className="absolute top-0 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Slide-over Process Detail Drawer */}
      {drawerProcess && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full p-6 overflow-y-auto shadow-2xl space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-mono font-bold text-slate-500">{drawerProcess.code}</span>
                  <h3 className="font-bold text-lg text-slate-900 mt-0.5">{drawerProcess.title}</h3>
                  <p className="text-xs text-slate-500">{drawerProcess.clientName} · {drawerProcess.clientLevel}</p>
                </div>
                <button
                  onClick={() => setDrawerProcessId(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-slate-400">Fecha de Inicio</p>
                  <p className="font-bold text-slate-900 mt-0.5">{drawerProcess.startDate}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-slate-400">Fecha de Finalización</p>
                  <p className="font-bold text-slate-900 mt-0.5">{drawerProcess.dueDate}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-600">Actividades</p>
                {drawerProcess.activities.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => toggleActivity(drawerProcess.id, a.id)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 flex items-center gap-2 text-left text-xs"
                  >
                    {a.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={a.done ? "line-through text-slate-400" : "text-slate-800"}>{a.title}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-2">
              <a
                href={`/t/${tenant.slug}/track/${drawerProcess.code}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-center hover:bg-slate-50"
              >
                Portal Cliente ↗
              </a>
              <button
                onClick={() => {
                  advanceStage(drawerProcess);
                  setDrawerProcessId(null);
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-950"
                style={{ backgroundColor: tenant.primaryColor }}
              >
                Avanzar Etapa →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Process Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateProcess}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">Nueva {tenant.processSingular}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Título del trabajo</label>
                <input
                  required
                  value={newProcTitle}
                  onChange={(e) => setNewProcTitle(e.target.value)}
                  placeholder="Ej. 5,000 Etiquetas Adhesivas Vinil Mate"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Cliente</label>
                <input
                  value={newProcClient}
                  onChange={(e) => setNewProcClient(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-950"
                style={{ backgroundColor: tenant.primaryColor }}
              >
                Crear
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
