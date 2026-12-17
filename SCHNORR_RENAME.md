# Schnorr Rename Plan

Tracking every ARTEX → Schnorr rename in v1. Each row gets ticked as we commit it.

## Phase 1 — Rebrand (mechanical)

### 1.1 Go module & imports
- [ ] `go.mod:1` — `github.com/Autumn-27/artex` → `github.com/schnorr-sec/schnorr`
- [ ] All `.go` files: update imports via `goimports -r`
- [ ] Smoke: `go build ./...`

### 1.2 Env vars (ARTEX_* → SCHNORR_*)
- [ ] `.env.example` — `ARTEX_RUNNER_TOKEN`, etc.
- [ ] `docker-compose*.yml` — ~50 env var references
- [ ] `Dockerfile*` — `ARTEX_VERSION` and friends
- [ ] `server/`, `agent/`, `guard/` Go code — `os.Getenv("ARTEX_...")` lookups
- [ ] `config.example.json`
- [ ] `scripts/`, `start.sh`, `install.sh`
- [ ] Smoke: `docker compose config`

### 1.3 Docker image / container names
- [ ] `docker-compose*.yml` — service names `artex`, `artex-runner`, `artex-worker`, `artex-egress-proxy`
- [ ] `Dockerfile*` — image tags, LABELs
- [ ] `build.sh`, `dev.sh`
- [ ] Runner code that pulls per-task images
- [ ] Smoke: `docker compose build`

### 1.4 Hardcoded username
- [ ] `server/auth.go:817` — `artexUsername = "ARTEX"` (placeholder, replaced in Phase 3)

### 1.5 UI strings & metadata
- [ ] `web/package.json:2` — `"name": "artex-web"` → `"schnorr-web"`
- [ ] `web/src/config/app-config.ts` — title, description, meta
- [ ] `web/src/i18n/locales/*.json` — ~30 entries across all locales
- [ ] `web/src/app/(auth)/login/page.tsx:189-333` — Terms of Use text
- [ ] `web/src/app/(auth)/setup/page.tsx` — setup page copy
- [ ] `web/public/manifest.json` (if exists)
- [ ] Grep final sweep: `rg -i 'artex' --iglob='!LICENSE*' --iglob='!SCHNORR_RENAME.md'` should only return legacy comments

### 1.6 README / docs
- [ ] `README.md` — replace with Schnorr README (short v1 version)
- [ ] `INSTALL.md`, `CONTRIBUTING.md` — defer or quick-swap
- [ ] `LICENSE` — leave ARTEX license intact (it's permissive, no obligation to change)

## Phase 2 — Visual identity (restyle, not rebuild)

### 2.1 Design tokens
- [ ] `web/tailwind.config.*` — new palette (indigo/warm-gray/emerald)
- [ ] `web/src/app/globals.css` or token file — CSS vars
- [ ] shadcn component theme pass

### 2.2 Logo + favicon
- [ ] `web/public/logo.svg` — new Schnorr logo
- [ ] `web/public/logo.png`, `favicon.ico`, `apple-touch-icon.png`
- [ ] Nav bar / sidebar logo references

### 2.3 Hero / login / setup polish
- [ ] `web/src/app/(auth)/login/page.tsx` — hero copy, button styling
- [ ] `web/src/app/(auth)/setup/page.tsx` — polish

### 2.4 Dashboard polish
- [ ] `web/src/app/(main)/dashboard/page.tsx` — spacing, cards, empty-state
- [ ] Top nav / sidebar — logo, active state
- [ ] Task list / task detail — consistency pass

## Phase 3 — Signup + DNS verification

### 3.1 DB schema
- [ ] Migration: `users` table (id, email, password_hash, role, created_at)
- [ ] Migration: `verified_domains` table (id, user_id, domain, txt_token, status, verified_at)
- [ ] `db/` — new query functions

### 3.2 Auth endpoints
- [ ] `POST /api/auth/signup` — new
- [ ] `POST /api/auth/login` — lookup by email
- [ ] `server/auth.go` — remove hardcoded `artexUsername`, use user rows

### 3.3 Domain verification endpoints
- [ ] `POST /api/domains` — add domain, generate TXT token
- [ ] `POST /api/domains/:id/verify` — DNS TXT lookup + flip status
- [ ] `GET /api/domains` — list caller's domains
- [ ] `DELETE /api/domains/:id`

### 3.4 Task-creation gate
- [ ] `server/server.go:2076` — reject targets outside caller's verified list
- [ ] `intercept/target_gate.go:60-76` — belt-and-suspenders runtime check

### 3.5 UI
- [ ] `web/src/app/(auth)/signup/page.tsx` — new
- [ ] `web/src/app/(main)/domains/page.tsx` — new
- [ ] Task-creation page: verified-domain selector instead of free text

## Phase 4 — E2E smoke test

- [ ] `.env` with dev values
- [ ] `docker compose up -d` on clean DB
- [ ] Signup → add domain → verify → create task → task runs
- [ ] Final grep for ARTEX leaks
- [ ] Final visual pass in browser
