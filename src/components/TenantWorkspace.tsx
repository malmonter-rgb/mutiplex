"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  GitBranch,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Menu,
} from "lucide-react";
import type { TenantConfig, TenantProcess } from "@/lib/demo-tenants";

type TabId = "kanban" | "workflows" | "clients" | "capacity" | "messages" | "alerts" | "reports" | "settings";

export default function TenantWorkspace({ initialTenant }: { initialTenant: TenantConfig }) {
  const [tenant, setTenant] = useState<TenantConfig>(initialTenant);
  const isLogistics =
    tenant.slug === "multiplex" ||
    tenant.slug.includes("logistics") ||
    tenant.slug.includes("aduanas");
  const [activeTab, setActiveTab] = useState<TabId>("kanban");
  const [newMessage, setNewMessage] = useState("");
  const [selectedProcessCode, setSelectedProcessCode] = useState<string>("");
  const [newProcQty, setNewProcQty] = useState("1,000");
  const [newProcTitle, setNewProcTitle] = useState("");
  const [newProcOriginPort, setNewProcOriginPort] = useState("");
  const [newProcDestPort, setNewProcDestPort] = useState("");
  const [newProcIncoterm, setNewProcIncoterm] = useState("FOB");
  const [newProcClient, setNewProcClient] = useState(initialTenant.clients[0]?.name || "Nuevo Cliente");
  const [newProcAssignee, setNewProcAssignee] = useState(initialTenant.team[0]?.name || "");
  const [newProcMachine, setNewProcMachine] = useState("Impresora Digital Etiquetas #1");
  const [showNewModal, setShowNewModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<{
    id: string;
    quantity: string;
    title?: string;
    originPort?: string;
    destinationPort?: string;
    incoterm?: string;
    clientName: string;
    templateId: string;
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
    assignee: string;
    machineName: string;
    startDate: string;
    dueDate: string;
  } | null>(null);
  const [notifPermission, setNotifPermission] = useState<string>("default");
  const [liveToast, setLiveToast] = useState<{ title: string; body: string } | null>(null);
  const [lastNotifId, setLastNotifId] = useState<string>(initialTenant.notifications[0]?.id || "");
  const [newActivityStage, setNewActivityStage] = useState<string>("Orden completa");
  const [machines, setMachines] = useState<
    { id: string; name: string; type: string; status: "DISPONIBLE" | "EN_USO" | "MANTENIMIENTO"; currentOrder?: string }[]
  >([
    { id: "eq-1", name: "Impresora Digital Etiquetas #1", type: "Impresión", status: "EN_USO", currentOrder: "PB-2025-001" },
    { id: "eq-2", name: "Plotter Gran Formato Roland", type: "Rotulación", status: "DISPONIBLE" },
    { id: "eq-3", name: "Troqueladora / Corte Automático", type: "Acabado", status: "EN_USO", currentOrder: "PB-2025-004" },
    { id: "eq-4", name: "Laminadora UV", type: "Acabado", status: "DISPONIBLE" },
  ]);
  const [newMachineName, setNewMachineName] = useState("");
  const [newMachineType, setNewMachineType] = useState("Impresión");
  const [ganttOffsetDays, setGanttOffsetDays] = useState(0);
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [clientLevelFilter, setClientLevelFilter] = useState("ALL");
  const [selectedClientId, setSelectedClientId] = useState<string>(initialTenant.clients[0]?.id || "");
  const [kanbanClientFilter, setKanbanClientFilter] = useState<string | null>(null);
  const [kanbanSearch, setKanbanSearch] = useState("");
  const [kanbanPaceFilter, setKanbanPaceFilter] = useState<"ALL" | "GOOD" | "SLOW">("ALL");
  const [sortBy, setSortBy] = useState<"priority" | "dueDate" | "pace" | "client">("priority");
  const [newProcTemplateId, setNewProcTemplateId] = useState<string>(initialTenant.templates[0]?.id || "");
  const [newProcPriority, setNewProcPriority] = useState<"LOW" | "MEDIUM" | "HIGH" | "URGENT">("HIGH");
  const [newProcStartDate, setNewProcStartDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [newProcDueDate, setNewProcDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [appBgColor, setAppBgColor] = useState<string>("#f8fafc");
  const [cardBgColor, setCardBgColor] = useState<string>("#ffffff");
  const [headerBgColor, setHeaderBgColor] = useState<string>("#ffffff");
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stateLoaded, setStateLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [teamPermissions, setTeamPermissions] = useState<Record<string, string[]>>({
    "Carlos Mendoza": ["Control Total", "Crear procesos", "Mover etapas", "Ver reportes", "Ver Gantt"],
    "Sofía Ramírez": ["Gerencia", "Crear procesos", "Mover etapas", "Ver reportes", "Ver Gantt"],
    "Diego Torres": ["Mover etapas", "Chat interno"],
    "Valeria Cruz": ["Mover etapas", "Chat interno"],
  });

  // Load live state from Neon PostgreSQL so PC & Mobile stay 100% synced
  useEffect(() => {
    let active = true;
    fetch(`/api/t/${initialTenant.slug}/state`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        const ws = data?.workspaceState;
        if (ws?.tenant) {
          setTenant(ws.tenant);
          if (ws.logoDataUrl) setLogoDataUrl(ws.logoDataUrl);
          if (ws.appBgColor) setAppBgColor(ws.appBgColor);
          if (ws.headerBgColor) setHeaderBgColor(ws.headerBgColor);
          if (ws.teamPermissions) setTeamPermissions(ws.teamPermissions);
          if (Array.isArray(ws.machines)) setMachines(ws.machines);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStateLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [initialTenant.slug]);

  // Auto-save state to Neon PostgreSQL whenever anything changes
  useEffect(() => {
    if (!stateLoaded) return;
    setSyncStatus("saving");
    const timer = setTimeout(() => {
      fetch(`/api/t/${tenant.slug}/state`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          workspaceState: {
            tenant,
            logoDataUrl,
            appBgColor,
            headerBgColor,
            teamPermissions,
            machines,
          },
        }),
      })
        .then((r) => setSyncStatus(r.ok ? "saved" : "error"))
        .catch(() => setSyncStatus("error"));
    }, 350);
    return () => clearTimeout(timer);
  }, [stateLoaded, tenant, logoDataUrl, appBgColor, headerBgColor, teamPermissions, machines]);

  function toggleOrderExpanded(id: string) {
    setExpandedOrders((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }
  }, []);

  async function requestDeviceNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      sendDeviceNotification(
        `${tenant.name} — Notificaciones activas`,
        "Recibirás alertas en este dispositivo cuando cambien etapas o se creen órdenes."
      );
    }
  }

  function playNotificationSound() {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174.66, now + 0.12);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    } catch {
      // ignore autoplay restrictions before user interaction
    }
  }

  // Poll Neon every 10s so Operators on mobile/PC receive new assignments WITH SOUND
  useEffect(() => {
    if (!stateLoaded) return;
    const interval = setInterval(() => {
      fetch(`/api/t/${initialTenant.slug}/state`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const ws = data?.workspaceState;
          if (!ws?.tenant) return;
          const latestNotif = ws.tenant.notifications?.[0];
          if (latestNotif && latestNotif.id !== lastNotifId) {
            setLastNotifId(latestNotif.id);
            playNotificationSound();
            setLiveToast({ title: latestNotif.title, body: latestNotif.body });
            sendDeviceNotification(latestNotif.title, latestNotif.body);
            setTenant(ws.tenant);
            setTimeout(() => setLiveToast(null), 6000);
          }
        })
        .catch(() => {});
    }, 10000);
    return () => clearInterval(interval);
  }, [stateLoaded, initialTenant.slug, lastNotifId]);

  function sendDeviceNotification(title: string, body: string) {
    playNotificationSound();
    // Native Android APK bridge notification (with system sound & vibration)
    if (typeof window !== "undefined") {
      const bridge = (window as unknown as { AndroidNotify?: { show: (t: string, b: string) => void } }).AndroidNotify;
      if (bridge) {
        try {
          bridge.show(title, body);
        } catch {
          // ignore
        }
      }
    }
    if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") {
      return;
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, { body, icon: logoDataUrl || "/icon.svg" }))
        .catch(() => new Notification(title, { body }));
    } else {
      new Notification(title, { body });
    }
  }

  useEffect(() => {
    document.title = `${tenant.name} — Control de Procesos`;
    if (logoDataUrl) {
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = logoDataUrl;
    }
  }, [tenant.name, logoDataUrl]);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }
  const [newStageName, setNewStageName] = useState("");
  const [newStageHours, setNewStageHours] = useState("12");
  const [newTplName, setNewTplName] = useState("");
  const [newTplDesc, setNewTplDesc] = useState("");
  const [newTplStageIds, setNewTplStageIds] = useState<string[]>(initialTenant.stages.slice(0, 4).map((s) => s.id));
  const [drawerProcessId, setDrawerProcessId] = useState<string | null>(null);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("OpsFlow2025!");
  const [newUserDept, setNewUserDept] = useState("Producción");
  const [newUserRole, setNewUserRole] = useState("MANAGER");
  const [newUserPerms, setNewUserPerms] = useState<string[]>(["Crear procesos", "Mover etapas", "Ver reportes", "Ver Gantt"]);
  const [userFeedback, setUserFeedback] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<{
    originalName: string;
    originalEmail: string;
    name: string;
    email: string;
    department: string;
    role: string;
    password: string;
  } | null>(null);
  const [newActivityTitle, setNewActivityTitle] = useState("");
  const [newActivityAssignee, setNewActivityAssignee] = useState(initialTenant.team[0]?.name || "");
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<{
    id: string;
    originalName: string;
    name: string;
    contactName: string;
    email: string;
    phone: string;
    level: string;
    notes: string;
  } | null>(null);
  const [newClientName, setNewClientName] = useState("");
  const [newClientContact, setNewClientContact] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientLevel, setNewClientLevel] = useState(initialTenant.clientLevels[0]?.name || "");
  const [newClientNotes, setNewClientNotes] = useState("");

  const ALL_PERMS = ["Crear procesos", "Mover etapas", "Gestionar clientes", "Ver reportes", "Ver Gantt", "Configurar empresa"];

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;
    setUserFeedback(null);
    const uname = newUserName.trim();
    const uemail = newUserEmail.trim().toLowerCase();

    try {
      const res = await fetch(`/api/t/${tenant.slug}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: uname,
          email: uemail,
          password: newUserPassword,
          role: newUserRole,
          department: newUserDept,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setUserFeedback(`Aviso: ${d.error || "No se pudo guardar en BD"}`);
      } else {
        setUserFeedback(`Usuario ${uname} creado y guardado en base de datos.`);
      }
    } catch {
      setUserFeedback("Usuario agregado localmente.");
    }

    setTenant((prev) => ({
      ...prev,
      team: [...prev.team, { name: uname, role: newUserRole, department: newUserDept }],
    }));
    setTeamPermissions((prev) => ({ ...prev, [uname]: newUserPerms }));
    setNewUserName("");
    setNewUserEmail("");
  }

  async function handleSaveEditUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setUserFeedback(null);
    try {
      const res = await fetch(`/api/t/${tenant.slug}/users`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalEmail: editingUser.originalEmail,
          email: editingUser.email,
          name: editingUser.name,
          role: editingUser.role,
          department: editingUser.department,
          ...(editingUser.password.trim().length >= 6 ? { password: editingUser.password.trim() } : {}),
        }),
      });
      if (res.ok) {
        setUserFeedback(`✓ Usuario ${editingUser.name} (${editingUser.email}) actualizado en base de datos.`);
      } else {
        const d = await res.json().catch(() => ({}));
        setUserFeedback(`Error al actualizar: ${d.error || "Verifica los datos"}`);
      }
    } catch {
      // fallback local update
    }

    setTenant((prev) => ({
      ...prev,
      team: prev.team.map((u) =>
        u.name === editingUser.originalName
          ? { name: editingUser.name, role: editingUser.role, department: editingUser.department }
          : u
      ),
    }));
    setEditingUser(null);
  }

  async function handleCreateClient(e: React.FormEvent) {
    e.preventDefault();
    if (!newClientName.trim()) return;
    const lvl = tenant.clientLevels.find((l) => l.name === newClientLevel) || tenant.clientLevels[0];

    try {
      await fetch(`/api/t/${tenant.slug}/clients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newClientName.trim(),
          contactName: newClientContact.trim(),
          email: newClientEmail.trim(),
          phone: newClientPhone.trim(),
          levelName: lvl?.name,
          notes: newClientNotes.trim(),
        }),
      });
    } catch {
      // local fallback
    }

    const createdId = `c-${Date.now()}`;
    setTenant((prev) => ({
      ...prev,
      clients: [
        {
          id: createdId,
          name: newClientName.trim(),
          contactName: newClientContact.trim() || "Contacto principal",
          email: newClientEmail.trim() || "sin-correo@cliente.com",
          phone: newClientPhone.trim() || "Sin teléfono",
          level: lvl?.name || "Estándar",
          levelColor: lvl?.color || "#64748B",
          slaHours: lvl?.slaHours || 48,
          notes: newClientNotes.trim() || "Sin notas técnicas.",
        },
        ...prev.clients,
      ],
    }));
    setSelectedClientId(createdId);
    setNewClientName("");
    setNewClientContact("");
    setNewClientEmail("");
    setNewClientPhone("");
    setNewClientNotes("");
    setShowNewClientModal(false);
  }

  function handleSaveEditClient(e: React.FormEvent) {
    e.preventDefault();
    if (!editingClient || !editingClient.name.trim()) return;
    const lvl = tenant.clientLevels.find((l) => l.name === editingClient.level) || tenant.clientLevels[0];
    const newName = editingClient.name.trim();

    setTenant((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === editingClient.id
          ? {
              ...c,
              name: newName,
              contactName: editingClient.contactName.trim() || "Contacto principal",
              email: editingClient.email.trim(),
              phone: editingClient.phone.trim(),
              level: lvl?.name || c.level,
              levelColor: lvl?.color || c.levelColor,
              slaHours: lvl?.slaHours || c.slaHours,
              notes: editingClient.notes.trim(),
            }
          : c
      ),
      processes: prev.processes.map((p) =>
        p.clientName === editingClient.originalName
          ? {
              ...p,
              clientName: newName,
              clientLevel: lvl?.name || p.clientLevel,
              clientLevelColor: lvl?.color || p.clientLevelColor,
            }
          : p
      ),
    }));
    setEditingClient(null);
  }

  function handleDeleteClient(clientId: string, clientName: string) {
    if (!window.confirm(`¿Seguro que deseas borrar al cliente "${clientName}"?`)) return;
    setTenant((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== clientId),
    }));
    if (selectedClientId === clientId) {
      setSelectedClientId("");
    }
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

  function getTemplateStages(templateId: string) {
    const tpl = tenant.templates.find((t) => t.id === templateId) || tenant.templates[0];
    if (!tpl) return tenant.stages;
    return tpl.stageIds
      .map((id) => tenant.stages.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }

  function advanceStage(proc: TenantProcess, targetStageId?: string) {
    const tplStages = getTemplateStages(proc.templateId);
    const idx = tplStages.findIndex((s) => s.id === proc.stageId);
    const nextStage = targetStageId
      ? tplStages.find((s) => s.id === targetStageId)
      : idx >= 0 && idx < tplStages.length - 1
      ? tplStages[idx + 1]
      : null;
    if (!nextStage) return;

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

  function handleAddStage(e: React.FormEvent) {
    e.preventDefault();
    if (!newStageName.trim()) return;
    const id = `st-${Date.now()}`;
    setTenant((prev) => ({
      ...prev,
      stages: [
        ...prev.stages,
        {
          id,
          name: newStageName.trim(),
          color: "#10B981",
          order: prev.stages.length + 1,
          maxHours: Math.max(1, parseInt(newStageHours, 10) || 12),
        },
      ],
    }));
    setNewStageName("");
  }

  function handleAddTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTplName.trim() || newTplStageIds.length === 0) return;
    const id = `tpl-${Date.now()}`;
    setTenant((prev) => ({
      ...prev,
      templates: [
        ...prev.templates,
        {
          id,
          name: newTplName.trim(),
          description: newTplDesc.trim() || "Proceso personalizado",
          stageIds: newTplStageIds,
        },
      ],
    }));
    setNewTplName("");
    setNewTplDesc("");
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
    const tplId = newProcTemplateId || tenant.templates[0]?.id || "";
    const tpl = tenant.templates.find((t) => t.id === tplId) || tenant.templates[0];
    const tplStages = getTemplateStages(tplId);
    const firstStage = tplStages[0] || tenant.stages[0];
    const selectedClient = tenant.clients.find((c) => c.name === newProcClient) || tenant.clients[0];
    const level = tenant.clientLevels.find((l) => l.name === selectedClient?.level) || tenant.clientLevels[0];
    const codePrefix = tenant.slug.slice(0, 2).toUpperCase();
    const newCode = `${codePrefix}-2025-00${tenant.processes.length + 1}`;
    const formatDate = (iso: string) => {
      if (!iso) return "Sin fecha";
      const [y, m, d] = iso.split("-");
      const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
      return `${d} ${months[Math.max(0, parseInt(m, 10) - 1)]} ${y}`;
    };

    const productName = tpl?.name || "Proceso";
    const formattedTitle = isLogistics
      ? newProcTitle.trim() || productName
      : newProcQty.trim()
      ? `${newProcQty.trim()} — ${productName}`
      : productName;
    const assigneeName = newProcAssignee || tenant.team[0]?.name || "Sin asignar";

    const created: TenantProcess = {
      id: `p-${Date.now()}`,
      code: newCode,
      title: formattedTitle,
      clientName: selectedClient?.name || newProcClient.trim() || "Cliente General",
      clientLevel: level?.name || "Estándar",
      clientLevelColor: level?.color || "#64748B",
      templateId: tplId,
      stageId: firstStage.id,
      priority: newProcPriority,
      assignee: assigneeName,
      machineName: isLogistics ? undefined : newProcMachine || undefined,
      originPort: isLogistics ? newProcOriginPort.trim() || undefined : undefined,
      destinationPort: isLogistics ? newProcDestPort.trim() || undefined : undefined,
      incoterm: isLogistics ? newProcIncoterm || undefined : undefined,
      documents: [],
      startDate: formatDate(newProcStartDate),
      dueDate: formatDate(newProcDueDate),
      hoursInStage: 0,
      activities: [
        { id: `a-${Date.now()}`, title: "Orden completa asignada", assignee: assigneeName, done: false },
      ],
    };

    const notifId = `n-${Date.now()}`;
    setLastNotifId(notifId);
    sendDeviceNotification(`Nueva orden asignada a ${assigneeName}: ${newCode}`, formattedTitle);
    setTenant((prev) => ({
      ...prev,
      processes: [created, ...prev.processes],
      notifications: [
        {
          id: notifId,
          title: `Orden asignada a ${assigneeName}: ${newCode}`,
          body: created.title,
          type: "PROCESS_ASSIGNED",
          read: false,
          time: "Ahora",
        },
        ...prev.notifications,
      ],
    }));
    setNewProcQty("1,000");
    setNewProcTitle("");
    setNewProcOriginPort("");
    setNewProcDestPort("");
    setShowNewModal(false);
  }

  function handleUploadDocument(processId: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      alert("El archivo supera el límite de 2.5 MB para sincronización en la nube. Por favor comprímelo o sube un archivo más ligero.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const today = new Date().toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
      setTenant((prev) => ({
        ...prev,
        processes: prev.processes.map((p) =>
          p.id === processId
            ? {
                ...p,
                documents: [
                  ...(p.documents || []),
                  {
                    id: `doc-${Date.now()}`,
                    name: file.name,
                    visibleToClient: true,
                    uploadedAt: today,
                    dataUrl: typeof reader.result === "string" ? reader.result : undefined,
                  },
                ],
              }
            : p
        ),
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function toggleDocumentVisibility(processId: string, docId: string) {
    setTenant((prev) => ({
      ...prev,
      processes: prev.processes.map((p) =>
        p.id === processId
          ? {
              ...p,
              documents: (p.documents || []).map((d) =>
                d.id === docId ? { ...d, visibleToClient: !d.visibleToClient } : d
              ),
            }
          : p
      ),
    }));
  }

  function deleteDocument(processId: string, docId: string) {
    setTenant((prev) => ({
      ...prev,
      processes: prev.processes.map((p) =>
        p.id === processId
          ? {
              ...p,
              documents: (p.documents || []).filter((d) => d.id !== docId),
            }
          : p
      ),
    }));
  }

  function handleSaveEditOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    const selectedClient = tenant.clients.find((c) => c.name === editingOrder.clientName);
    const lvl = tenant.clientLevels.find((l) => l.name === selectedClient?.level);
    const tpl = tenant.templates.find((t) => t.id === editingOrder.templateId) || tenant.templates[0];
    const productName = tpl?.name || "Proceso";
    const fullTitle = isLogistics
      ? editingOrder.title?.trim() || productName
      : editingOrder.quantity.trim()
      ? `${editingOrder.quantity.trim()} — ${productName}`
      : productName;

    setTenant((prev) => ({
      ...prev,
      processes: prev.processes.map((p) => {
        if (p.id !== editingOrder.id) return p;
        const newStages = getTemplateStages(editingOrder.templateId);
        const keepStage = newStages.some((s) => s.id === p.stageId) ? p.stageId : newStages[0]?.id || p.stageId;
        return {
          ...p,
          title: fullTitle,
          clientName: editingOrder.clientName,
          clientLevel: lvl?.name || p.clientLevel,
          clientLevelColor: lvl?.color || p.clientLevelColor,
          templateId: editingOrder.templateId,
          stageId: keepStage,
          priority: editingOrder.priority,
          assignee: editingOrder.assignee,
          machineName: isLogistics ? undefined : editingOrder.machineName || undefined,
          originPort: isLogistics ? editingOrder.originPort?.trim() || undefined : p.originPort,
          destinationPort: isLogistics ? editingOrder.destinationPort?.trim() || undefined : p.destinationPort,
          incoterm: isLogistics ? editingOrder.incoterm || undefined : p.incoterm,
          startDate: editingOrder.startDate,
          dueDate: editingOrder.dueDate,
        };
      }),
    }));
    setEditingOrder(null);
  }

  function handleDeleteOrder(id: string, code: string) {
    if (!window.confirm(`¿Seguro que deseas borrar la orden ${code}?`)) return;
    setTenant((prev) => ({
      ...prev,
      processes: prev.processes.filter((p) => p.id !== id),
    }));
  }

  function handleDeleteStage(stageId: string, name: string) {
    if (!window.confirm(`¿Borrar la etapa "${name}"?`)) return;
    setTenant((prev) => ({
      ...prev,
      stages: prev.stages.filter((s) => s.id !== stageId),
      templates: prev.templates.map((t) => ({
        ...t,
        stageIds: t.stageIds.filter((id) => id !== stageId),
      })),
    }));
  }

  function handleDeleteTemplate(tplId: string, name: string) {
    if (!window.confirm(`¿Borrar el proceso "${name}"?`)) return;
    setTenant((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== tplId),
    }));
  }

  function handleAssignActivity(e: React.FormEvent, proc: TenantProcess) {
    e.preventDefault();
    if (!newActivityTitle.trim()) return;
    const assignee = newActivityAssignee || tenant.team[0]?.name || "Equipo";
    const scopePrefix = newActivityStage === "Orden completa" ? "[Orden completa]" : `[Etapa: ${newActivityStage}]`;
    const taskTitle = `${scopePrefix} ${newActivityTitle.trim()}`;
    const notifId = `n-${Date.now()}`;
    setLastNotifId(notifId);
    sendDeviceNotification(
      `Responsabilidad asignada a ${assignee}`,
      `${proc.code}: ${taskTitle}`
    );
    setTenant((prev) => ({
      ...prev,
      processes: prev.processes.map((p) =>
        p.id === proc.id
          ? {
              ...p,
              assignee: newActivityStage === "Orden completa" ? assignee : p.assignee,
              activities: [
                ...p.activities,
                { id: `act-${Date.now()}`, title: taskTitle, assignee, done: false },
              ],
            }
          : p
      ),
      notifications: [
        {
          id: notifId,
          title: `Responsabilidad asignada a ${assignee}`,
          body: `${proc.code} — ${taskTitle}`,
          type: "PROCESS_ASSIGNED",
          read: false,
          time: "Ahora",
        },
        ...prev.notifications,
      ],
    }));
    setNewActivityTitle("");
  }

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim()) return;
    const msgText = newMessage.trim();
    sendDeviceNotification(
      selectedProcessCode ? `Mensaje en ${selectedProcessCode}` : `Mensaje al equipo (${tenant.name})`,
      msgText
    );
    setTenant((prev) => ({
      ...prev,
      messages: [
        {
          id: `m-${Date.now()}`,
          sender: prev.team[0]?.name || "Usuario",
          role: prev.team[0]?.department || "Equipo",
          processCode: selectedProcessCode || undefined,
          content: msgText,
          time: "Ahora",
        },
        ...prev.messages,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: selectedProcessCode ? `Nuevo mensaje en ${selectedProcessCode}` : "Nuevo mensaje al equipo",
          body: msgText.slice(0, 100),
          type: "NEW_MESSAGE",
          read: false,
          time: "Ahora",
        },
        ...prev.notifications,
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
    { id: "workflows", label: "Procesos y Etapas", icon: <GitBranch className="w-5 h-5" /> },
    { id: "clients", label: "Clientes", icon: <UserCheck className="w-5 h-5" /> },
    ...(!isLogistics
      ? [{ id: "capacity" as TabId, label: "Capacidad / Gantt", icon: <CalendarRange className="w-5 h-5" /> }]
      : []),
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
    <div className="min-h-screen flex flex-col md:flex-row" style={{ backgroundColor: appBgColor }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex md:w-64 flex-col justify-between text-white p-5 shrink-0"
        style={{ backgroundColor: tenant.accentColor }}
      >
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-950 font-bold shrink-0 overflow-hidden"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              {logoDataUrl ? (
                <img src={logoDataUrl} alt={tenant.name} className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-5 h-5" />
              )}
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

        <div className="pt-4 border-t border-white/10 space-y-2.5">
          <p className="text-xs text-slate-400">
            Entorno privado de <span className="text-white font-semibold">{tenant.name}</span>
          </p>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = `/t/${tenant.slug}/login`;
            }}
            className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Top Bar */}
        <header
          className="border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 sticky top-0 z-20"
          style={{ backgroundColor: headerBgColor }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
              aria-label="Abrir menú"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div
              className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-slate-950 font-bold shrink-0 overflow-hidden"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              {logoDataUrl ? (
                <img src={logoDataUrl} alt={tenant.name} className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-4 h-4" />
              )}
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
            {syncStatus === "saving" && (
              <span className="text-[11px] font-medium text-slate-500">Guardando...</span>
            )}
            {syncStatus === "saved" && (
              <span className="text-[11px] font-semibold text-emerald-600">✓ Guardado</span>
            )}
            {syncStatus === "error" && (
              <span className="text-[11px] font-semibold text-red-600">Error al guardar</span>
            )}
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
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="inline-flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5 rounded-lg">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "priority" | "dueDate" | "pace" | "client")}
                    className="bg-transparent font-semibold text-slate-700 focus:outline-none"
                  >
                    <option value="priority">Ordenar: Prioridad</option>
                    <option value="dueDate">Ordenar: Fecha entrega</option>
                    <option value="pace">Ordenar: Ritmo / Atraso</option>
                    <option value="client">Ordenar: Cliente</option>
                  </select>
                </div>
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

            {/* Vertical List of Orders with Connected Dot Stepper */}
            {(() => {
              const priorityRank = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
              const q = kanbanSearch.trim().toLowerCase();
              const visibleProcs = tenant.processes
                .filter((p) => {
                  if (kanbanClientFilter && p.clientName !== kanbanClientFilter) return false;
                  if (
                    q &&
                    !p.code.toLowerCase().includes(q) &&
                    !p.title.toLowerCase().includes(q) &&
                    !p.clientName.toLowerCase().includes(q)
                  ) {
                    return false;
                  }
                  const st = tenant.stages.find((s) => s.id === p.stageId);
                  const ratio = st?.maxHours ? p.hoursInStage / st.maxHours : 0;
                  if (kanbanPaceFilter === "GOOD" && ratio >= 0.65) return false;
                  if (kanbanPaceFilter === "SLOW" && ratio < 0.65) return false;
                  return true;
                })
                .sort((a, b) => {
                  if (sortBy === "priority") return priorityRank[b.priority] - priorityRank[a.priority];
                  if (sortBy === "client") return a.clientName.localeCompare(b.clientName);
                  if (sortBy === "pace") {
                    const stA = tenant.stages.find((s) => s.id === a.stageId);
                    const stB = tenant.stages.find((s) => s.id === b.stageId);
                    const rA = stA?.maxHours ? a.hoursInStage / stA.maxHours : 0;
                    const rB = stB?.maxHours ? b.hoursInStage / stB.maxHours : 0;
                    return rB - rA;
                  }
                  return a.dueDate.localeCompare(b.dueDate);
                });

              return (
                <div className="space-y-3 max-w-6xl mx-auto">
                  {visibleProcs.map((proc) => {
                    const tpl = tenant.templates.find((t) => t.id === proc.templateId);
                    const tplStages = getTemplateStages(proc.templateId);
                    const currentIdx = Math.max(0, tplStages.findIndex((s) => s.id === proc.stageId));
                    const currentStage = tplStages[currentIdx] || tenant.stages[0];
                    const ratio = currentStage?.maxHours ? proc.hoursInStage / currentStage.maxHours : 0;
                    const isOverdue = ratio > 1;
                    const pace = isOverdue
                      ? { label: "Lento / Atrasado", cls: "bg-red-50 text-red-700 border-red-200" }
                      : ratio >= 0.65
                      ? { label: "Ritmo lento", cls: "bg-amber-50 text-amber-800 border-amber-200" }
                      : { label: "A buen ritmo", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
                    const isLast = currentIdx >= tplStages.length - 1;
                    const isExpanded = Boolean(expandedOrders[proc.id]);
                    const pct = tplStages.length ? Math.round(((currentIdx + 1) / tplStages.length) * 100) : 0;

                    return (
                      <div
                        key={proc.id}
                        className={`bg-white rounded-2xl p-4 shadow-sm border space-y-3 ${
                          isOverdue ? "border-red-300 ring-1 ring-red-100" : "border-slate-200"
                        }`}
                      >
                        {/* Compact Header (Always visible; tap to expand/collapse) */}
                        <div
                          onClick={() => toggleOrderExpanded(proc.id)}
                          className="cursor-pointer space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-mono font-bold text-slate-500">{proc.code}</span>
                                <span
                                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
                                  style={{ backgroundColor: proc.clientLevelColor }}
                                >
                                  {proc.clientLevel}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                    proc.priority === "URGENT"
                                      ? "bg-red-600 text-white"
                                      : proc.priority === "HIGH"
                                      ? "bg-amber-100 text-amber-900"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {proc.priority}
                                </span>
                                <span className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold ${pace.cls}`}>
                                  {pace.label}
                                </span>
                              </div>
                              <h4 className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                                {proc.title}
                              </h4>
                              <p className="text-xs text-slate-500">
                                {proc.clientName} · {tpl?.name || "Proceso"}
                                {proc.assignee ? (
                                  <>
                                    {" · "}
                                    <span className="font-semibold text-slate-700">Responsable: {proc.assignee}</span>
                                  </>
                                ) : null}
                              </p>
                            </div>
                            <span className="p-1.5 rounded-lg bg-slate-100 text-slate-600 shrink-0">
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </span>
                          </div>

                          {/* Summarized mini dots + % when collapsed */}
                          {!isExpanded && (
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center">
                                {tplStages.map((st, idx) => (
                                  <React.Fragment key={st.id}>
                                    <span
                                      className={`w-2.5 h-2.5 rounded-full ${
                                        idx <= currentIdx ? "bg-emerald-500" : "bg-slate-300"
                                      }`}
                                    />
                                    {idx < tplStages.length - 1 && (
                                      <span
                                        className={`w-3.5 h-0.5 ${
                                          idx < currentIdx ? "bg-emerald-500" : "bg-slate-200"
                                        }`}
                                      />
                                    )}
                                  </React.Fragment>
                                ))}
                              </div>
                              <span className="text-xs font-bold text-emerald-700">
                                {currentStage?.name} · {pct}%
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Expanded Content: Dates, Actions & Multi-row Full Stage Grid */}
                        {isExpanded && (
                          <div className="pt-3 border-t border-slate-100 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs text-slate-500 flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                                  <Clock className="w-3.5 h-3.5" /> {proc.startDate} → <strong>{proc.dueDate}</strong>
                                </span>
                                {(proc.originPort || proc.destinationPort) && (
                                  <span className="text-xs text-sky-700 font-medium bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                                    🚢 {proc.originPort || "Origen"} → {proc.destinationPort || "Destino"}
                                  </span>
                                )}
                                {proc.incoterm && (
                                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200">
                                    {proc.incoterm}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  onClick={() => {
                                    const parts = proc.title.split(" — ");
                                    setEditingOrder({
                                      id: proc.id,
                                      quantity: parts.length > 1 ? parts[0] : "",
                                      title: proc.title,
                                      originPort: proc.originPort || "",
                                      destinationPort: proc.destinationPort || "",
                                      incoterm: proc.incoterm || "FOB",
                                      clientName: proc.clientName,
                                      templateId: proc.templateId,
                                      priority: proc.priority,
                                      assignee: proc.assignee,
                                      machineName: proc.machineName || machines[0]?.name || "",
                                      startDate: proc.startDate,
                                      dueDate: proc.dueDate,
                                    });
                                  }}
                                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                                >
                                  Editar
                                </button>
                                <button
                                  onClick={() => handleDeleteOrder(proc.id, proc.code)}
                                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 bg-red-50 hover:bg-red-100"
                                >
                                  Borrar
                                </button>
                                <button
                                  onClick={() => setDrawerProcessId(proc.id)}
                                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                                >
                                  Actividades y Docs {proc.documents?.length ? `(${proc.documents.length})` : ""}
                                </button>
                                <a
                                  href={`/t/${tenant.slug}/track/${proc.code}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                                >
                                  Seguimiento <ExternalLink className="w-3 h-3" />
                                </a>
                                {!isLast && (
                                  <button
                                    onClick={() => advanceStage(proc)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-950 shadow-sm hover:opacity-95"
                                    style={{ backgroundColor: tenant.primaryColor }}
                                  >
                                    Completar etapa <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Responsive Multi-Row Stage Grid (Horizontal + Vertical wrap, never cut off) */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-1">
                              {tplStages.map((st, idx) => {
                                const isCompleted = idx < currentIdx || (idx === currentIdx && isLast);
                                const isCurrent = idx === currentIdx && !isLast;
                                return (
                                  <button
                                    key={st.id}
                                    onClick={() => advanceStage(proc, st.id)}
                                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                                      isCompleted
                                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                        : isCurrent
                                        ? "bg-amber-50 border-amber-300 text-slate-900 ring-1 ring-amber-200"
                                        : "bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100"
                                    }`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded-full shrink-0 flex items-center justify-center ${
                                        isCompleted
                                          ? "bg-emerald-500"
                                          : isCurrent
                                          ? "bg-emerald-500 ring-2 ring-amber-300"
                                          : "bg-slate-300"
                                      }`}
                                    >
                                      {isCompleted && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                    </span>
                                    <span className="text-[11px] font-semibold leading-tight">
                                      {idx + 1}. {st.name}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {visibleProcs.length === 0 && (
                    <div className="bg-white p-8 rounded-2xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
                      No hay órdenes que coincidan con los filtros actuales.
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: WORKFLOWS (Crear Procesos y Etapas) */}
        {activeTab === "workflows" && (
          <div className="p-4 sm:p-6 max-w-6xl w-full mx-auto grid lg:grid-cols-12 gap-5">
            {/* Left: Create & List Global Stages */}
            <div className="lg:col-span-5 space-y-4">
              <form onSubmit={handleAddStage} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-900">1. Crear Nueva Etapa</h3>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    value={newStageName}
                    onChange={(e) => setNewStageName(e.target.value)}
                    placeholder="Ej. Troquelado"
                    className="col-span-2 text-xs border border-slate-200 rounded-xl px-3 py-2"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newStageHours}
                    onChange={(e) => setNewStageHours(e.target.value)}
                    placeholder="Horas SLA"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-950"
                  style={{ backgroundColor: tenant.primaryColor }}
                >
                  + Agregar Etapa
                </button>
              </form>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900">Etapas Disponibles ({tenant.stages.length})</h3>
                <div className="flex flex-wrap gap-2">
                  {tenant.stages.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-medium border border-slate-200"
                    >
                      {s.name} <span className="text-slate-400">({s.maxHours}h)</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteStage(s.id, s.name)}
                        className="text-slate-400 hover:text-red-600 ml-1"
                        title="Borrar etapa"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Create & List Process Templates */}
            <div className="lg:col-span-7 space-y-4">
              <form onSubmit={handleAddTemplate} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-900">2. Crear Proceso y Asignarle Etapas</h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={newTplName}
                    onChange={(e) => setNewTplName(e.target.value)}
                    placeholder="Ej. Etiqueta Nivel 3"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2"
                  />
                  <input
                    value={newTplDesc}
                    onChange={(e) => setNewTplDesc(e.target.value)}
                    placeholder="Descripción corta"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">Selecciona las etapas de este proceso:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tenant.stages.map((s) => {
                      const active = newTplStageIds.includes(s.id);
                      return (
                        <button
                          type="button"
                          key={s.id}
                          onClick={() =>
                            setNewTplStageIds((prev) =>
                              prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                            )
                          }
                          className={`text-xs px-2.5 py-1 rounded-lg border font-medium ${
                            active
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {s.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-950"
                  style={{ backgroundColor: tenant.primaryColor }}
                >
                  + Guardar Proceso
                </button>
              </form>

              <div className="space-y-3">
                {tenant.templates.map((tpl) => {
                  const stages = getTemplateStages(tpl.id);
                  return (
                    <div key={tpl.id} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">{tpl.name}</h4>
                          <p className="text-xs text-slate-500">{tpl.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                            {stages.length} etapas
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteTemplate(tpl.id, tpl.name)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 font-semibold"
                          >
                            Borrar
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center flex-wrap gap-1.5 pt-1">
                        {stages.map((st, idx) => (
                          <React.Fragment key={st.id}>
                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                              {st.name}
                            </span>
                            {idx < stages.length - 1 && <span className="text-slate-300 text-xs">→</span>}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB: CLIENTS (Consulta de Clientes Específicos 360°) */}
        {activeTab === "clients" && (
          <div className="p-4 sm:p-6 max-w-6xl w-full mx-auto grid lg:grid-cols-12 gap-5">
            {/* Left: Search & Client List */}
            <div className="lg:col-span-5 space-y-3">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">Directorio de Clientes</span>
                  <button
                    onClick={() => setShowNewClientModal(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-950"
                    style={{ backgroundColor: tenant.primaryColor }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Nuevo Cliente
                  </button>
                </div>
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
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() =>
                          setEditingClient({
                            id: activeClient.id,
                            originalName: activeClient.name,
                            name: activeClient.name,
                            contactName: activeClient.contactName,
                            email: activeClient.email,
                            phone: activeClient.phone,
                            level: activeClient.level,
                            notes: activeClient.notes,
                          })
                        }
                        className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteClient(activeClient.id, activeClient.name)}
                        className="px-3 py-2 rounded-xl text-xs font-semibold border border-red-200 text-red-700 bg-red-50 hover:bg-red-100"
                      >
                        Borrar
                      </button>
                      <button
                        onClick={() => {
                          setKanbanClientFilter(activeClient.name);
                          setActiveTab("kanban");
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-950"
                        style={{ backgroundColor: tenant.primaryColor }}
                      >
                        Ver en Órdenes <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
                        const tplStages = getTemplateStages(p.templateId);
                        const currentIdx = Math.max(0, tplStages.findIndex((s) => s.id === p.stageId));
                        const completedCount = currentIdx + 1;
                        const pct = tplStages.length ? Math.round((completedCount / tplStages.length) * 100) : 0;
                        return (
                          <div
                            key={p.id}
                            className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                            style={{ backgroundColor: cardBgColor }}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-mono font-bold text-slate-500">{p.code}</span>
                                <span
                                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                                  style={{ backgroundColor: stage?.color || "#64748B" }}
                                >
                                  {stage?.name}
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-slate-900">{p.title}</p>
                              <p className="text-xs text-slate-500">
                                Responsable: {p.assignee} · {p.startDate} → {p.dueDate}
                              </p>
                              {/* Mini connected dot progress + % */}
                              <div className="flex items-center gap-2 pt-1">
                                <div className="flex items-center">
                                  {tplStages.map((st, idx) => (
                                    <React.Fragment key={st.id}>
                                      <span
                                        title={st.name}
                                        className={`w-2.5 h-2.5 rounded-full ${
                                          idx <= currentIdx ? "bg-emerald-500" : "bg-slate-300"
                                        }`}
                                      />
                                      {idx < tplStages.length - 1 && (
                                        <span
                                          className={`w-3.5 h-0.5 ${
                                            idx < currentIdx ? "bg-emerald-500" : "bg-slate-200"
                                          }`}
                                        />
                                      )}
                                    </React.Fragment>
                                  ))}
                                </div>
                                <span className="text-xs font-bold text-emerald-700">{pct}%</span>
                              </div>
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
          const WINDOW_DAYS = 15;
          const monthsEs = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
          const weekdaysEs = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const windowStart = new Date(today);
          windowStart.setDate(today.getDate() + ganttOffsetDays);

          const calendarDays = Array.from({ length: WINDOW_DAYS }, (_, i) => {
            const d = new Date(windowStart);
            d.setDate(windowStart.getDate() + i);
            const isToday = d.getTime() === today.getTime();
            return {
              date: d,
              dayNum: String(d.getDate()).padStart(2, "0"),
              monthShort: monthsEs[d.getMonth()],
              weekday: weekdaysEs[d.getDay()],
              isToday,
            };
          });

          function parseSpanishDate(str: string): Date | null {
            if (!str) return null;
            // Handle ISO YYYY-MM-DD
            if (/^\d{4}-\d{2}-\d{2}$/.test(str.trim())) {
              const [y, m, d] = str.trim().split("-").map(Number);
              return new Date(y, m - 1, d);
            }
            // Handle "12 Dic 2026"
            const parts = str.trim().split(/\s+/);
            if (parts.length >= 3) {
              const day = parseInt(parts[0], 10);
              const mIdx = monthsEs.findIndex((m) => m.toLowerCase() === parts[1].slice(0, 3).toLowerCase());
              const year = parseInt(parts[2], 10);
              if (!isNaN(day) && mIdx >= 0 && !isNaN(year)) {
                return new Date(year, mIdx, day);
              }
            }
            return null;
          }

          function getCalendarBar(startStr: string, endStr: string): { colStart: number; colSpan: number } | null {
            const sDate = parseSpanishDate(startStr) || today;
            const eDate = parseSpanishDate(endStr) || new Date(sDate.getTime() + 2 * 86400000);
            const diffStart = Math.round((sDate.getTime() - windowStart.getTime()) / 86400000);
            const diffEnd = Math.round((eDate.getTime() - windowStart.getTime()) / 86400000);

            if (diffEnd < 0 || diffStart >= WINDOW_DAYS) return null;
            const clampedStart = Math.max(0, diffStart);
            const clampedEnd = Math.min(WINDOW_DAYS - 1, Math.max(clampedStart, diffEnd));
            return {
              colStart: clampedStart + 1,
              colSpan: clampedEnd - clampedStart + 1,
            };
          }

          const maxPerMember = 3;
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

          return (
            <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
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

              {/* Diagrama Gantt Calendario Real (15 días + Deslizador) */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      Calendario Gantt — 15 días en pantalla ({calendarDays[0].dayNum} {calendarDays[0].monthShort} → {calendarDays[WINDOW_DAYS - 1].dayNum} {calendarDays[WINDOW_DAYS - 1].monthShort})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Las barras se ubican exactamente desde su fecha de inicio hasta su fecha de entrega.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      onClick={() => setGanttOffsetDays((d) => d - 7)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold"
                    >
                      ← -7d
                    </button>
                    <button
                      onClick={() => setGanttOffsetDays(0)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
                    >
                      Hoy
                    </button>
                    <button
                      onClick={() => setGanttOffsetDays((d) => d + 7)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold"
                    >
                      +7d →
                    </button>
                  </div>
                </div>

                {/* Deslizador de fechas (-15 a +60 días) */}
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-3 text-xs">
                  <span className="font-semibold text-slate-600 shrink-0">Deslizar fechas:</span>
                  <input
                    type="range"
                    min={-15}
                    max={60}
                    value={ganttOffsetDays}
                    onChange={(e) => setGanttOffsetDays(Number(e.target.value))}
                    className="flex-1 accent-slate-900 cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-slate-500 shrink-0 w-16 text-right">
                    {ganttOffsetDays >= 0 ? `+${ganttOffsetDays}d` : `${ganttOffsetDays}d`}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[1050px]">
                    {/* Header calendar dates (15 columns) */}
                    <div className="grid grid-cols-[210px_1fr] bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <div className="p-3 border-r border-slate-200">Equipo / Responsable</div>
                      <div className="grid" style={{ gridTemplateColumns: `repeat(${WINDOW_DAYS}, minmax(0, 1fr))` }}>
                        {calendarDays.map((d, i) => (
                          <div
                            key={i}
                            className={`py-2 px-1 text-center border-r last:border-r-0 border-slate-200 ${
                              d.isToday ? "bg-amber-100 text-amber-950 font-bold" : ""
                            }`}
                          >
                            <div className="text-[10px] opacity-75">{d.isToday ? "HOY" : d.weekday}</div>
                            <div>
                              {d.dayNum} {d.monthShort}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Rows per team member */}
                    {tenant.team.map((member) => {
                      const memberProcs = tenant.processes.filter((p) => p.assignee === member.name);
                      const loadPct = Math.min(100, Math.round((memberProcs.length / maxPerMember) * 100));
                      return (
                        <div key={member.name} className="grid grid-cols-[210px_1fr] border-b last:border-b-0 border-slate-100">
                          <div className="p-3.5 border-r border-slate-200 space-y-1.5">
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

                          <div className="p-2 space-y-2 bg-white">
                            {memberProcs.length > 0 ? (
                              memberProcs.map((proc) => {
                                const stage = tenant.stages.find((s) => s.id === proc.stageId);
                                const bar = getCalendarBar(proc.startDate, proc.dueDate);
                                if (!bar) return null;
                                return (
                                  <div
                                    key={proc.id}
                                    className="grid gap-0.5 items-center"
                                    style={{ gridTemplateColumns: `repeat(${WINDOW_DAYS}, minmax(0, 1fr))` }}
                                  >
                                    <div
                                      style={{
                                        gridColumn: `${bar.colStart} / span ${bar.colSpan}`,
                                        backgroundColor: stage?.color || tenant.primaryColor,
                                      }}
                                      className="rounded-lg px-2 py-1.5 text-white text-[11px] shadow-sm flex items-center justify-between gap-1.5 overflow-hidden"
                                      title={`${proc.code} — ${proc.title} (${proc.startDate} → ${proc.dueDate})`}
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
                                Disponible en este período — listo para nuevos clientes
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              {/* Segmento de Máquinas y Equipos */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      Disponibilidad de Máquinas y Equipos ({machines.filter((m) => m.status === "DISPONIBLE").length} disponibles de {machines.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Haz clic en el estado de una máquina para cambiar entre Disponible, En uso o Mantenimiento.
                    </p>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newMachineName.trim()) return;
                      setMachines((prev) => [
                        ...prev,
                        { id: `eq-${Date.now()}`, name: newMachineName.trim(), type: newMachineType, status: "DISPONIBLE" },
                      ]);
                      setNewMachineName("");
                    }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input
                      value={newMachineName}
                      onChange={(e) => setNewMachineName(e.target.value)}
                      placeholder="Nueva máquina..."
                      className="text-xs border border-slate-200 rounded-xl px-3 py-1.5"
                    />
                    <select
                      value={newMachineType}
                      onChange={(e) => setNewMachineType(e.target.value)}
                      className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white"
                    >
                      <option value="Impresión">Impresión</option>
                      <option value="Rotulación">Rotulación</option>
                      <option value="Acabado">Acabado</option>
                      <option value="Diseño">Diseño</option>
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-950"
                      style={{ backgroundColor: tenant.primaryColor }}
                    >
                      + Agregar
                    </button>
                  </form>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {machines.map((m) => {
                    const nextStatus: Record<string, "DISPONIBLE" | "EN_USO" | "MANTENIMIENTO"> = {
                      DISPONIBLE: "EN_USO",
                      EN_USO: "MANTENIMIENTO",
                      MANTENIMIENTO: "DISPONIBLE",
                    };
                    const badge =
                      m.status === "DISPONIBLE"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : m.status === "EN_USO"
                        ? "bg-amber-100 text-amber-900 border-amber-200"
                        : "bg-red-100 text-red-800 border-red-200";
                    return (
                      <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-xs text-slate-900">{m.name}</p>
                            <p className="text-[11px] text-slate-500">{m.type}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setMachines((prev) => prev.filter((x) => x.id !== m.id))}
                            className="text-slate-400 hover:text-red-600"
                            title="Eliminar máquina"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setMachines((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, status: nextStatus[x.status] } : x))
                            )
                          }
                          className={`w-full py-1.5 px-2.5 rounded-lg border text-[11px] font-bold text-center ${badge}`}
                        >
                          {m.status === "DISPONIBLE"
                            ? "● Disponible"
                            : m.status === "EN_USO"
                            ? "● En Uso"
                            : "● Mantenimiento"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Diagrama Gantt de Máquinas y Equipos (15 días sincronizado con el mismo deslizador) */}
                <div className="pt-3 border-t border-slate-100 overflow-x-auto">
                  <div className="min-w-[1050px] border border-slate-200 rounded-xl overflow-hidden">
                    <div className="grid grid-cols-[210px_1fr] bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <div className="p-2.5 border-r border-slate-200">Máquina / Equipo</div>
                      <div className="grid" style={{ gridTemplateColumns: `repeat(${WINDOW_DAYS}, minmax(0, 1fr))` }}>
                        {calendarDays.map((d, i) => (
                          <div
                            key={i}
                            className={`py-2 px-1 text-center border-r last:border-r-0 border-slate-200 ${
                              d.isToday ? "bg-amber-100 text-amber-950 font-bold" : ""
                            }`}
                          >
                            <div className="text-[10px] opacity-75">{d.isToday ? "HOY" : d.weekday}</div>
                            <div>
                              {d.dayNum} {d.monthShort}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {machines.map((m) => {
                      const machineProcs = tenant.processes.filter(
                        (p) => p.machineName === m.name || (!p.machineName && m.currentOrder === p.code)
                      );
                      return (
                        <div key={m.id} className="grid grid-cols-[210px_1fr] border-b last:border-b-0 border-slate-100">
                          <div className="p-3 border-r border-slate-200 space-y-1">
                            <p className="font-semibold text-xs text-slate-900 truncate">{m.name}</p>
                            <p className="text-[11px] text-slate-500">{m.type}</p>
                          </div>
                          <div className="p-2 space-y-1.5 bg-white">
                            {machineProcs.length > 0 ? (
                              machineProcs.map((proc) => {
                                const stage = tenant.stages.find((s) => s.id === proc.stageId);
                                const bar = getCalendarBar(proc.startDate, proc.dueDate);
                                if (!bar) return null;
                                return (
                                  <div
                                    key={proc.id}
                                    className="grid gap-0.5 items-center"
                                    style={{ gridTemplateColumns: `repeat(${WINDOW_DAYS}, minmax(0, 1fr))` }}
                                  >
                                    <div
                                      style={{
                                        gridColumn: `${bar.colStart} / span ${bar.colSpan}`,
                                        backgroundColor: stage?.color || tenant.primaryColor,
                                      }}
                                      className="rounded-lg px-2 py-1.5 text-white text-[11px] shadow-sm flex items-center justify-between gap-1.5 overflow-hidden"
                                      title={`${proc.code} — ${proc.title} (${proc.startDate} → ${proc.dueDate})`}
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
                              <div className="h-full min-h-[38px] flex items-center justify-center rounded-lg border border-dashed border-emerald-300 bg-emerald-50/40 text-[11px] font-medium text-emerald-700">
                                Equipo libre en este período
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-800">Centro de Alertas y Notificaciones</h3>
              <div className="flex items-center gap-3">
                {notifPermission !== "granted" ? (
                  <button
                    onClick={requestDeviceNotifications}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-950"
                    style={{ backgroundColor: tenant.primaryColor }}
                  >
                    Activar notificaciones PC / Móvil
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                    ✓ Notificaciones activas en este dispositivo
                  </span>
                )}
                <button
                  onClick={markAllRead}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
                >
                  Marcar todas como leídas
                </button>
              </div>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900">Personalización Marca Blanca — {tenant.name}</h3>
                <a
                  href={`/t/${tenant.slug}/widget`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 inline-flex items-center gap-1"
                >
                  Abrir Widget Compacto <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Logo (App, Icono y Favicon)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Color Botones</label>
                  <input
                    type="color"
                    value={tenant.primaryColor}
                    onChange={(e) => setTenant((p) => ({ ...p, primaryColor: e.target.value }))}
                    className="h-9 w-full rounded border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Color Menú Lateral</label>
                  <input
                    type="color"
                    value={tenant.accentColor}
                    onChange={(e) => setTenant((p) => ({ ...p, accentColor: e.target.value }))}
                    className="h-9 w-full rounded border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Color Fondo</label>
                  <input
                    type="color"
                    value={appBgColor}
                    onChange={(e) => setAppBgColor(e.target.value)}
                    className="h-9 w-full rounded border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Color Barra Superior</label>
                  <input
                    type="color"
                    value={headerBgColor}
                    onChange={(e) => setHeaderBgColor(e.target.value)}
                    className="h-9 w-full rounded border border-slate-200 cursor-pointer"
                  />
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
                {userFeedback && (
                  <p className="text-xs px-3 py-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {userFeedback}
                  </p>
                )}
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Nombre completo"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    required
                    type="email"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="Correo electrónico (login)"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="Contraseña inicial (min 6)"
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={newUserDept}
                      onChange={(e) => setNewUserDept(e.target.value)}
                      placeholder="Área"
                      className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    />
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value)}
                      className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="MANAGER">GERENCIA</option>
                      <option value="ADMIN">ADMIN</option>
                      <option value="OPERATOR">OPERADOR</option>
                      <option value="VIEWER">SOLO LECTURA</option>
                    </select>
                  </div>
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
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                        {u.role}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const guessedEmail = `${u.name.split(" ")[0].toLowerCase()}@${tenant.slug.replace("-", "")}.com`;
                          setEditingUser({
                            originalName: u.name,
                            originalEmail: guessedEmail,
                            name: u.name,
                            email: guessedEmail,
                            department: u.department,
                            role: u.role === "OWNER" ? "ADMIN" : u.role,
                            password: "",
                          });
                        }}
                        className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Slide-Out Full Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-slate-950/60 z-50 flex">
          <div
            className="w-72 max-w-[82vw] h-full text-white p-5 flex flex-col justify-between shadow-2xl"
            style={{ backgroundColor: tenant.accentColor }}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-base">{tenant.name}</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium ${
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
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = `/t/${tenant.slug}/login`;
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-white/10 text-xs font-semibold text-white"
            >
              Cerrar sesión
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Mobile Bottom Nav (Scrollable so ALL options are visible & reachable) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex overflow-x-auto gap-1 py-2 px-2 z-30">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative shrink-0 min-w-[68px] flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium ${
                active ? "text-slate-950 font-bold bg-slate-100" : "text-slate-500"
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[66px]">{item.id === "kanban" ? "Órdenes" : item.label}</span>
              {item.badge ? (
                <span className="absolute top-0 right-1.5 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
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

              {(drawerProcess.originPort || drawerProcess.destinationPort || drawerProcess.incoterm) && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-100">
                    <p className="text-sky-600">Puerto de Salida</p>
                    <p className="font-bold text-slate-900 mt-0.5">{drawerProcess.originPort || "—"}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-100">
                    <p className="text-sky-600">Puerto de Llegada {drawerProcess.incoterm ? `(${drawerProcess.incoterm})` : ""}</p>
                    <p className="font-bold text-slate-900 mt-0.5">{drawerProcess.destinationPort || "—"}</p>
                  </div>
                </div>
              )}

              {/* Documentación del Proceso (Disponible en Print Bee y Multiplex) */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-600">Documentación Adjunta</p>
                    {syncStatus === "saving" && (
                      <span className="text-[10px] text-amber-600 font-semibold">Guardando...</span>
                    )}
                    {syncStatus === "saved" && (
                      <span className="text-[10px] text-emerald-600 font-semibold">✓ Sincronizado</span>
                    )}
                    {syncStatus === "error" && (
                      <span className="text-[10px] text-red-600 font-semibold">Error al guardar</span>
                    )}
                  </div>
                  <label className="cursor-pointer text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800">
                    + Subir documento
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleUploadDocument(drawerProcess.id, e)}
                    />
                  </label>
                </div>
                {(drawerProcess.documents || []).length === 0 ? (
                  <p className="text-xs text-slate-400 italic p-3 rounded-xl border border-dashed border-slate-200 text-center">
                    Sin documentos cargados todavía.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(drawerProcess.documents || []).map((doc) => (
                      <div
                        key={doc.id}
                        className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800 block truncate">📄 {doc.name}</span>
                          <span className="text-[11px] text-slate-400">{doc.uploadedAt}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const a = document.createElement("a");
                              if (doc.dataUrl) {
                                a.href = doc.dataUrl;
                                a.download = doc.name;
                                a.click();
                                return;
                              }
                              const blob = new Blob(
                                [`Documento: ${doc.name}\nOperación: ${drawerProcess.code} — ${drawerProcess.title}\nFecha: ${doc.uploadedAt}\n`],
                                { type: "text/plain;charset=utf-8" }
                              );
                              const url = URL.createObjectURL(blob);
                              a.href = url;
                              a.download = doc.name;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-md border bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                          >
                            Descargar
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleDocumentVisibility(drawerProcess.id, doc.id)}
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                              doc.visibleToClient
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            }`}
                          >
                            {doc.visibleToClient ? "Visible cliente" : "Solo interno"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteDocument(drawerProcess.id, doc.id)}
                            className="text-[10px] text-red-600 hover:underline px-1"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-600">Actividades y Responsabilidades</p>
                {drawerProcess.activities.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => toggleActivity(drawerProcess.id, a.id)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-left text-xs"
                  >
                    <span className="flex items-center gap-2">
                      {a.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className={a.done ? "line-through text-slate-400" : "text-slate-800"}>{a.title}</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                      {a.assignee}
                    </span>
                  </button>
                ))}

                {/* Assign new responsibility with notification */}
                <form
                  onSubmit={(e) => handleAssignActivity(e, drawerProcess)}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                >
                  <p className="text-[11px] font-bold text-slate-700">+ Asignar responsabilidad (orden o etapa)</p>
                  <select
                    value={newActivityStage}
                    onChange={(e) => setNewActivityStage(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value="Orden completa">Orden completa</option>
                    {getTemplateStages(drawerProcess.templateId).map((st) => (
                      <option key={st.id} value={st.name}>
                        Etapa: {st.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={newActivityTitle}
                    onChange={(e) => setNewActivityTitle(e.target.value)}
                    placeholder="Detalle de la responsabilidad..."
                    className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                  />
                  <div className="flex gap-2">
                    <select
                      value={newActivityAssignee}
                      onChange={(e) => setNewActivityAssignee(e.target.value)}
                      className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white"
                    >
                      {tenant.team.map((m) => (
                        <option key={m.name} value={m.name}>
                          {m.name} ({m.department})
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-950"
                      style={{ backgroundColor: tenant.primaryColor }}
                    >
                      Asignar
                    </button>
                  </div>
                </form>

                {/* Quick Direct Message to Order Assignee */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newMessage.trim()) return;
                    const msgText = newMessage.trim();
                    const notifId = `n-${Date.now()}`;
                    setLastNotifId(notifId);
                    sendDeviceNotification(
                      `Mensaje para ${drawerProcess.assignee || "Responsable"} (${drawerProcess.code})`,
                      msgText
                    );
                    setTenant((prev) => ({
                      ...prev,
                      messages: [
                        {
                          id: `m-${Date.now()}`,
                          sender: prev.team[0]?.name || "Dirección",
                          role: prev.team[0]?.department || "Equipo",
                          processCode: drawerProcess.code,
                          content: `Para ${drawerProcess.assignee || "Equipo"}: ${msgText}`,
                          time: "Ahora",
                        },
                        ...prev.messages,
                      ],
                      notifications: [
                        {
                          id: notifId,
                          title: `Mensaje para ${drawerProcess.assignee || "Responsable"} (${drawerProcess.code})`,
                          body: msgText.slice(0, 100),
                          type: "NEW_MESSAGE",
                          read: false,
                          time: "Ahora",
                        },
                        ...prev.notifications,
                      ],
                    }));
                    setNewMessage("");
                  }}
                  className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2"
                >
                  <p className="text-[11px] font-bold text-amber-950">
                    Enviar mensaje a {drawerProcess.assignee || "Responsable"}
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={`Escribe un mensaje para ${drawerProcess.assignee || "el responsable"}...`}
                      className="flex-1 text-xs border border-amber-200 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-950"
                      style={{ backgroundColor: tenant.primaryColor }}
                    >
                      Enviar
                    </button>
                  </div>
                </form>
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

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveEditUser}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">Modificar Usuario</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre</label>
                <input
                  required
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Correo del usuario</label>
                <input
                  required
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Área</label>
                  <input
                    value={editingUser.department}
                    onChange={(e) => setEditingUser({ ...editingUser, department: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Rol</label>
                  <select
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="MANAGER">GERENCIA</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="OPERATOR">OPERADOR</option>
                    <option value="VIEWER">SOLO LECTURA</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nueva contraseña (opcional, dejar vacío para no cambiar)
                </label>
                <input
                  type="password"
                  value={editingUser.password}
                  onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-950"
                style={{ backgroundColor: tenant.primaryColor }}
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Client Modal */}
      {editingClient && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveEditClient}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">Editar Cliente</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre del Cliente / Empresa</label>
                <input
                  required
                  value={editingClient.name}
                  onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Contacto</label>
                  <input
                    value={editingClient.contactName}
                    onChange={(e) => setEditingClient({ ...editingClient, contactName: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nivel de Cliente</label>
                  <select
                    value={editingClient.level}
                    onChange={(e) => setEditingClient({ ...editingClient, level: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {tenant.clientLevels.map((l) => (
                      <option key={l.name} value={l.name}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono</label>
                  <input
                    value={editingClient.phone}
                    onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Correo</label>
                  <input
                    type="email"
                    value={editingClient.email}
                    onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notas técnicas / Producción</label>
                <textarea
                  rows={2}
                  value={editingClient.notes}
                  onChange={(e) => setEditingClient({ ...editingClient, notes: e.target.value })}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingClient(null)}
                className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-950"
                style={{ backgroundColor: tenant.primaryColor }}
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Client Modal */}
      {showNewClientModal && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateClient}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">Crear Nuevo Cliente</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre del Cliente / Empresa</label>
                <input
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Ej. Distribuidora Caribe"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Contacto</label>
                  <input
                    value={newClientContact}
                    onChange={(e) => setNewClientContact(e.target.value)}
                    placeholder="Nombre"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nivel de Cliente</label>
                  <select
                    value={newClientLevel}
                    onChange={(e) => setNewClientLevel(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {tenant.clientLevels.map((l) => (
                      <option key={l.name} value={l.name}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono</label>
                  <input
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    placeholder="+1 809..."
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Correo</label>
                  <input
                    type="email"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    placeholder="contacto@cliente.com"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notas técnicas / Producción</label>
                <textarea
                  rows={2}
                  value={newClientNotes}
                  onChange={(e) => setNewClientNotes(e.target.value)}
                  placeholder="Ej. Prefiere papel mate, entregas por la mañana..."
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewClientModal(false)}
                className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-950"
                style={{ backgroundColor: tenant.primaryColor }}
              >
                Crear Cliente
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Live Sound Notification Toast */}
      {liveToast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-start gap-3">
          <Bell className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-bold">{liveToast.title}</p>
            <p className="text-xs text-slate-300">{liveToast.body}</p>
          </div>
          <button onClick={() => setLiveToast(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveEditOrder}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">Modificar {tenant.processSingular}</h3>
            <div className="space-y-3">
              {isLogistics ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Descripción / Mercancía</label>
                    <input
                      required
                      value={editingOrder.title || ""}
                      onChange={(e) => setEditingOrder({ ...editingOrder, title: e.target.value })}
                      placeholder="Ej. Maquinaria CNC Industrial"
                      className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Proceso (Etapas)</label>
                      <select
                        value={editingOrder.templateId}
                        onChange={(e) => setEditingOrder({ ...editingOrder, templateId: e.target.value })}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {tenant.templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.stageIds.length} etapas)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Incoterm</label>
                      <select
                        value={editingOrder.incoterm || "FOB"}
                        onChange={(e) => setEditingOrder({ ...editingOrder, incoterm: e.target.value })}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {["EXW", "FCA", "FOB", "CFR", "CIF", "DAP", "DDP"].map((inc) => (
                          <option key={inc} value={inc}>{inc}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Puerto de Salida</label>
                      <input
                        value={editingOrder.originPort || ""}
                        onChange={(e) => setEditingOrder({ ...editingOrder, originPort: e.target.value })}
                        placeholder="Ej. Shanghái, CN"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Puerto de Llegada</label>
                      <input
                        value={editingOrder.destinationPort || ""}
                        onChange={(e) => setEditingOrder({ ...editingOrder, destinationPort: e.target.value })}
                        placeholder="Ej. Manzanillo, MX"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Responsable</label>
                    <select
                      value={editingOrder.assignee}
                      onChange={(e) => setEditingOrder({ ...editingOrder, assignee: e.target.value })}
                      className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      {tenant.team.map((m) => (
                        <option key={m.name} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cantidad</label>
                      <input
                        required
                        value={editingOrder.quantity}
                        onChange={(e) => setEditingOrder({ ...editingOrder, quantity: e.target.value })}
                        placeholder="10,000"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Producto / Proceso (Etapas)</label>
                      <select
                        value={editingOrder.templateId}
                        onChange={(e) => setEditingOrder({ ...editingOrder, templateId: e.target.value })}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {tenant.templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.stageIds.length} etapas)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Responsable</label>
                      <select
                        value={editingOrder.assignee}
                        onChange={(e) => setEditingOrder({ ...editingOrder, assignee: e.target.value })}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {tenant.team.map((m) => (
                          <option key={m.name} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Máquina / Equipo</label>
                      <select
                        value={editingOrder.machineName}
                        onChange={(e) => setEditingOrder({ ...editingOrder, machineName: e.target.value })}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="">Sin máquina asignada</option>
                        {machines.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Cliente</label>
                  <select
                    value={editingOrder.clientName}
                    onChange={(e) => setEditingOrder({ ...editingOrder, clientName: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {tenant.clients.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Prioridad</label>
                  <select
                    value={editingOrder.priority}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        priority: e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
                      })
                    }
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="URGENT">URGENTE</option>
                    <option value="HIGH">ALTA</option>
                    <option value="MEDIUM">MEDIA</option>
                    <option value="LOW">BAJA</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha Inicio</label>
                  <input
                    value={editingOrder.startDate}
                    onChange={(e) => setEditingOrder({ ...editingOrder, startDate: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha Fin</label>
                  <input
                    value={editingOrder.dueDate}
                    onChange={(e) => setEditingOrder({ ...editingOrder, dueDate: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-950"
                style={{ backgroundColor: tenant.primaryColor }}
              >
                Guardar Cambios
              </button>
            </div>
          </form>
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
              {isLogistics ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Descripción / Mercancía</label>
                    <input
                      required
                      value={newProcTitle}
                      onChange={(e) => setNewProcTitle(e.target.value)}
                      placeholder="Ej. Maquinaria CNC Industrial"
                      className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Proceso (Etapas)</label>
                      <select
                        value={newProcTemplateId}
                        onChange={(e) => setNewProcTemplateId(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {tenant.templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.stageIds.length} etapas)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Incoterm</label>
                      <select
                        value={newProcIncoterm}
                        onChange={(e) => setNewProcIncoterm(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {["EXW", "FCA", "FOB", "CFR", "CIF", "DAP", "DDP"].map((inc) => (
                          <option key={inc} value={inc}>{inc}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Puerto de Salida</label>
                      <input
                        value={newProcOriginPort}
                        onChange={(e) => setNewProcOriginPort(e.target.value)}
                        placeholder="Ej. Shanghái, CN"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Puerto de Llegada</label>
                      <input
                        value={newProcDestPort}
                        onChange={(e) => setNewProcDestPort(e.target.value)}
                        placeholder="Ej. Manzanillo, MX"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Responsable</label>
                    <select
                      value={newProcAssignee}
                      onChange={(e) => setNewProcAssignee(e.target.value)}
                      className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      {tenant.team.map((m) => (
                        <option key={m.name} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cantidad</label>
                      <input
                        required
                        value={newProcQty}
                        onChange={(e) => setNewProcQty(e.target.value)}
                        placeholder="Ej. 5,000"
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Producto / Proceso (Etapas)</label>
                      <select
                        value={newProcTemplateId}
                        onChange={(e) => setNewProcTemplateId(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {tenant.templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.stageIds.length} etapas)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Responsable</label>
                      <select
                        value={newProcAssignee}
                        onChange={(e) => setNewProcAssignee(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        {tenant.team.map((m) => (
                          <option key={m.name} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Máquina / Equipo</label>
                      <select
                        value={newProcMachine}
                        onChange={(e) => setNewProcMachine(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="">Sin máquina asignada</option>
                        {machines.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Cliente</label>
                  <select
                    value={newProcClient}
                    onChange={(e) => setNewProcClient(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {tenant.clients.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.level})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Prioridad</label>
                  <select
                    value={newProcPriority}
                    onChange={(e) => setNewProcPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT")}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="URGENT">URGENTE</option>
                    <option value="HIGH">ALTA</option>
                    <option value="MEDIUM">MEDIA</option>
                    <option value="LOW">BAJA</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha de Inicio</label>
                  <input
                    type="date"
                    required
                    value={newProcStartDate}
                    onChange={(e) => setNewProcStartDate(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha de Finalización</label>
                  <input
                    type="date"
                    required
                    value={newProcDueDate}
                    onChange={(e) => setNewProcDueDate(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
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
