# Guía Rápida: Publicar OpsFlow Gratis en Vercel + Neon con tu dominio Mutiplex

Esta guía te permite publicar **OpsFlow** en producción con **\$0/mes**, HTTPS automático y tu dominio de **mutiplex**.

---

## Paso 1: Crear tu Base de Datos PostgreSQL gratis (Neon)
1. Entra a https://neon.tech y crea una cuenta gratis (puedes entrar con Google o GitHub).
2. Haz clic en **New Project** → ponle de nombre `opsflow` → clic en **Create Project**.
3. Copia la cadena de conexión que aparece (**Connection string**), se ve así:
   `postgresql://neondb_owner:...@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require`
4. Guárdala: esa será tu variable `DATABASE_URL`.

---

## Paso 2: Subir el código a GitHub
1. Entra a https://github.com y crea un repositorio privado nuevo llamado `opsflow-saas`.
2. Desde tu carpeta `opsflow-saas` (o pídemelo aquí en el chat y yo ejecuto los comandos por ti):
   ```bash
   git init
   git add .
   git commit -m "Initial OpsFlow multi-tenant SaaS"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/opsflow-saas.git
   git push -u origin main
   ```

---

## Paso 3: Publicar en Vercel (Gratis)
1. Entra a https://vercel.com e inicia sesión con tu cuenta de GitHub.
2. Haz clic en **Add New → Project** y selecciona tu repositorio `opsflow-saas`.
3. En **Environment Variables**, agrega estas 3 variables:
   * `DATABASE_URL` = *(la cadena de Neon del Paso 1)*
   * `SESSION_SECRET` = *(cualquier frase larga secreta de 32+ caracteres)*
   * `NEXT_PUBLIC_APP_URL` = `https://app.mutiplex.com` *(o el subdominio que elijas)*
4. Haz clic en **Deploy**. En ~2 minutos tendrás tu app en vivo.

---

## Paso 4: Conectar tu dominio de Mutiplex
1. Dentro de tu proyecto en Vercel, ve a **Settings → Domains**.
2. Escribe el subdominio que quieras usar (por ejemplo `app.mutiplex.com` o `procesos.mutiplex.com`) y haz clic en **Add**.
3. Vercel te mostrará un registro **CNAME** (ej. `cname.vercel-dns.com`).
4. Entra al panel donde compraste tu dominio de **mutiplex** (DNS), crea ese registro **CNAME** y en pocos minutos Vercel activará el HTTPS automáticamente.

---

## Paso 5: Cargar tablas iniciales y Print Bee en Neon
Una vez que tengas `DATABASE_URL` en tu archivo `.env` local (o desde la terminal):
```bash
npx prisma db push
npm run db:seed
```
¡Listo! Ya podrás entrar a:
* **Superadministrador (solo tú):** `https://app.mutiplex.com/superadmin`
* **Print Bee (privado):** `https://app.mutiplex.com/t/print-bee`
