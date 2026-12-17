<div align="center">

<img src="web/public/logo.svg" width="84" alt="Schnorr logo" />

# Schnorr

**Autonomous penetration testing that keeps its receipts.**

Self-hosted, LLM-driven offensive security. A planner breaks a goal into directions, workers run
real tools against the target, and every finding stays tied to the assets and HTTP traffic that
prove it.

[![CI](https://github.com/saalick/schnorr/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/saalick/schnorr/actions/workflows/ci.yml)
[![Go](https://img.shields.io/github/go-mod/go-version/saalick/schnorr)](go.mod)
[![License](https://img.shields.io/badge/license-see%20LICENSE-blue)](LICENSE)

[What it is](#what-is-schnorr) · [How it works](#how-it-works) · [Features](#features) ·
[Quick start](#quick-start) · [Architecture](#architecture) · [Detailed guide](docs/HOW-IT-WORKS.md) · [Reference](docs/REFERENCE.md) ·
[Security](SECURITY.md)

</div>

---

## What is Schnorr?

Schnorr is a penetration testing platform you run on your own infrastructure. You give it a goal
and a scope ("find authentication flaws on `app.example.com`"), and a team of AI agents works the
problem the way a human tester would: map the attack surface, pick a direction, run tools, read
the results, and decide what to try next, until the goal is proven or every direction is
exhausted.

It is not a chat window bolted onto a scanner. Three ideas set it apart:

- **It keeps a map, not a transcript.** Everything Schnorr learns goes into two linked graphs:
  one for *what exists* on the target (domains, services, endpoints) and one for *what has been
  tried* (goals, intents, facts, findings). The agents reason over these graphs, so a long test
  doesn't drown in its own chat history.
- **Every claim has evidence.** All tool traffic passes through a recording proxy. A finding is
  marked *verified* only when it is bound to the captured request and response that demonstrate it.
- **Autonomy with brakes.** Scope rules, approval gates, token and turn budgets, a noise governor
  that paces traffic, and sandboxed per-task containers keep the agents inside the lines you draw.

Schnorr ships as a single Go binary with the web UI embedded, backed by PostgreSQL, and works
with Anthropic, OpenAI, any OpenAI-compatible gateway, or a local Ollama model.

For a full walkthrough with diagrams and a worked example, see **[How Schnorr works](docs/HOW-IT-WORKS.md)**.

> **Use Schnorr only on systems you own or are explicitly authorized to test.**
> See [Responsible use](#responsible-use).

---

## How it works

### 1. Two graphs, linked by anchors

```mermaid
flowchart LR
  subgraph EG["Exploration graph (per task)"]
    direction TB
    G["goal"]
    I1["intent A"]
    F1["fact"]
    I2["intent B"]
    FD["finding"]
    G -->|spawns| I1
    I1 -->|yields| F1
    F1 -->|derived_from| I2
    I2 -->|proves| FD
  end
  subgraph AG["Asset graph (shared)"]
    direction TB
    RD["root_domain"]
    SD["subdomain"]
    SV["service"]
    EP["endpoint"]
    RD --> SD --> SV --> EP
  end
  I1 -. anchor .-> SD
  F1 -. anchor .-> SV
  I2 -. anchor .-> EP
  FD -. anchor .-> EP
```

- **Asset graph** (shared across tasks): the single source of truth for root domains,
  subdomains, IPs, services, apps and endpoints. Agents submit raw observations; Schnorr itself
  deduplicates them and works out the parent/child structure.
- **Exploration graph** (one per task): the reasoning trail. A `goal` *spawns* `intents`
  (directions to try), intents *yield* `facts`, facts lead to new intents, and an intent can
  *prove* a `finding`.
- **Anchors** connect the two: which assets an intent touched, which intents tested a given
  asset. This is what powers the coverage view (tested vs. untested assets in scope).

### 2. The engine loop

```mermaid
sequenceDiagram
  autonumber
  participant EV as graph change
  participant P as planner
  participant Q as intent queue
  participant W as worker
  participant PX as recording proxy
  participant DB as graphs + activity

  EV-->>P: wake up
  P->>DB: read the situation (graph overview, coverage, scope)
  P->>Q: dispatch 0..N new intents
  W->>Q: claim one intent
  W->>PX: run real tools (shell, HTTP, browser)
  PX-->>W: responses, fully recorded
  W->>DB: write back assets, facts, findings
  DB-->>EV: graph changed, so wake the planner again
```

The engine is event-driven:

1. Any change to the graphs wakes the **planner**. It reads the current state and dispatches new
   intents only where there is an uncovered direction. Most wake-ups dispatch nothing, which is
   how the loop knows it is converging.
2. **Workers** (several can run in parallel, even on different LLM providers) each claim one
   intent, run real tools inside a sandboxed container, and write their results back into both
   graphs.
3. The write-back triggers the next planner round. The loop continues until the planner judges
   the goal proven (`prove_goal`) or a budget runs out.

### 3. Multi-step attack chains

Real attacks are ordered (find an injection, then extract credentials, then move laterally). The
planner keeps a **per-task todolist** that survives across wake-ups: it records the chain once and
dispatches each step only when the facts it depends on exist. Workers can also **search each
other's execution traces**, so an error message or hidden parameter one worker noticed is
available to the next, even if it never became a formal fact.

### 4. From traffic to verified finding

Every shell and HTTP call made by a worker goes through Schnorr's **MITM recording proxy**
(with its own CA). Inside the sandbox, a per-task egress proxy first checks each request against
the task scope, then hands it to the recorder. When a worker reports a finding, it binds the
exact request/response and quotes the evidence verbatim. Schnorr checks those quotes against the
stored response before it will mark the finding *verified*. A dedicated **retester** agent can
later re-run a finding and record *Still reproducible / Fixed / Cannot confirm*.

---

## Features

**Evidence**
- Recording MITM proxy (`:8788`) with traffic search, detail view and one-click replay
- Browser extension to capture authenticated sessions (captcha, OTP, 2FA) into the same store
- Optional shared browser with live view and human take-over for CAPTCHAs and logins
- Findings with proof level, verification status, bulk triage, retests, reports and exports

**Control**
- Interception gate: require human approval per tool call, with string, regex or argv-prefix rules
- Scope and target gate: out-of-scope assets are not explored, and unapproved targets are refused
- Turbo mode: auto-approve within the rules for a single task, with every decision recorded
- Token and turn budgets per task and per worker, with a forced wrap-up near the limit
- Noise governor (`quiet | balanced | aggressive`) to pace requests and back off on 429/503
- Prompt-injection boundary: tool output is framed as untrusted data by default
- Sandboxed execution: agent commands run in disposable per-task containers with scoped egress

**Assets and coverage**
- Company-scoped asset graph shared across tasks, with automatic deduplication
- Coverage ledger and a force-directed coverage graph of tested and untested assets
- Asset import from ScopeSentry; task categories, templates, relations and archives

**Platform**
- LLM profiles for Anthropic, OpenAI, OpenAI-compatible gateways, Bedrock gateways and Ollama,
  with failover and multi-provider worker rotation
- Per-task token accounting and a record of every LLM call
- MCP servers, skills, memory and a shared workspace to extend the agents
- Optional Ghidra sidecar for static binary analysis; web search via Brave, Tavily or Keenable
- Secrets encrypted at rest (AES-256-GCM); a single binary with the UI embedded

---

## Quick start

Requirements: Docker with Compose, and an LLM API key (or a local Ollama).

```bash
git clone https://github.com/saalick/schnorr.git
cd schnorr
cp .env.example .env     # set POSTGRES_PASSWORD and SCHNORR_RUNNER_TOKEN (openssl rand -hex 32)

docker compose build schnorr schnorr-runner
docker compose --profile build-only build schnorr-worker schnorr-egress-proxy
docker compose up -d     # PostgreSQL + panel + sandbox runner
```

Open **http://localhost:8787**. The first visit asks for a one-time setup token printed at
startup:

```bash
docker compose logs schnorr | grep "Setup token"
```

Then:

1. **System → LLM**: add a model profile (or set `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` in `.env`).
2. **Assets**: create a company and declare its scope.
3. **Tasks → New task**: describe the goal, pick the scope, and start. Watch the exploration
   graph, traffic and findings fill in live.

> On **Docker Desktop (macOS / Windows)**, start with
> `docker compose -f docker-compose.yml -f docker-compose.desktop.yml up -d` so the sandbox
> isolation self-test passes.

The other ways to install (install script, prebuilt binaries, building from source), the full
configuration list, reverse proxy setup, backups and upgrades are in
**[docs/REFERENCE.md](docs/REFERENCE.md)** and **[INSTALL.md](INSTALL.md)**.

---

## Architecture

```mermaid
flowchart TB
  subgraph FE["Web UI (Next.js, embedded in the binary)"]
    UI["Dashboard · Tasks · Assets · Coverage · Traffic · Findings · Settings"]
  end
  subgraph SRV["Go server"]
    API["REST /api · JWT auth · SSE"]
    ENG["Engine: planner loop + N workers per task"]
  end
  subgraph AG["Agents"]
    GO["goals: decomposition + scope"]
    PL["planner: the only intent generator"]
    WK["workers: execute intents"]
    MA["main agent: human-in-the-loop chat"]
  end
  subgraph DB["PostgreSQL"]
    AGRAPH["Asset graph"]
    EGRAPH["Exploration graph + activity"]
  end
  subgraph SUP["Supporting services"]
    PROXY["Recording MITM proxy"]
    GUARD["Approval / interception gate"]
    SBX["Sandbox runner + per-task worker containers"]
  end

  UI --> API --> ENG
  ENG --> PL & WK
  API --> MA & GO
  PL & WK & MA & GO --> DB
  WK --> GUARD --> SBX --> PROXY
```

| Layer | Responsibility |
| --- | --- |
| **Web UI** | Next.js static export embedded with `go:embed` |
| **server** | HTTP routing, auth, SSE; owns the lifecycle of tasks, engines and stores |
| **engine** | One planner loop and N worker goroutines per task; claiming, timeouts, pause and drain |
| **agent** | goals, planner, worker, main agent; exposes the graphs to the LLM as tools |
| **db** | PostgreSQL (pgx) with an embedded schema and migrations applied at startup |
| **sandbox** | `schnorr-runner` starts a disposable `schnorr-worker` container and egress proxy per task |

For the code-level map, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). For operations, see
[docs/OPS.md](docs/OPS.md).

---

## Development

```bash
./dev.sh   # backend :8787 + traffic proxy :8788 + frontend dev server :5173
```

- Backend only: `go run ./cmd/schnorr`
- Frontend only: `cd web && npm run dev` (proxies `/api` to the backend)
- Tests: `go test ./...`, plus `./scripts/verify.sh` for the CI checks (`--full`, `--security`)

---

## Security

Report vulnerabilities privately through GitHub Security Advisories; see [SECURITY.md](SECURITY.md).

- Credentials, keys and evidence snapshots are encrypted at rest with `keys/secret.key`
  (or `SCHNORR_SECRET_KEY`)
- First-run setup requires a one-time token, and the UI binds to `127.0.0.1` by default
- Login is rate-limited per client IP
- Agent commands run in isolated containers (`SCHNORR_SANDBOX=required` by default)

---

## Responsible use

Schnorr is an offensive-security tool. Run it **only** against systems you own, isolated labs, or
targets you are explicitly authorized to test (for example, a bug bounty program within its
published scope and rules). Unauthorized scanning or exploitation is illegal in most
jurisdictions. You are solely responsible for how you use it.

The software is provided "as is", without warranty of any kind. See [LICENSE](LICENSE).
