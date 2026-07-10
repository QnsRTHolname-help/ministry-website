# Jesus The Living Word Ministry Platform

Premium Next.js ministry platform with a protected admin dashboard, PostgreSQL (Neon) CMS data, retreat management, editable site settings, contact inbox, SEO controls, uploads, and animated responsive UI.

## Tech Stack

- **Framework:** Next.js (App Router)
- **Database:** PostgreSQL via [Neon](https://neon.tech) with Prisma ORM
- **Auth:** JWT-based admin authentication
- **Styling:** Tailwind CSS
- **Deployment:** Vercel (recommended)

## Local Setup

```powershell
cd "C:\Users\qnsrt\OneDrive\Documents\New project"
npm install
copy .env.example .env.local
npm run seed
npm run dev
```

Open `http://localhost:3000`.

## Required Environment Variables

Set these in `.env.local` locally **and** in Vercel (see deployment section below):

```env
DATABASE_URL=postgresql://user:password@host:5432/ministry?sslmode=require
JWT_SECRET=replace-with-a-long-random-secret
ADMIN_EMAIL=admin@ministry.local
ADMIN_PASSWORD=ChangeMe123!
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Optional contact delivery:

```env
ADMIN_NOTIFICATION_EMAIL=
RESEND_API_KEY=
EMAIL_FROM=Aurora Ministry <onboarding@resend.dev>
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
ADMIN_WHATSAPP_TO=
```

## Admin

Seed creates the first admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

Admin routes:

- `/admin/login`
- `/admin/dashboard`
- `/admin/notifications`
- `/admin/retreats`
- `/admin/settings`
- `/admin/users`

Use `/admin/users` to create more admin accounts with email and password. Passwords are hashed with bcrypt before being stored in PostgreSQL.

## Contact Inbox

Contact messages are saved to PostgreSQL via Prisma. The dashboard inbox supports unread/read, archive, delete, search, reply history, admin toast notifications, optional browser notifications, optional Resend email, optional Twilio WhatsApp, spam honeypot, rate limiting, and a simple CAPTCHA check.

## Deploying to Vercel

### 1. Push to GitHub

```powershell
git add .
git commit -m "Your commit message"
git push origin main
```

### 2. Import Project on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with your GitHub account.
2. Click **Add New → Project**.
3. Import your `Jesus-The-Living-Word-Ministry-` repository.
4. The **Framework Preset** should auto-detect **Next.js**. Leave it as-is.
5. Click **Deploy** — it will fail on first deploy because environment variables are missing. That's expected.

### 3. Add Environment Variables on Vercel

After the initial (failed) deploy:

1. In your Vercel project dashboard, go to **Settings → Environment Variables**.
2. Add the following variables. Use the same values you have in your `.env.local` but update `NEXT_PUBLIC_SITE_URL` to your production domain:

| Name | Value | Environments |
|------|-------|-------------|
| `DATABASE_URL` | Your Neon PostgreSQL connection string (e.g. `postgresql://user:password@ep-your-project.us-east-1.aws.neon.tech/neondb?sslmode=require`) | Production, Preview, Development |
| `JWT_SECRET` | A long random string (generate via `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) | Production, Preview, Development |
| `ADMIN_EMAIL` | Admin login email (e.g. `admin@ministry.local`) | Production, Preview, Development |
| `ADMIN_PASSWORD` | Admin login password (e.g. `ChangeMe123!`) | Production, Preview, Development |
| `NEXT_PUBLIC_SITE_URL` | **Production:** `https://your-domain.vercel.app` (or your custom domain) — **Preview:** `https://preview-domain.vercel.app` — **Development:** `http://localhost:3000` | Varies by environment (use separate values per environment) |

   > **Tip:** You can set different values per environment. Click the "Add" button and select which environments (Production, Preview, Development) each variable applies to.

3. Click **Save**.
4. Go to **Deployments**, find your latest deployment, and click **Redeploy** (or make a new commit to trigger a fresh build).

### 4. Run Seed Script on Production

After a successful deploy, you need to seed the database with the admin user:

```powershell
# Run locally pointing to your production DATABASE_URL.
# Temporarily update your .env.local with the production DATABASE_URL (from Vercel dashboard or Neon console), then:
npm run seed
```

> **Important:** The `npm run seed` script reads from `.env.local` (per `package.json`). After seeding, restore your `.env.local` back to your local development DATABASE_URL.

Alternatively, use the **Vercel CLI**:

```bash
# Install the Vercel CLI if you haven't already
npm i -g vercel

# Pull production env vars to a temp file
vercel env pull .env.production

# Extract DATABASE_URL and run seed
DATABASE_URL=$(grep DATABASE_URL .env.production | cut -d '=' -f2-) npm run seed

# Clean up
rm .env.production
```

### 5. (Optional) Custom Domain

1. In Vercel project **Settings → Domains**, add your custom domain.
2. Update your DNS records (CNAME or A records) as instructed by Vercel.
3. Update `NEXT_PUBLIC_SITE_URL` in Vercel environment variables to your custom domain.
4. Update the `NEXT_PUBLIC_SITE_URL` in your `.env.example` and `.env.local` for reference.

## Build Locally

```powershell
npm run build
npm run start
```
