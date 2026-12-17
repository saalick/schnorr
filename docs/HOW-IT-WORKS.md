# Schnorr: what it is and how it works

## Overview

Schnorr is a self-hosted platform where a team of AI agents runs a penetration test for you. You give it a goal and a scope. It maps the target, picks directions to try, runs real security tools, and keeps going until the goal is proven or every direction is exhausted.

It is built for security teams, consultants and bug bounty hunters who want an autonomous tester they can audit. Every action it takes is recorded, and every finding points to the traffic that proves it.

Three ideas set it apart from a chat window bolted onto a scanner:

- **A map, not a transcript.** What Schnorr learns goes into two linked graphs. One records what exists on the target; the other records what has been tried and what it produced.
- **Evidence for every claim.** All tool traffic passes through a recording proxy. A finding counts as verified only when it is bound to the captured request and response that demonstrate it.
- **Autonomy with brakes.** Scope rules, approval gates, budgets, traffic pacing and per-task sandbox containers keep the agents inside the lines you draw.

Schnorr ships as one Go binary with the web UI embedded, backed by PostgreSQL. It works with Anthropic, OpenAI, OpenAI-compatible gateways, Bedrock gateways or a local Ollama model.

**Use it only on systems you own or are explicitly authorized to test.**

## Core concepts

Schnorr stores everything it learns in two graphs and links them with anchors. The agents reason over these graphs instead of a growing chat log, so a long test stays coherent.

```mermaid
flowchart LR
  subgraph EG["Exploration graph (one per task: what was tried)"]
    direction TB
    G["goal"] -->|spawns| IA["intent A"]
    IA -->|yields| F["fact"]
    F -->|derived_from| IB["intent B"]
    IB -->|proves| FD["finding"]
  end
  subgraph AG["Asset graph (shared across tasks: what exists)"]
    direction TB
    RD["root_domain"] --> SD["subdomain"] --> SV["service"] --> EP["endpoint"]
  end
  IA -. anchor .-> SD
  F -. anchor .-> SV
  IB -. anchor .-> EP
  FD -. anchor .-> EP
```

The dashed lines are anchors: each records which asset a step of the test touched.

| Term | What it is |
| --- | --- |
| **Asset graph** | Shared across all tasks for a company. Holds root domains, subdomains, IPs, services, apps and endpoints. Agents submit raw observations; Schnorr deduplicates them and builds the parent/child structure itself. |
| **Exploration graph** | One per task: the reasoning trail. Nodes are goals, intents, facts, findings and hints, joined by `spawns`, `yields`, `derived_from` and `proves` edges. |
| **Goal** | What the operator asked for, such as "find authentication flaws on app.example.com". |
| **Intent** | One direction to try, such as "test the login form for SQL injection". The planner creates intents; workers claim and execute them. |
| **Fact** | Something observed while executing an intent, such as "`/api/v1/users` returns user records without auth". |
| **Finding** | A vulnerability, with severity, proof level, verification status and bound evidence. |
| **Anchor** | A link from an exploration node to an asset. Anchors power the coverage view: which in-scope assets were tested and which were not. |

## How a task runs

A task is an event-driven loop: every time the graphs change, the planner wakes, and it stops only when the goal is proven or a budget runs out.

```mermaid
flowchart LR
  OP["Operator<br/>sets goal and scope"] --> GA["Goals agent<br/>splits goal, scope"] --> PL["Planner<br/>picks new directions"]
  PL -->|goal proven| DONE["Task closes<br/>report and findings"]
  PL -->|dispatches intents| WK["Workers (N)<br/>each claims one intent"]
  WK <-->|runs real tools| SB["Sandbox + proxy<br/>traffic recorded"]
  WK -->|writes back| GR["Graphs updated<br/>facts and findings"]
  GR -->|wakes the planner| PL
```

The planner is the only agent that creates intents; workers only execute them.

1. **Goal and scope.** The operator describes a goal and picks the scope. The goals agent splits the goal into parts and extracts the targets that are in scope.
2. **Planning.** The planner reads the current state: a graph overview, the coverage ledger and the scope rules. It dispatches new intents only where a direction is still uncovered. Most wake-ups dispatch nothing, which is how the loop converges.
3. **Execution.** Each worker claims one intent and loads the assets it points to. It runs real tools (shell commands, HTTP requests, a headless browser) inside a disposable sandbox container. All traffic passes through the recording proxy.
4. **Write-back.** The worker records new assets, facts and findings in both graphs, then stops. That change wakes the planner for the next round.
5. **Closing.** When the evidence proves the goal, the planner calls `prove_goal` and the task closes. Near a token or turn budget, the task enters a forced wrap-up instead.

Two features let the loop handle multi-step attacks:

- **A durable todolist.** Real attacks are ordered: find an injection, extract credentials, then move laterally. The planner records the chain once and dispatches each step only when the facts it needs exist.
- **Shared worker memory.** Workers can search each other's execution traces. An error message or hidden parameter one worker saw is available to the next, even if it never became a formal fact.

Several workers run in parallel, and they can be spread across LLM providers. With rotation enabled, successive intents alternate between profiles (A, B, A, B), with automatic failover when a provider fails.

## Evidence: from traffic to a verified finding

A finding in Schnorr is only as strong as the recorded traffic behind it, and the platform checks that link itself rather than trusting the agent.

1. **Capture.** Every shell and HTTP call a worker makes goes through Schnorr's MITM recording proxy on port 8788, which has its own CA. Inside the sandbox, a per-task egress proxy first checks each request against the task scope, then hands it to the recorder.
2. **Bind.** When a worker reports a finding, it attaches the exact request/response pair and quotes the evidence verbatim, such as a leaked field in the response body.
3. **Verify.** Schnorr checks those quotes against the stored response, after decoding gzip or deflate bodies. Only a match with bound proof earns the status *verified*. Each finding also carries a proof-of-exploit level.
4. **Retest.** Later, a dedicated retester agent can re-run the finding, optionally against a fixed version. It records *Still reproducible*, *Fixed* or *Cannot confirm*, and can mark the finding fixed. The original evidence is kept.
5. **Report.** Findings, evidence and task archives export as reports. Traffic snapshots are encrypted at rest.

Two more ways to get traffic into the store:

- **Browser extension.** For targets behind a login, you sign in yourself (captcha, email OTP, 2FA) and the extension sends the session's requests to the same store.
- **Shared browser.** An optional browser with a live view. When the agent meets a CAPTCHA or 2FA prompt, it hands off; you press **Take over**, finish the step, and **Hand back**.

Any captured exchange can be replayed from the traffic view.

## Worked example: finding an IDOR on a web shop

In this example, Schnorr proves in five planner rounds that one customer can read another customer's orders. The target, `shop.example.com`, is fictional, and the run is illustrative rather than a recorded log.

**Setup by the operator**

- **Goal:** "Find ways a logged-in customer can access other customers' data on shop.example.com."
- **Scope:** `*.shop.example.com`. Everything else is out of bounds.
- **Session:** the operator logs into a test account with the browser extension, so the agents can act as a real customer.
- **Controls:** an interception rule requires approval before any fuzzing tool runs; the noise profile is `balanced`.

**How the run unfolds**

| Round | Planner dispatches | Worker does | Written back |
| --- | --- | --- | --- |
| 1 | "Map subdomains and services of shop.example.com" | Enumerates subdomains and probes HTTP services | Assets `api.shop.example.com` and `admin.shop.example.com`; a CDN host outside scope is dropped |
| 2 | Two intents in parallel: crawl the API; probe the admin panel | Worker A lists API endpoints. Worker B gets 403 on every admin path | Endpoints `/api/v2/orders/{id}` and `/api/v2/users/me`; fact: order IDs are sequential integers; fact: admin is blocked by an IP allowlist |
| 3 | "Test /api/v2/orders/{id} for IDOR with the customer session", derived from the sequential-ID fact | Requests its own order 10421 (200), then 10420 (200, another customer's name and address). Its request to run a fuzzer waits for the operator's approval | Finding: IDOR on orders, severity High, bound to the 10420 request/response |
| 4 | Next todolist step: "Check whether /api/v2/users/{id} is also enumerable" | Requests other user IDs; every call returns 403 | Fact: the users endpoint enforces ownership |
| 5 | Nothing: every in-scope direction is covered | None | The planner calls `prove_goal`; the task closes |

**What the operator gets**

The finding's evidence quote is checked against the stored response for order 10420, so its status is *verified*:

```text
GET /api/v2/orders/10420  (session: test customer, owns order 10421)
200 OK
{"order_id": 10420, "customer": "J. Doe", "shipping_address": "..."}
```

- The coverage view shows both subdomains and all three endpoints as tested.
- The exploration graph shows the full lineage: goal, then the crawl intent, then the sequential-ID fact, then the IDOR intent, then the finding.
- Each worker step, approval and token spent is in the task's activity log.

After the shop deploys a fix, the operator runs a retest. The retester replays the request as the same customer, gets 404, and marks the finding *Fixed*. The original evidence stays attached.

## Safety controls

Schnorr is autonomous but never unsupervised: each control below limits what the agents can touch, run or spend, and every decision is logged.

| Control | What it does | Default |
| --- | --- | --- |
| **Scope rules** | Assets outside the declared scope are not explored. Scope rows are also the denominator for coverage. | On |
| **Target gate** | Refuses targets a tool call declares unless they were approved; each approval pins the addresses for the task. | On when the task has a company or asset rules |
| **Interception gate** | Requires human approval before tool calls that match a string, regex or argv-prefix rule, such as `["git","push"]`. Records who decided: human, rule, model, system or turbo. | Rules you define |
| **Turbo mode** | Auto-accepts approval requests for one task. Deny rules still win, and changes to custom tools, MCP servers and skills still wait for a person. | Off |
| **Budgets** | Token and turn caps per task and per worker. Near the cap, the task enters a forced wrap-up; spend survives a restart. | Set by you |
| **Noise governor** | Paces requests per host with rate, burst, jitter and backoff on 429/503. Profiles: `quiet`, `balanced`, `aggressive`. | Off |
| **Sandbox** | Agent commands run in a disposable `schnorr-worker` container per task, behind an egress proxy that enforces scope. Tasks will not start without it. | Required |
| **Untrusted-output boundary** | Tool output is wrapped in nonce-tagged markers so the model treats it as data, not instructions. This blunts prompt injection from target pages. | On |

Secrets (LLM keys, task credentials, notification settings, evidence snapshots) are encrypted at rest with AES-256-GCM. First-time setup needs a one-time token, the UI binds to `127.0.0.1`, and logins are limited to 10 attempts per minute per IP.

These controls do not replace authorization: **only test systems you own or have written permission to test.**

## Architecture and getting started

Schnorr is one Go binary with the web UI embedded, plus PostgreSQL. Agent commands never run on the server itself: they run in disposable containers started by a separate runner.

```mermaid
flowchart LR
  UI["Web UI<br/>Next.js dashboard"] --> API
  subgraph SRV["Schnorr server (one Go binary)"]
    API["REST API + SSE<br/>JWT auth, live updates"] --> ENG["Engine and agents<br/>planner loop + N workers"]
    PX["Recording proxy :8788<br/>MITM with its own CA"]
  end
  ENG --> PG["PostgreSQL<br/>asset + exploration graphs"]
  ENG --> LLM["LLM provider<br/>Anthropic, OpenAI, Ollama"]
  ENG --> RUN["Sandbox runner<br/>starts per-task containers"]
  RUN --> WC["Worker container<br/>tools, behind egress proxy"]
  WC -->|traffic| PX
  WC --> TG["Target<br/>in-scope hosts only"]
```

The engine is the only part that talks to the LLM; workers' tools reach the target only through the egress and recording proxies.

| Component | Role |
| --- | --- |
| **Web UI** | Next.js app embedded in the binary: tasks, assets, coverage graph, traffic, findings, settings |
| **Server** | HTTP routing, auth and live updates (SSE); owns tasks, engines and database stores |
| **Engine** | One planner loop and N worker goroutines per task; handles claiming, timeouts, pause and drain |
| **Agents** | Goals agent, planner, workers, retester, and a main agent for human-in-the-loop chat |
| **PostgreSQL** | Stores both graphs, activity, traffic indexes and settings; migrations run at startup |
| **Sandbox** | `schnorr-runner` starts a `schnorr-worker` container and an egress proxy for each task |

**LLM support.** Anthropic, OpenAI (Chat and Responses APIs), any OpenAI-compatible gateway, Bedrock gateways with bearer tokens, and keyless local Ollama. A task can list several profiles for failover or rotation.

**Extensions.** MCP servers, skills, memory and a shared workspace add tools and playbooks. An optional Ghidra sidecar adds static binary analysis, and web search can use Brave, Tavily or Keenable.

**Getting started**

1. Clone the repository and copy the environment file:

   ```bash
   git clone https://github.com/saalick/schnorr.git && cd schnorr
   cp .env.example .env   # set POSTGRES_PASSWORD and SCHNORR_RUNNER_TOKEN
   ```

2. Build and start the stack:

   ```bash
   docker compose build schnorr schnorr-runner
   docker compose --profile build-only build schnorr-worker schnorr-egress-proxy
   docker compose up -d
   ```

3. Open `http://localhost:8787` and enter the setup token from `docker compose logs schnorr | grep "Setup token"`.
4. Add an LLM profile under **System → LLM**, create a company and its scope under **Assets**, then start a task.

Full options (install script, binaries, reverse proxy, backups) are in [REFERENCE.md](REFERENCE.md).
