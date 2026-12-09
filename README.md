# OpsFlow SaaS — Plataforma Multiempresa de Control de Procesos

Plataforma **multi-tenant y marca blanca** donde cada empresa opera como una aplicación independiente (`/t/[slug]`) con su propia marca, niveles de cliente, etapas de proceso, usuarios, mensajería interna, alertas SLA y reportes diarios/semanales.

Incluye **Print Bee** (`/t/print-bee`) y **Acme Logistics** (`/t/acme-logistics`) preconfigurados.

## Desarrollo Local

```bash
cd opsflow-saas
npm install
npx prisma generate
npm run dev
```

Abre `http://localhost:3000` en tu navegador (PC o móvil).

## Despliegue en VPS con Docker

```bash
cp .env.example .env
# Edita .env con tus credenciales de producción
docker compose up -d --build
docker compose exec app npx prisma db push
docker compose exec app npm run db:seed
```
