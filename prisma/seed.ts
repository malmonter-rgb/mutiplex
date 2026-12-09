import {
  PrismaClient,
  Role,
  ProcessStatus,
  ProcessPriority,
  ActivityStatus,
  NotificationType,
  ReportType,
} from "@prisma/client";
import { scryptSync, randomBytes } from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Seeding OpsFlow multi-tenant database...");

  const defaultPasswordHash = hashPassword("OpsFlow2025!");

  // ==========================================================================
  // TENANT 1: PRINT BEE
  // ==========================================================================
  const printBee = await prisma.tenant.upsert({
    where: { slug: "print-bee" },
    update: {},
    create: {
      slug: "print-bee",
      name: "Print Bee",
      logoUrl: "/logos/print-bee.svg",
      primaryColor: "#F59E0B",
      accentColor: "#1F2937",
      timezone: "America/Mexico_City",
      reportSchedule: "0 18 * * 1-5",
      settings: {
        terminology: {
          processSingular: "Orden de Producción",
          processPlural: "Órdenes de Producción",
          clientSingular: "Cliente",
          stageSingular: "Etapa",
        },
        codePrefix: "PB",
      },
    },
  });

  const [carlos, sofia, diego, valeria] = await Promise.all([
    prisma.user.upsert({
      where: { email: "carlos@printbee.com" },
      update: {},
      create: {
        email: "carlos@printbee.com",
        passwordHash: defaultPasswordHash,
        name: "Carlos Mendoza",
        isSuperAdmin: true,
      },
    }),
    prisma.user.upsert({
      where: { email: "sofia@printbee.com" },
      update: {},
      create: {
        email: "sofia@printbee.com",
        passwordHash: defaultPasswordHash,
        name: "Sofía Ramírez",
      },
    }),
    prisma.user.upsert({
      where: { email: "diego@printbee.com" },
      update: {},
      create: {
        email: "diego@printbee.com",
        passwordHash: defaultPasswordHash,
        name: "Diego Torres",
      },
    }),
    prisma.user.upsert({
      where: { email: "valeria@printbee.com" },
      update: {},
      create: {
        email: "valeria@printbee.com",
        passwordHash: defaultPasswordHash,
        name: "Valeria Cruz",
      },
    }),
  ]);

  await Promise.all([
    prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: printBee.id, userId: carlos.id } },
      update: {},
      create: { tenantId: printBee.id, userId: carlos.id, role: Role.OWNER, department: "Dirección" },
    }),
    prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: printBee.id, userId: sofia.id } },
      update: {},
      create: { tenantId: printBee.id, userId: sofia.id, role: Role.MANAGER, department: "Producción" },
    }),
    prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: printBee.id, userId: diego.id } },
      update: {},
      create: { tenantId: printBee.id, userId: diego.id, role: Role.OPERATOR, department: "Diseño y Pre-prensa" },
    }),
    prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: printBee.id, userId: valeria.id } },
      update: {},
      create: { tenantId: printBee.id, userId: valeria.id, role: Role.OPERATOR, department: "Impresión y Acabados" },
    }),
  ]);

  const [lvlVip, lvlCorp, lvlRecurrente] = await Promise.all([
    prisma.clientLevel.upsert({
      where: { tenantId_name: { tenantId: printBee.id, name: "VIP Corporativo" } },
      update: {},
      create: { tenantId: printBee.id, name: "VIP Corporativo", color: "#F59E0B", priority: 4, slaHours: 24 },
    }),
    prisma.clientLevel.upsert({
      where: { tenantId_name: { tenantId: printBee.id, name: "Corporativo" } },
      update: {},
      create: { tenantId: printBee.id, name: "Corporativo", color: "#3B82F6", priority: 3, slaHours: 48 },
    }),
    prisma.clientLevel.upsert({
      where: { tenantId_name: { tenantId: printBee.id, name: "Recurrente" } },
      update: {},
      create: { tenantId: printBee.id, name: "Recurrente", color: "#10B981", priority: 2, slaHours: 72 },
    }),
    prisma.clientLevel.upsert({
      where: { tenantId_name: { tenantId: printBee.id, name: "Estándar" } },
      update: {},
      create: { tenantId: printBee.id, name: "Estándar", color: "#6B7280", priority: 1, slaHours: 96 },
    }),
  ]);

  const existingClients = await prisma.client.findMany({ where: { tenantId: printBee.id } });
  const clientCafe =
    existingClients.find((c) => c.name === "Café Sierra Alta") ??
    (await prisma.client.create({
      data: {
        tenantId: printBee.id,
        name: "Café Sierra Alta",
        contactName: "Mariana López",
        email: "compras@cafesierraalta.mx",
        phone: "+52 55 4120 8890",
        levelId: lvlVip.id,
        notes: "Requiere pruebas de color Pantone antes de tirar tirajes largos.",
      },
    }));

  const clientBotanica =
    existingClients.find((c) => c.name === "Laboratorios Botánica Viva") ??
    (await prisma.client.create({
      data: {
        tenantId: printBee.id,
        name: "Laboratorios Botánica Viva",
        contactName: "Ricardo Fuentes",
        email: "rfuentes@botanicaviva.com",
        phone: "+52 55 3390 1204",
        levelId: lvlCorp.id,
        notes: "Etiquetas resistentes a humedad y aceites esenciales.",
      },
    }));

  const clientBistro =
    existingClients.find((c) => c.name === "Grupo Bistró Urbano") ??
    (await prisma.client.create({
      data: {
        tenantId: printBee.id,
        name: "Grupo Bistró Urbano",
        contactName: "Andrea Salinas",
        email: "marketing@bistrourbano.mx",
        phone: "+52 55 2891 4410",
        levelId: lvlRecurrente.id,
        notes: "Rotulación de sucursales y menús de temporada.",
      },
    }));

  const tplEtiquetas = await prisma.processTemplate.upsert({
    where: { tenantId_name: { tenantId: printBee.id, name: "Etiquetas y Empaques" } },
    update: {},
    create: {
      tenantId: printBee.id,
      name: "Etiquetas y Empaques",
      description: "Flujo completo para etiquetas adhesivas, cajas plegadizas y empaques personalizados.",
      isDefault: true,
    },
  });

  const tplRotulacion = await prisma.processTemplate.upsert({
    where: { tenantId_name: { tenantId: printBee.id, name: "Rotulación y Gran Formato" } },
    update: {},
    create: {
      tenantId: printBee.id,
      name: "Rotulación y Gran Formato",
      description: "Viniles, lonas, señalética y montaje en sitio.",
      isDefault: false,
    },
  });

  const stageDefs = [
    { name: "Cotización", color: "#64748B", order: 1, maxHours: 4, isFinal: false },
    { name: "Diseño", color: "#8B5CF6", order: 2, maxHours: 12, isFinal: false },
    { name: "Aprobación Cliente", color: "#F59E0B", order: 3, maxHours: 24, isFinal: false },
    { name: "Pre-prensa", color: "#06B6D4", order: 4, maxHours: 6, isFinal: false },
    { name: "Impresión", color: "#3B82F6", order: 5, maxHours: 16, isFinal: false },
    { name: "Acabados/Corte", color: "#EC4899", order: 6, maxHours: 12, isFinal: false },
    { name: "Entrega/Instalación", color: "#10B981", order: 7, maxHours: 8, isFinal: true },
  ];

  const etiqStages = await Promise.all(
    stageDefs.map((s) =>
      prisma.stage.upsert({
        where: { tenantId_templateId_order: { tenantId: printBee.id, templateId: tplEtiquetas.id, order: s.order } },
        update: {},
        create: { tenantId: printBee.id, templateId: tplEtiquetas.id, ...s },
      })
    )
  );

  const rotStages = await Promise.all(
    stageDefs.map((s) =>
      prisma.stage.upsert({
        where: { tenantId_templateId_order: { tenantId: printBee.id, templateId: tplRotulacion.id, order: s.order } },
        update: {},
        create: { tenantId: printBee.id, templateId: tplRotulacion.id, ...s },
      })
    )
  );

  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000);
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 24 * 3600 * 1000);

  const proc1 = await prisma.process.upsert({
    where: { tenantId_code: { tenantId: printBee.id, code: "PB-2025-001" } },
    update: {},
    create: {
      tenantId: printBee.id,
      code: "PB-2025-001",
      title: "10,000 Etiquetas Bolsa 500g Tueste Oscuro",
      description: "Papel couché mate con barniz UV a registro y suaje especial.",
      clientId: clientCafe.id,
      templateId: tplEtiquetas.id,
      currentStageId: etiqStages[4].id,
      priority: ProcessPriority.URGENT,
      status: ProcessStatus.IN_PROGRESS,
      dueDate: daysFromNow(2),
      assignedToId: valeria.id,
      createdById: sofia.id,
      stageEnteredAt: hoursAgo(5),
    },
  });

  const proc2 = await prisma.process.upsert({
    where: { tenantId_code: { tenantId: printBee.id, code: "PB-2025-002" } },
    update: {},
    create: {
      tenantId: printBee.id,
      code: "PB-2025-002",
      title: "Empaques Plegadizos Línea Sérum Nocturno",
      description: "Cartulina sulfatada 18pts, hot stamping dorado.",
      clientId: clientBotanica.id,
      templateId: tplEtiquetas.id,
      currentStageId: etiqStages[2].id,
      priority: ProcessPriority.HIGH,
      status: ProcessStatus.BLOCKED,
      dueDate: daysFromNow(4),
      assignedToId: diego.id,
      createdById: sofia.id,
      stageEnteredAt: hoursAgo(26),
    },
  });

  const proc3 = await prisma.process.upsert({
    where: { tenantId_code: { tenantId: printBee.id, code: "PB-2025-003" } },
    update: {},
    create: {
      tenantId: printBee.id,
      code: "PB-2025-003",
      title: "Rotulación Fachada Sucursal Roma Norte",
      description: "Vinil microperforado + letras corpóreas acrílico 6mm.",
      clientId: clientBistro.id,
      templateId: tplRotulacion.id,
      currentStageId: rotStages[1].id,
      priority: ProcessPriority.MEDIUM,
      status: ProcessStatus.IN_PROGRESS,
      dueDate: daysFromNow(6),
      assignedToId: diego.id,
      createdById: carlos.id,
      stageEnteredAt: hoursAgo(3),
    },
  });

  await prisma.process.upsert({
    where: { tenantId_code: { tenantId: printBee.id, code: "PB-2025-004" } },
    update: {},
    create: {
      tenantId: printBee.id,
      code: "PB-2025-004",
      title: "Stickers Promocionales Edición Primavera",
      description: "5,000 stickers troquelados en vinil blanco brillante.",
      clientId: clientCafe.id,
      templateId: tplEtiquetas.id,
      currentStageId: etiqStages[5].id,
      priority: ProcessPriority.HIGH,
      status: ProcessStatus.IN_PROGRESS,
      dueDate: daysFromNow(1),
      assignedToId: valeria.id,
      createdById: sofia.id,
      stageEnteredAt: hoursAgo(2),
    },
  });

  if ((await prisma.activity.count({ where: { tenantId: printBee.id } })) === 0) {
    await prisma.activity.createMany({
      data: [
        { tenantId: printBee.id, processId: proc1.id, title: "Calibrar densidad de negro y Pantone 7555 C", assignedToId: valeria.id, status: ActivityStatus.DONE, completedAt: hoursAgo(4) },
        { tenantId: printBee.id, processId: proc1.id, title: "Imprimir tiraje completo (10,000 pzas) + 3% merma", assignedToId: valeria.id, status: ActivityStatus.IN_PROGRESS, dueDate: daysFromNow(1) },
        { tenantId: printBee.id, processId: proc2.id, title: "Confirmar visto bueno de arte final con Ricardo", assignedToId: diego.id, status: ActivityStatus.PENDING, dueDate: now },
        { tenantId: printBee.id, processId: proc3.id, title: "Validar medidas de ventanal principal", assignedToId: diego.id, status: ActivityStatus.IN_PROGRESS, dueDate: daysFromNow(2) },
      ],
    });
  }

  if ((await prisma.message.count({ where: { tenantId: printBee.id } })) === 0) {
    await prisma.message.createMany({
      data: [
        { tenantId: printBee.id, processId: proc1.id, senderId: sofia.id, content: "Valeria, cliente VIP confirmó recolección mañana a las 16:00. Prioridad máxima." },
        { tenantId: printBee.id, processId: proc1.id, senderId: valeria.id, content: "Recibido, ya llevamos 60% del tiraje impreso. Pasa a corte hoy antes de las 17:00." },
        { tenantId: printBee.id, senderId: carlos.id, recipientId: sofia.id, content: "¿Cómo vamos con la aprobación de Botánica Viva? Ya superó las 24h en etapa." },
      ],
    });
  }

  if ((await prisma.notification.count({ where: { tenantId: printBee.id } })) === 0) {
    await prisma.notification.createMany({
      data: [
        { tenantId: printBee.id, userId: sofia.id, type: NotificationType.SLA_BREACH, title: "SLA excedido en PB-2025-002", body: "La orden lleva más de 24h en Aprobación Cliente.", processId: proc2.id, read: false },
        { tenantId: printBee.id, userId: valeria.id, type: NotificationType.PROCESS_ASSIGNED, title: "Orden urgente asignada: PB-2025-001", body: "Café Sierra Alta — 10,000 Etiquetas Bolsa 500g.", processId: proc1.id, read: true },
      ],
    });
  }

  if ((await prisma.reportLog.count({ where: { tenantId: printBee.id } })) === 0) {
    await prisma.reportLog.create({
      data: {
        tenantId: printBee.id,
        type: ReportType.DAILY,
        periodStart: hoursAgo(24),
        periodEnd: now,
        summaryJson: { activeProcesses: 4, completedToday: 2, slaBreaches: 1, bottleneckStage: "Aprobación Cliente" },
      },
    });
  }

  // ==========================================================================
  // TENANT 2: ACME LOGISTICS (Multi-Tenant Isolation Verification)
  // ==========================================================================
  const acme = await prisma.tenant.upsert({
    where: { slug: "acme-logistics" },
    update: {},
    create: {
      slug: "acme-logistics",
      name: "Acme Logistics",
      logoUrl: "/logos/acme-logistics.svg",
      primaryColor: "#2563EB",
      accentColor: "#0F172A",
      timezone: "America/New_York",
      reportSchedule: "0 17 * * 1-5",
      settings: {
        terminology: { processSingular: "Shipment", processPlural: "Shipments", clientSingular: "Account", stageSingular: "Milestone" },
        codePrefix: "ACM",
      },
    },
  });

  const acmeOwner = await prisma.user.upsert({
    where: { email: "alex@acmelogistics.com" },
    update: {},
    create: { email: "alex@acmelogistics.com", passwordHash: defaultPasswordHash, name: "Alex Rivera" },
  });

  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: acme.id, userId: acmeOwner.id } },
    update: {},
    create: { tenantId: acme.id, userId: acmeOwner.id, role: Role.OWNER, department: "Operations" },
  });

  const acmeLevel = await prisma.clientLevel.upsert({
    where: { tenantId_name: { tenantId: acme.id, name: "Enterprise" } },
    update: {},
    create: { tenantId: acme.id, name: "Enterprise", color: "#2563EB", priority: 3, slaHours: 24 },
  });

  const acmeClient =
    (await prisma.client.findFirst({ where: { tenantId: acme.id, name: "Northstar Retail Corp" } })) ??
    (await prisma.client.create({
      data: { tenantId: acme.id, name: "Northstar Retail Corp", contactName: "Jordan Lee", email: "jlee@northstar.com", levelId: acmeLevel.id },
    }));

  const acmeTemplate = await prisma.processTemplate.upsert({
    where: { tenantId_name: { tenantId: acme.id, name: "Freight Dispatch" } },
    update: {},
    create: { tenantId: acme.id, name: "Freight Dispatch", description: "Standard end-to-end freight fulfillment.", isDefault: true },
  });

  const acmeStageDefs = [
    { name: "Order Intake", color: "#64748B", order: 1, maxHours: 4, isFinal: false },
    { name: "Warehouse Picking", color: "#3B82F6", order: 2, maxHours: 8, isFinal: false },
    { name: "In Transit", color: "#F59E0B", order: 3, maxHours: 48, isFinal: false },
    { name: "Delivered", color: "#10B981", order: 4, maxHours: 4, isFinal: true },
  ];

  const acmeStages = await Promise.all(
    acmeStageDefs.map((s) =>
      prisma.stage.upsert({
        where: { tenantId_templateId_order: { tenantId: acme.id, templateId: acmeTemplate.id, order: s.order } },
        update: {},
        create: { tenantId: acme.id, templateId: acmeTemplate.id, ...s },
      })
    )
  );

  await prisma.process.upsert({
    where: { tenantId_code: { tenantId: acme.id, code: "ACM-2025-001" } },
    update: {},
    create: {
      tenantId: acme.id,
      code: "ACM-2025-001",
      title: "Palletized Q2 Inventory — Newark Hub",
      clientId: acmeClient.id,
      templateId: acmeTemplate.id,
      currentStageId: acmeStages[2].id,
      priority: ProcessPriority.HIGH,
      status: ProcessStatus.IN_PROGRESS,
      dueDate: daysFromNow(3),
      assignedToId: acmeOwner.id,
      createdById: acmeOwner.id,
      stageEnteredAt: hoursAgo(6),
    },
  });

  console.log("Seed completed successfully: Print Bee + Acme Logistics.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
