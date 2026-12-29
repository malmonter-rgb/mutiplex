export interface TenantStage {
  id: string;
  name: string;
  color: string;
  order: number;
  maxHours: number;
  isFinal?: boolean;
}

export interface TenantProcessTemplate {
  id: string;
  name: string;
  description: string;
  stageIds: string[];
}

export interface TenantActivity {
  id: string;
  title: string;
  assignee: string;
  done: boolean;
}

export interface TenantDocument {
  id: string;
  name: string;
  visibleToClient: boolean;
  uploadedAt: string;
  dataUrl?: string;
}

export interface TenantProcess {
  id: string;
  code: string;
  title: string;
  clientName: string;
  clientLevel: string;
  clientLevelColor: string;
  templateId: string;
  stageId: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  assignee: string;
  machineName?: string;
  originPort?: string;
  destinationPort?: string;
  incoterm?: string;
  documents?: TenantDocument[];
  startDate: string;
  dueDate: string;
  hoursInStage: number;
  activities: TenantActivity[];
}

export interface TenantMessage {
  id: string;
  sender: string;
  role: string;
  processCode?: string;
  content: string;
  time: string;
}

export interface TenantNotification {
  id: string;
  title: string;
  body: string;
  type: "SLA_BREACH" | "STAGE_CHANGED" | "NEW_MESSAGE" | "PROCESS_ASSIGNED";
  read: boolean;
  time: string;
}

export interface TenantClient {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  level: string;
  levelColor: string;
  slaHours: number;
  notes: string;
}

export interface TenantConfig {
  slug: string;
  name: string;
  industry: string;
  primaryColor: string;
  accentColor: string;
  processPlural: string;
  processSingular: string;
  clientLevels: { name: string; color: string; slaHours: number }[];
  clients: TenantClient[];
  team: { name: string; role: string; department: string }[];
  stages: TenantStage[];
  templates: TenantProcessTemplate[];
  processes: TenantProcess[];
  messages: TenantMessage[];
  notifications: TenantNotification[];
}

export const DEMO_TENANTS: Record<string, TenantConfig> = {
  "print-bee": {
    slug: "print-bee",
    name: "Print Bee",
    industry: "Diseño Gráfico e Impresión Profesional",
    primaryColor: "#F59E0B",
    accentColor: "#1F2937",
    processPlural: "Órdenes de Producción",
    processSingular: "Orden de Producción",
    clientLevels: [
      { name: "VIP Corporativo", color: "#F59E0B", slaHours: 24 },
      { name: "Corporativo", color: "#3B82F6", slaHours: 48 },
      { name: "Recurrente", color: "#10B981", slaHours: 72 },
      { name: "Estándar", color: "#64748B", slaHours: 96 },
    ],
    clients: [
      {
        id: "c-pb-1",
        name: "Café Sierra Alta",
        contactName: "Mariana López",
        email: "compras@cafesierraalta.mx",
        phone: "+52 55 4120 8890",
        level: "VIP Corporativo",
        levelColor: "#F59E0B",
        slaHours: 24,
        notes: "Requiere pruebas de color Pantone antes de tirar tirajes largos. Recolección preferente 16:00.",
      },
      {
        id: "c-pb-2",
        name: "Laboratorios Botánica Viva",
        contactName: "Ricardo Fuentes",
        email: "rfuentes@botanicaviva.com",
        phone: "+52 55 3390 1204",
        level: "Corporativo",
        levelColor: "#3B82F6",
        slaHours: 48,
        notes: "Etiquetas resistentes a humedad y aceites esenciales. Enviar arte en PDF curvas.",
      },
      {
        id: "c-pb-3",
        name: "Grupo Bistró Urbano",
        contactName: "Andrea Salinas",
        email: "marketing@bistrourbano.mx",
        phone: "+52 55 2891 4410",
        level: "Recurrente",
        levelColor: "#10B981",
        slaHours: 72,
        notes: "Rotulación de sucursales y menús de temporada. Instalaciones solo antes de las 11:00 AM.",
      },
    ],
    team: [
      { name: "Carlos Mendoza", role: "OWNER", department: "Dirección" },
      { name: "Sofía Ramírez", role: "MANAGER", department: "Producción" },
      { name: "Diego Torres", role: "OPERATOR", department: "Diseño y Pre-prensa" },
      { name: "Valeria Cruz", role: "OPERATOR", department: "Impresión y Acabados" },
    ],
    stages: [
      { id: "pb-1", name: "Cotización", color: "#64748B", order: 1, maxHours: 4 },
      { id: "pb-2", name: "Diseño", color: "#8B5CF6", order: 2, maxHours: 12 },
      { id: "pb-3", name: "Aprobación Cliente", color: "#F59E0B", order: 3, maxHours: 24 },
      { id: "pb-4", name: "Pre-prensa", color: "#06B6D4", order: 4, maxHours: 6 },
      { id: "pb-5", name: "Impresión", color: "#3B82F6", order: 5, maxHours: 16 },
      { id: "pb-6", name: "Acabado", color: "#EC4899", order: 6, maxHours: 12 },
      { id: "pb-7", name: "Entrega/Instalación", color: "#10B981", order: 7, maxHours: 8, isFinal: true },
    ],
    templates: [
      {
        id: "tpl-etiqueta-n2",
        name: "Etiqueta Nivel 2",
        description: "Flujo completo desde cotización y diseño hasta acabado.",
        stageIds: ["pb-1", "pb-2", "pb-3", "pb-4", "pb-5", "pb-6"],
      },
      {
        id: "tpl-etiqueta-n1",
        name: "Etiqueta Nivel 1",
        description: "Cliente ya trae arte: inicia directo en aprobación.",
        stageIds: ["pb-3", "pb-4", "pb-5", "pb-6"],
      },
      {
        id: "tpl-rotulacion",
        name: "Rotulación Gran Formato",
        description: "Diseño, aprobación, impresión e instalación en sitio.",
        stageIds: ["pb-2", "pb-3", "pb-5", "pb-6", "pb-7"],
      },
    ],
    processes: [
      {
        id: "p1",
        code: "PB-2025-001",
        title: "10,000 Etiquetas Bolsa 500g Tueste Oscuro",
        clientName: "Café Sierra Alta",
        clientLevel: "VIP Corporativo",
        clientLevelColor: "#F59E0B",
        templateId: "tpl-etiqueta-n2",
        stageId: "pb-5",
        priority: "URGENT",
        assignee: "Valeria Cruz",
        startDate: "03 Dic 2026",
        dueDate: "06 Dic 2026",
        hoursInStage: 5,
        activities: [
          { id: "a1", title: "Calibrar densidad Pantone 7555 C", assignee: "Valeria Cruz", done: true },
          { id: "a2", title: "Imprimir tiraje 10,000 pzas + 3% merma", assignee: "Valeria Cruz", done: false },
        ],
      },
      {
        id: "p2",
        code: "PB-2025-002",
        title: "Empaques Plegadizos Línea Sérum Nocturno",
        clientName: "Laboratorios Botánica Viva",
        clientLevel: "Corporativo",
        clientLevelColor: "#3B82F6",
        templateId: "tpl-etiqueta-n1",
        stageId: "pb-3",
        priority: "HIGH",
        assignee: "Diego Torres",
        startDate: "02 Dic 2026",
        dueDate: "08 Dic 2026",
        hoursInStage: 26,
        activities: [
          { id: "a3", title: "Confirmar visto bueno de arte final", assignee: "Diego Torres", done: false },
        ],
      },
      {
        id: "p3",
        code: "PB-2025-003",
        title: "Rotulación Fachada Sucursal Roma Norte",
        clientName: "Grupo Bistró Urbano",
        clientLevel: "Recurrente",
        clientLevelColor: "#10B981",
        templateId: "tpl-rotulacion",
        stageId: "pb-2",
        priority: "MEDIUM",
        assignee: "Diego Torres",
        startDate: "04 Dic 2026",
        dueDate: "10 Dic 2026",
        hoursInStage: 3,
        activities: [
          { id: "a4", title: "Validar medidas de ventanal principal", assignee: "Diego Torres", done: false },
        ],
      },
      {
        id: "p4",
        code: "PB-2025-004",
        title: "Stickers Promocionales Edición Primavera",
        clientName: "Café Sierra Alta",
        clientLevel: "VIP Corporativo",
        clientLevelColor: "#F59E0B",
        templateId: "tpl-etiqueta-n1",
        stageId: "pb-6",
        priority: "HIGH",
        assignee: "Valeria Cruz",
        startDate: "01 Dic 2026",
        dueDate: "05 Dic 2026",
        hoursInStage: 2,
        activities: [
          { id: "a5", title: "Troquelado en vinil blanco brillante", assignee: "Valeria Cruz", done: true },
        ],
      },
    ],
    messages: [
      {
        id: "m1",
        sender: "Sofía Ramírez",
        role: "Producción",
        processCode: "PB-2025-001",
        content: "Valeria, cliente VIP confirmó recolección mañana a las 16:00. Prioridad máxima.",
        time: "Hace 25 min",
      },
      {
        id: "m2",
        sender: "Valeria Cruz",
        role: "Impresión",
        processCode: "PB-2025-001",
        content: "Recibido, ya llevamos 60% del tiraje impreso. Pasa a corte hoy antes de las 17:00.",
        time: "Hace 12 min",
      },
      {
        id: "m3",
        sender: "Carlos Mendoza",
        role: "Dirección",
        content: "¿Cómo vamos con la aprobación de Botánica Viva? Ya superó las 24h en etapa.",
        time: "Hace 5 min",
      },
    ],
    notifications: [
      {
        id: "n1",
        title: "SLA excedido en PB-2025-002",
        body: "La orden lleva 26h en Aprobación Cliente (límite: 24h).",
        type: "SLA_BREACH",
        read: false,
        time: "Hace 10 min",
      },
      {
        id: "n2",
        title: "Orden urgente asignada: PB-2025-001",
        body: "Café Sierra Alta — 10,000 Etiquetas Bolsa 500g.",
        type: "PROCESS_ASSIGNED",
        read: false,
        time: "Hace 1 h",
      },
    ],
  },
  "multiplex": {
    slug: "multiplex",
    name: "Multiplex",
    industry: "Logística Internacional, Importaciones y Aduanas",
    primaryColor: "#0284C7",
    accentColor: "#0F172A",
    processPlural: "Operaciones de Importación",
    processSingular: "Operación",
    clientLevels: [
      { name: "Importador VIP", color: "#0284C7", slaHours: 12 },
      { name: "Corporativo", color: "#10B981", slaHours: 24 },
      { name: "Recurrente", color: "#F59E0B", slaHours: 48 },
      { name: "Ocasional", color: "#64748B", slaHours: 72 },
    ],
    clients: [
      {
        id: "c-mx-1",
        name: "Industrias del Norte S.A.",
        contactName: "Roberto Garza",
        email: "comercioexterior@industriasnorte.com",
        phone: "+52 81 8340 2210",
        level: "Importador VIP",
        levelColor: "#0284C7",
        slaHours: 12,
        notes: "Importaciones frecuentes FCL desde Asia (FOB/EXW). Requiere alerta 5 días antes de vencimiento de días libres.",
      },
      {
        id: "c-mx-2",
        name: "TechNova Latam",
        contactName: "Elena Morales",
        email: "logistica@technovalatam.com",
        phone: "+52 55 5290 1180",
        level: "Corporativo",
        levelColor: "#10B981",
        slaHours: 24,
        notes: "Carga aérea urgente de componentes electrónicos. Enviar enlace de seguimiento al confirmar guía AWB.",
      },
      {
        id: "c-mx-3",
        name: "BioSalud Corp",
        contactName: "Dr. Javier Ríos",
        email: "importaciones@biosalud.mx",
        phone: "+52 33 3612 9040",
        level: "Importador VIP",
        levelColor: "#0284C7",
        slaHours: 12,
        notes: "Insumos médicos refrigerados (DDP). Validar permisos sanitarios antes de autorizar embarque.",
      },
    ],
    team: [
      { name: "Alejandro Vargas", role: "OWNER", department: "Dirección Logística" },
      { name: "Lucía Herrera", role: "MANAGER", department: "Tráfico e Importaciones" },
      { name: "Fernando Soto", role: "OPERATOR", department: "Despacho Aduanal" },
      { name: "Camila Navarro", role: "OPERATOR", department: "Atención a Clientes y Tracking" },
    ],
    stages: [
      { id: "mx-1", name: "Cotización / Incoterm", color: "#64748B", order: 1, maxHours: 8 },
      { id: "mx-2", name: "Booking / Origen", color: "#8B5CF6", order: 2, maxHours: 48 },
      { id: "mx-3", name: "En Tránsito Intl.", color: "#0284C7", order: 3, maxHours: 240 },
      { id: "mx-4", name: "Arribo Puerto / Aero", color: "#06B6D4", order: 4, maxHours: 24 },
      { id: "mx-5", name: "Revisión Documental", color: "#F59E0B", order: 5, maxHours: 12 },
      { id: "mx-6", name: "Despacho Aduanal", color: "#EA580C", order: 6, maxHours: 24 },
      { id: "mx-7", name: "Liberación / Impuestos", color: "#EC4899", order: 7, maxHours: 12 },
      { id: "mx-8", name: "Entrega Última Milla", color: "#3B82F6", order: 8, maxHours: 24 },
      { id: "mx-9", name: "Cerrada / Entregada", color: "#10B981", order: 9, maxHours: 4, isFinal: true },
    ],
    templates: [
      {
        id: "tpl-mx-mar-fob",
        name: "Importación Marítima FCL (FOB)",
        description: "Control desde puerto de embarque: Booking, tránsito marítimo, aduana y entrega final.",
        stageIds: ["mx-1", "mx-2", "mx-3", "mx-4", "mx-5", "mx-6", "mx-7", "mx-8", "mx-9"],
      },
      {
        id: "tpl-mx-air-exw",
        name: "Importación Aérea Express (EXW)",
        description: "Recolección en fábrica origen, vuelo internacional, aduana express y entrega urgente.",
        stageIds: ["mx-1", "mx-2", "mx-3", "mx-4", "mx-6", "mx-8", "mx-9"],
      },
      {
        id: "tpl-mx-ddp",
        name: "Servicio Integral Llave en Mano (DDP)",
        description: "Operación puerta a puerta con flete, seguro, aduana y liquidación total de impuestos.",
        stageIds: ["mx-1", "mx-2", "mx-3", "mx-4", "mx-5", "mx-6", "mx-7", "mx-8", "mx-9"],
      },
      {
        id: "tpl-mx-aduana-cif",
        name: "Solo Despacho Aduanal (CIF)",
        description: "Cliente contrata flete; Multiplex gestiona revalidación, clasificación, aduana y liberación.",
        stageIds: ["mx-4", "mx-5", "mx-6", "mx-7", "mx-9"],
      },
    ],
    processes: [
      {
        id: "mxp-1",
        code: "IMP-2026-041",
        title: "Maquinaria CNC Industrial",
        clientName: "Industrias del Norte S.A.",
        clientLevel: "Importador VIP",
        clientLevelColor: "#0284C7",
        templateId: "tpl-mx-mar-fob",
        stageId: "mx-6",
        priority: "URGENT",
        assignee: "Fernando Soto",
        originPort: "Shanghái, CN",
        destinationPort: "Manzanillo, MX",
        incoterm: "FOB",
        documents: [
          { id: "doc-1", name: "Bill_of_Lading_MSCU4829104.pdf", visibleToClient: true, uploadedAt: "18 Dic 2026" },
          { id: "doc-2", name: "Factura_Comercial_CNC.pdf", visibleToClient: true, uploadedAt: "19 Dic 2026" },
          { id: "doc-3", name: "Proforma_Impuestos_Interna.pdf", visibleToClient: false, uploadedAt: "27 Dic 2026" },
        ],
        startDate: "12 Dic 2026",
        dueDate: "04 Ene 2027",
        hoursInStage: 18,
        activities: [
          { id: "mxa-1", title: "Validar Bill of Lading (BL) y Factura Comercial", assignee: "Lucía Herrera", done: true },
          { id: "mxa-2", title: "Confirmar clasificación arancelaria y proforma de impuestos", assignee: "Fernando Soto", done: true },
          { id: "mxa-3", title: "Recibir comprobante de pago de impuestos del cliente", assignee: "Camila Navarro", done: false },
        ],
      },
      {
        id: "mxp-2",
        code: "IMP-2026-044",
        title: "Componentes Electrónicos",
        clientName: "TechNova Latam",
        clientLevel: "Corporativo",
        clientLevelColor: "#10B981",
        templateId: "tpl-mx-air-exw",
        stageId: "mx-3",
        priority: "HIGH",
        assignee: "Lucía Herrera",
        originPort: "Shenzhen, CN",
        destinationPort: "AICM, MX",
        incoterm: "EXW",
        documents: [
          { id: "doc-4", name: "Guia_AWB_020-88412.pdf", visibleToClient: true, uploadedAt: "26 Dic 2026" },
          { id: "doc-5", name: "Packing_List_TechNova.pdf", visibleToClient: true, uploadedAt: "26 Dic 2026" },
        ],
        startDate: "26 Dic 2026",
        dueDate: "30 Dic 2026",
        hoursInStage: 14,
        activities: [
          { id: "mxa-4", title: "Recolección en planta origen confirmada", assignee: "Lucía Herrera", done: true },
          { id: "mxa-5", title: "Enviar link de seguimiento con AWB al cliente", assignee: "Camila Navarro", done: true },
        ],
      },
      {
        id: "mxp-3",
        code: "IMP-2026-046",
        title: "Insumos Médicos Refrigerados",
        clientName: "BioSalud Corp",
        clientLevel: "Importador VIP",
        clientLevelColor: "#0284C7",
        templateId: "tpl-mx-ddp",
        stageId: "mx-2",
        priority: "HIGH",
        assignee: "Alejandro Vargas",
        originPort: "Frankfurt, DE",
        destinationPort: "Guadalajara, MX",
        incoterm: "DDP",
        documents: [
          { id: "doc-6", name: "Permiso_Sanitario_COFEPRIS.pdf", visibleToClient: true, uploadedAt: "28 Dic 2026" },
        ],
        startDate: "28 Dic 2026",
        dueDate: "08 Ene 2027",
        hoursInStage: 6,
        activities: [
          { id: "mxa-6", title: "Validar permiso sanitario previo al embarque", assignee: "Fernando Soto", done: true },
          { id: "mxa-7", title: "Confirmar booking con contenedor refrigerado", assignee: "Alejandro Vargas", done: false },
        ],
      },
    ],
    messages: [
      {
        id: "mxm-1",
        sender: "Fernando Soto",
        role: "Despacho Aduanal",
        processCode: "IMP-2026-041",
        content: "Proforma de impuestos lista. Quedan 3 días libres de demora en Manzanillo, urge pago del cliente.",
        time: "Hace 15 min",
      },
      {
        id: "mxm-2",
        sender: "Camila Navarro",
        role: "Tracking",
        processCode: "IMP-2026-041",
        content: "Ya compartí el enlace actualizado con Industrias del Norte; confirman transferencia hoy antes de las 14:00.",
        time: "Hace 6 min",
      },
    ],
    notifications: [
      {
        id: "mxn-1",
        title: "Alerta de Días Libres: IMP-2026-041",
        body: "Restan 3 días libres de demora en puerto para contenedor MSCU4829104.",
        type: "SLA_BREACH",
        read: false,
        time: "Hace 15 min",
      },
      {
        id: "mxn-2",
        title: "Nueva operación DDP creada: IMP-2026-046",
        body: "BioSalud Corp — Insumos Médicos Refrigerados (Frankfurt → GDL).",
        type: "PROCESS_ASSIGNED",
        read: false,
        time: "Hace 1 h",
      },
    ],
  },
  "acme-logistics": {
    slug: "acme-logistics",
    name: "Acme Logistics",
    industry: "Logística y Distribución Empresarial",
    primaryColor: "#2563EB",
    accentColor: "#0F172A",
    processPlural: "Envíos Activos",
    processSingular: "Envío",
    clientLevels: [
      { name: "Enterprise", color: "#2563EB", slaHours: 24 },
      { name: "Standard", color: "#64748B", slaHours: 72 },
    ],
    clients: [
      {
        id: "c-ac-1",
        name: "Northstar Retail Corp",
        contactName: "Jordan Lee",
        email: "jlee@northstar.com",
        phone: "+1 212 555 0194",
        level: "Enterprise",
        levelColor: "#2563EB",
        slaHours: 24,
        notes: "Requires GPS tracking link and customs manifest 24h before arrival.",
      },
    ],
    team: [
      { name: "Alex Rivera", role: "OWNER", department: "Operations" },
      { name: "Jordan Lee", role: "OPERATOR", department: "Dispatch" },
    ],
    stages: [
      { id: "ac-1", name: "Recepción", color: "#64748B", order: 1, maxHours: 4 },
      { id: "ac-2", name: "Picking Almacén", color: "#3B82F6", order: 2, maxHours: 8 },
      { id: "ac-3", name: "En Tránsito", color: "#F59E0B", order: 3, maxHours: 48 },
      { id: "ac-4", name: "Entregado", color: "#10B981", order: 4, maxHours: 4, isFinal: true },
    ],
    templates: [
      {
        id: "tpl-acme-std",
        name: "Despacho Estándar",
        description: "Flujo completo de logística.",
        stageIds: ["ac-1", "ac-2", "ac-3", "ac-4"],
      },
    ],
    processes: [
      {
        id: "ap1",
        code: "ACM-2025-001",
        title: "Inventario Paletizado Q2 — Hub Norte",
        clientName: "Northstar Retail Corp",
        clientLevel: "Enterprise",
        clientLevelColor: "#2563EB",
        templateId: "tpl-acme-std",
        stageId: "ac-3",
        priority: "HIGH",
        assignee: "Alex Rivera",
        startDate: "03 Dic 2026",
        dueDate: "07 Dic 2026",
        hoursInStage: 6,
        activities: [
          { id: "aa1", title: "Confirmar guía aduanal y GPS", assignee: "Alex Rivera", done: true },
        ],
      },
    ],
    messages: [
      {
        id: "am1",
        sender: "Alex Rivera",
        role: "Operations",
        processCode: "ACM-2025-001",
        content: "Unidad en ruta sin retrasos, ETA confirmado.",
        time: "Hace 18 min",
      },
    ],
    notifications: [
      {
        id: "an1",
        title: "ACM-2025-001 pasó a En Tránsito",
        body: "Despacho completado desde almacén central.",
        type: "STAGE_CHANGED",
        read: false,
        time: "Hace 2 h",
      },
    ],
  },
};
