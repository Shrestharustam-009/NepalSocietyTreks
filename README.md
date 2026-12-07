# Nepal Society Treks — Himalayan Expeditions & Trekking Platform

Production web platform for **Nepal Society Treks** (Kathmandu, Nepal), built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Prisma + PostgreSQL**, and **Three.js**.

---

## Key Capabilities

- **Responsive Storefront (`Mobile 375px+` to Desktop)**: Adaptive hero search, mega-menus (`Trekking Regions`, `Activities`, `Company`, `Travel Info`), interactive elevation profiles, 7-day mountain weather forecasts, and drawer mobile navigation.
- **Multi-Currency Pricing & Booking Engine**: Configure per-trip NPR, USD, EUR, or combined (`ALL`) pricing, `Standard` / `Starting From` / `Hide Price` modes, WhatsApp **Trip Enquiry** / **Book Now**, inline **Enquire via Email**, and configurable **Expert Advice** advisor photos.
- **Multi-Language Support (`EN`, `FR`, `NE`, `ZH`)**: Visitor header switcher plus admin-controlled default public language (`English`, `Français`, `नेपाली`, `中文`).
- **Full Admin Command Portal (`/admin`)**: RBAC auth + TOTP 2FA, Homepage Studio, Countries/Regions/Categories Taxonomy, Trips & Departures Editor, Blog, Company & Travel Info CMS, SEO & Sitemap settings, and CRM/Inquiries.
- **Hostinger VPS Production Ready**: Includes `/api/health` database check, strict CSP headers, PM2 (`ecosystem.config.cjs`), Nginx config (`deploy/nginx.conf.example`), and [DEPLOY_HOSTINGER_VPS.md](./DEPLOY_HOSTINGER_VPS.md).

---

## Local Development

```bash
git clone https://github.com/Shrestharustam-009/NepalSocietyTreks.git
cd NepalSocietyTreks

npm install
cp env.example .env
# Update DATABASE_URL, ADMIN_SESSION_SECRET, AUTH_ENCRYPTION_KEY in .env

npx prisma db push
npm run db:seed
npm run dev
```

Useful scripts:

```bash
npm run typecheck    # Run TypeScript check
npm run lint         # Run ESLint
npm run build        # Build production bundle
npm run start:vps    # Run production server bound to 127.0.0.1:3000
```

---

## Production Deployment (Hostinger VPS)

Follow the complete Ubuntu + PostgreSQL + PM2 + Nginx setup guide in [DEPLOY_HOSTINGER_VPS.md](./DEPLOY_HOSTINGER_VPS.md).
