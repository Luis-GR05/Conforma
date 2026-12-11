Conforma (carpeta Chequeo): landing + escáner gratis cumplimiento digital pymes ES: accesibilidad EAA/Ley 11/2023, IA AI Act art.50, RGPD/LSSI cookies, Verifactu.
monorepo pnpm: apps/web (Next 15, landing+API+panel) | apps/worker (Node20 Playwright+axe-core, sondea claim_next_scan, Docker/fly.toml) | packages/core (tipos, normas, precios, reglas, puntuación, zod) | supabase/migrations (RLS)
stack: Next15, React, Tailwind4, motion, phosphor icons, Supabase, zod, Stripe, Resend, Turnstile; tests vitest + playwright e2e
cmd: pnpm i; cp .env.example apps/web/.env.local; pnpm dev | supabase start && supabase db reset | pnpm --filter @conforma/worker dev
env: NEXT_PUBLIC_SITE_URL CONTACT_EMAIL LEGAL_* SUPABASE_URL/ANON/SERVICE_ROLE TURNSTILE_* IP_HASH_SALT REPORT_TOKEN_SECRET RESEND_API_KEY EMAIL_FROM STRIPE_ENABLED STRIPE_* (PRICE_AUDIT, PRICE_MONITOR) WORKER_*
deploy: railway.json, worker fly.io
doc: Propuesta de proyecto Chequeo de Cumplimiento Digital.md
