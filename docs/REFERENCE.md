# Schnorr reference

Detailed installation, configuration and operations guide. For an overview, see the [README](../README.md).

## Installation

> Requires **PostgreSQL**; exploration requires an **LLM** (`ANTHROPIC_API_KEY` or
> `OPENAI_API_KEY`, also configurable in the UI).

### Option 1: one-click install script (recommended)

```bash
git clone https://github.com/saalick/schnorr.git
cd SCHNORR
./install.sh
```

The script detects or installs Docker, then offers **① all-Docker** (writes `.env`, builds the
panel, runner and sandbox images, starts the stack) or **② local build and run** (generates
`config.json`, builds the embedded binary, starts it).

Open **http://localhost:8787**; `/setup` asks for the one-time setup token printed at startup
(`docker compose logs schnorr | grep "Setup token"`).

The UI listens on `127.0.0.1` by default. To reach it from another machine (or from Windows when
SCHNORR runs inside WSL), set `SCHNORR_BIND_ADDR=0.0.0.0` in `.env` (the setup token still protects the
first-run claim), or keep loopback and use a reverse proxy or SSH tunnel.

### Option 2: Docker (Compose checkout build or prebuilt GHCR image)

Build from a checkout with Docker Compose:

```bash
git clone https://github.com/saalick/schnorr.git
cd SCHNORR
cp .env.example .env            # set POSTGRES_PASSWORD, optionally ANTHROPIC_API_KEY
docker compose build schnorr schnorr-runner
docker compose --profile build-only build schnorr-worker schnorr-egress-proxy
docker compose up -d
# → http://localhost:8787
```

The two build commands are both needed: `schnorr-worker` and `schnorr-egress-proxy` are build-only
services the runner instantiates per task, and a plain `docker compose up -d --build` skips them
(the first task then fails with `No such image: schnorr-egress-proxy:local`).

The checkout build needs the Docker **buildx** plugin (BuildKit). Docker Desktop and
get.docker.com include it; distro packages and Homebrew's docker CLI (Colima) may not. If
`docker buildx version` fails, install `docker-buildx-plugin` or `docker-buildx`, or on macOS
`brew install docker-buildx`. Without it the build stops at the first stage with
`failed to parse platform`.

The release workflow publishes a multi-arch image (`linux/amd64`, `linux/arm64`) to GitHub
Container Registry on each `v*` tag, with tags `:latest`, `:v<version>`, and `:<version>`.
`0.7.1` is published and the `docker pull` below works without GHCR credentials; the release
workflow verifies that every published image pulls anonymously and fails the job otherwise.

The standalone container requires an existing PostgreSQL database reachable from the container.
Set the `SCHNORR_PG_*` variables below. The example uses Docker Desktop's
`host.docker.internal` to reach PostgreSQL on the host. On native Linux Docker Engine, add
`--add-host=host.docker.internal:host-gateway` to `docker run` for a host database, or use
the reachable hostname of your database server.

```bash
docker pull ghcr.io/saalick/schnorr:latest

mkdir -p data keys
docker run -d --name schnorr \
  --security-opt no-new-privileges:true \
  -p 127.0.0.1:8787:8787 \
  -p 127.0.0.1:8788:8788 \
  -e SCHNORR_PG_HOST=host.docker.internal \
  -e SCHNORR_PG_PORT=5432 \
  -e SCHNORR_PG_USER=schnorr \
  -e SCHNORR_PG_PASSWORD='yourpass' \
  -e SCHNORR_PG_DBNAME=schnorr \
  -e SCHNORR_PG_SSLMODE=disable \
  -e SCHNORR_JWT_KEY_DIR=/app/keys \
  -v "$PWD/data:/app/data" \
  -v "$PWD/keys:/app/keys" \
  ghcr.io/saalick/schnorr:latest
# → http://localhost:8787  (docker logs schnorr | grep "Setup token")
```

In `docker-compose.yml` and `docker-compose.ghcr.yml`, `POSTGRES_PASSWORD` is passed to SCHNORR as
its own variable. The server percent-encodes it into the connection URL, so a password may contain
`/`, `?`, `%`, `@`, `:` or spaces. In `.env`, quote a value that contains `#`, and write `$$` for a
literal `$`. The `SCHNORR_PG_*` variables take the password raw; quote it in a shell.

The image includes a scanner toolchain (`nmap`, `nuclei`, `httpx`, `katana`, `ffuf`, `dalfox`,
`sqlmap`, `ripgrep`, `curl`, `npm`, …), baked nuclei templates
(`$NUCLEI_TEMPLATES_DIR=/opt/nuclei-templates`), bundled ffuf wordlists
(`$WORDLISTS_DIR=/opt/wordlists`: `common.txt`, `api.txt`, `subdomains.txt`,
`params.txt` — see `wordlists/README.md`; bigger upstream sets via
`wordlists/fetch-seclists.sh`) and built-in `/app/skills`. The GHCR Compose file below
persists `./keys` and `./data`; it does not mount a host `skills/` directory, so the image's
built-in skills are used.

#### Compose stack from the prebuilt image

`docker-compose.ghcr.yml` runs the same SCHNORR + PostgreSQL stack from the released image, with no
checkout build. It pins `0.7.1` unless `SCHNORR_IMAGE_TAG` overrides it. Download the file and
`.env.example` once:

```bash
curl -fsSLO https://raw.githubusercontent.com/saalick/schnorr/main/docker-compose.ghcr.yml
curl -fsSLO https://raw.githubusercontent.com/saalick/schnorr/main/.env.example
cp .env.example .env            # set POSTGRES_PASSWORD, SCHNORR_RUNNER_TOKEN (openssl rand -hex 32)
docker compose -f docker-compose.ghcr.yml --profile build-only pull
# --profile build-only also pulls schnorr-worker and schnorr-egress-proxy. The runner
# starts them per task; without them the stack looks healthy but the first task fails.
docker compose -f docker-compose.ghcr.yml up -d
# → http://localhost:8787  (docker compose -f docker-compose.ghcr.yml logs schnorr | grep "Setup token")
```

Update the stack without a git checkout:

```bash
docker compose -f docker-compose.ghcr.yml --profile build-only pull
# --profile build-only also updates schnorr-worker and schnorr-egress-proxy, which the
# runner starts per task; a plain pull leaves the old sandbox images in place.
docker compose -f docker-compose.ghcr.yml up -d
```

`SCHNORR_IMAGE_TAG` defaults to `0.7.1` in `docker-compose.ghcr.yml`; set it to a newer tag (for
example `SCHNORR_IMAGE_TAG=v0.7.2`) to pin explicitly, or to `latest` to float. To use
custom skills, copy them into a host directory and add `- ./skills:/app/skills` to the `schnorr`
volumes, which overrides the built-in `/app/skills`.

#### Docker Desktop on Windows and macOS

Docker Desktop runs containers inside a Linux VM and serves the project's `./data`, `./keys` and
`./skills` host directories into the container as bind mounts the server cannot lock down. The
agent-isolation self-test (the fail-closed privilege drop) then refuses to start, so the `schnorr`
container crash-loops at startup with `self-test failed ... Bash can create files in /app/data`. At
startup the server runs as root and `chown`/`chmod`s those paths so the uid-10001 agent executor
cannot write to them; on Docker Desktop it cannot: Windows/WSL forces the bind mount world-writable
(`0777`) and ignores `chown`/`chmod`, while macOS serves it as a `fakeowner` filesystem that reports
`root:root 0755` inside the container but does not enforce it, so uid 10001 can still create files.
(That is also why the `chmod -R go-w` workaround helps on WSL but does nothing on a Mac.)

Layer `docker-compose.desktop.yml` over the base file to swap those three host bind mounts for
Docker-managed named volumes, which live inside the VM's own filesystem where the server's
permission hardening takes effect, so isolation stays **enabled** (no `-dev-insecure-no-isolation`):

If you are migrating an **existing bind-mount deployment** whose Postgres database already holds
encrypted secrets, seed the named `keys` and `data` volumes **before the first `up`** (or set
`SCHNORR_SECRET_KEY`), otherwise SCHNORR will refuse to start against a database with sealed secrets and
an empty `keys` volume:

```bash
docker compose -f docker-compose.yml -f docker-compose.desktop.yml create schnorr
docker compose -f docker-compose.yml -f docker-compose.desktop.yml cp ./keys/. schnorr:/app/keys
docker compose -f docker-compose.yml -f docker-compose.desktop.yml cp ./data/. schnorr:/app/data
```

Then start the stack:

```bash
# From this checkout — the build-only sandbox images need an explicit build:
docker compose build schnorr schnorr-runner
docker compose --profile build-only build schnorr-worker schnorr-egress-proxy
docker compose -f docker-compose.yml -f docker-compose.desktop.yml up -d
# or, from the prebuilt image (use -f docker-compose.ghcr.yml in the migration commands above too):
docker compose -f docker-compose.ghcr.yml -f docker-compose.desktop.yml up -d
```

Keep the same `-f` pair for every later `docker compose` command (`logs`, `up -d schnorr`, `down`,
`cp`): `-f docker-compose.yml -f docker-compose.desktop.yml` for local builds, or
`-f docker-compose.ghcr.yml -f docker-compose.desktop.yml` when running the prebuilt GHCR image. The
named volumes persist across rebuilds, but `data` and `keys` are no longer directly browsable at the
project path — inspect or back them up with
`docker compose -f docker-compose.yml -f docker-compose.desktop.yml cp schnorr:/app/data ./data` (and
the same for `/app/keys`, substituting `-f docker-compose.ghcr.yml` for GHCR). `/app/skills` is seeded
from the image's baked skills the first time the volume is created; with a local checkout you can
refresh it with
`docker compose -f docker-compose.yml -f docker-compose.desktop.yml cp ./skills/. schnorr:/app/skills`,
while GHCR-only installs without a checkout can either stop the stack (`down`) and remove the
`skills` volume so the next start re-seeds built-in skills from the new image, or bind-mount a host
directory of custom skills. **Native-Linux installs on a Linux filesystem do not need this overlay**
— there host bind mounts enforce POSIX ownership and modes, so the default `docker-compose.yml`
already passes the self-test and keeps `./data`, `./keys` and `./skills` on the host. (Note: Docker
Engine inside WSL2 with the repository under `/mnt/c` hits the same `0777` bind-mount limitation as
Docker Desktop — either use this overlay or move the repository onto WSL2's native Linux ext4
filesystem.)

For remote MCP you can choose `http` (Streamable HTTP) or `sse` (legacy SSE) in system settings.
Legacy SSE servers usually establish the event stream with `GET /sse` and receive JSON-RPC over
`/message?sessionId=...`; configure the URL as `/sse` and send `Authorization: Bearer <token>`.

### Optional: Ghidra static binary analysis

An optional sidecar adds Ghidra's `analyzeHeadless` behind the built-in `ghidra_*` tools and the
`ghidra` skill: upload a binary from the run directory, poll the analysis, then decompile functions,
list strings and rank the attack surface. Binaries are analyzed, never executed.

```bash
docker compose -f docker-compose.yml -f docker-compose.ghidra.yml up -d
```

The opt-in overlay starts the digest-pinned `ghidra-headless-rest` image on an isolated
`internal: true` Compose network (no host port, no outbound egress, `read_only`, `cap_drop: ALL`,
`no-new-privileges`, `pids_limit`/`mem_limit`/`cpus`) and attaches `schnorr` to both `default` and
`ghidra-internal` (`SCHNORR_GHIDRA_URL=http://ghidra:9090`). Without the overlay nothing changes and
the tools report that the service is not configured. See [`docs/ghidra.md`](ghidra.md) for the
trust boundary, tool list, resource use and troubleshooting.

### Option 3: prebuilt binaries (Releases)

Download the zip for your platform from [Releases](https://github.com/saalick/schnorr/releases). It
contains `schnorr`, `start.sh` (`start.bat` on Windows), `skills/` and `config.example.json`:

```bash
cp config.example.json config.json   # fill in the database connection
./start.sh                           # → http://localhost:8787
```

Start with `start.sh` / `start.bat`, not `./schnorr`: it is a daemon script that restarts the process
after a backoff. To keep it in the background: `nohup ./start.sh >schnorr.log 2>&1 &`.

#### Verifying a release

Each release attaches `SHA256SUMS` and a CycloneDX SBOM, `schnorr-<tag>.cdx.json` (Go modules in the
linux/amd64 binary, the frontend `package-lock.json`, `go.mod`/`go.sum`), next to the zips. The zips
also carry a GitHub build provenance attestation. Releases published before this was added have
neither.

```bash
sha256sum -c SHA256SUMS                           # add --ignore-missing if you downloaded only some zips
gh attestation verify <zip> --repo saalick/schnorr   # built by this repository's release workflow
```

### Option 4: build the single binary from source

Requires Node.js >= 20.9 (Node 22 LTS recommended; the frontend uses Next.js 16) and Go. `./build.sh` checks the Node version up front.

```bash
cd web && npm ci && npm run build:static && cd ..
cp -r web/out server/webui/dist
CGO_ENABLED=0 go build -tags embedui -o schnorr ./cmd/schnorr
./start.sh
```

Only `-tags embedui` embeds the frontend into the binary.

### Option 5: cross-platform release archives

`build.sh` builds and embeds the frontend, strips debug info, and writes zips for Linux
amd64/arm64, macOS amd64/arm64 and Windows amd64 by default:

```bash
./build.sh --release
# output: dist/schnorr-<version>-*.zip

SCHNORR_TARGETS=linux/amd64,windows/amd64 ./build.sh --release
./build.sh --target linux/amd64 --upx
```

UPX is disabled by default: self-extracting binaries may be incompatible with some kernels,
virtualization environments or security policies. Pass `--upx` only after confirming the target
runtime supports it.

---

## Configuration

**Database** (`config.json`, `SCHNORR_PG_DSN`, or `SCHNORR_PG_*` environment variables — see [External PostgreSQL](#external-postgresql)):

```json
{
  "database": {
    "host": "127.0.0.1", "port": 5432,
    "user": "schnorr", "password": "yourpass",
    "dbname": "schnorr", "sslmode": "disable"
  }
}
```

**LLM**: `export ANTHROPIC_API_KEY=sk-...` (or `OPENAI_API_KEY`), or configure it in the UI's
"LLM Configuration" page, which can also add a local Ollama server as a keyless provider (format
"Ollama", default base URL `http://127.0.0.1:11434/v1`). Optional:
`SCHNORR_LLM_PROVIDER` (`anthropic | openai | openai-responses | ollama | bedrock-gateway`), `SCHNORR_LLM_MODEL`,
`SCHNORR_LLM_BASE_URL`, `SCHNORR_LLM_PROXY`. The model list and the connection test only reach public addresses; to test a local server, add its exact `host:port` to `SCHNORR_LLM_PRIVATE_ENDPOINTS` (comma-separated, for example `host.docker.internal:11434`). On a self-hosted model, see [docs/local-models.md](local-models.md) for the four settings that decide whether a task can finish by proof.

**Base URL gotcha**: for the Anthropic format, enter the host **without** `/v1` (for example
`https://api.anthropic.com`); SCHNORR appends `/v1/messages`. OpenAI-format providers append
`/chat/completions` (or `/responses` for `openai-responses`), so their base **does** end in `/v1`
(for example `https://api.openai.com/v1`).

**Responses extra arguments**: For an **OpenAI (Responses API)** profile, enter a JSON
object in **Extra arguments (JSON)** to add top-level fields to each request. SCHNORR rejects
fields it already controls, including `store` and `prompt_cache_key`. For example, an
approved [Daybreak Blue](https://developers.openai.com/api/docs/guides/daybreak) project
using `gpt-5.6-sol` can enter `{"access_programs":{"cyber":"daybreak_blue"}}`.
Choose the model and access-program value from the linked guide; the UI does not infer a
program from a model name. Test the connection before using the profile.

**OpenAI-compatible gateways**: any provider that serves an OpenAI-style
`/v1/chat/completions` endpoint works through the **OpenAI** format — no dedicated format
needed. Create a profile with format **OpenAI**, set **Base URL** to the gateway's `/v1`
root, paste the key, then click the **↻** button next to *Model* to load the provider's
catalog (`GET /v1/models`) and pick a model; models the provider adds later appear on the
next refresh. For example, a gateway at `https://api.example.com/v1` uses an API key from its
console.

**Bedrock gateway**: select **Bedrock gateway** in System → LLM for a gateway that
exposes the Bedrock `InvokeModel` and `InvokeModelWithResponseStream` paths and accepts
bearer-token authentication. Enter the gateway's base URL (for example,
`https://gateway.example.com/bedrock`), the full Bedrock model ID, and the token
in **Bearer token**. If required, enter static headers as one `Name: Value` per line
in **Custom gateway headers**. SCHNORR adds `/model/{model}/invoke` (or
`/invoke-with-response-stream`), sends `anthropic_version: bedrock-2023-05-31`,
and decodes Bedrock's binary event stream. InvokeModel may return either an
Anthropic message or an OpenAI chat completion (`choices[].message.content`,
with reasoning in `message.reasoning`); SCHNORR adapts the chat completion into
the same message shape, including when it arrives as `chat.completion.chunk`
frames. If the gateway rejects the Anthropic request body with HTTP 400, SCHNORR
retries once with an OpenAI chat-completion body and keeps that format for later
requests. Enter the model ID manually; this
gateway format does not have a model-list operation. The token and custom header
values are encrypted in the database and are write-only in the UI. Editing the
gateway URL requires re-entering the token, so saved credentials cannot be sent
to a different host by changing the URL. This format is for bearer-authenticated
gateways; direct AWS Bedrock with SigV4 credentials is not supported.

For environment-based setup, set `SCHNORR_LLM_PROVIDER=bedrock-gateway`,
`SCHNORR_LLM_BASE_URL`, `SCHNORR_LLM_MODEL`, and `SCHNORR_LLM_API_KEY`. Optional
`SCHNORR_LLM_CUSTOM_HEADERS` uses the same newline-separated `Name: Value` format.

**Task archive storage**: local disk by default. Set `SCHNORR_ARCHIVE_STORAGE=s3` to
store cold task packages in an S3-compatible bucket and release their local
package space after verification. Existing local archives remain usable. See
[Task archive storage](task-archive-storage.md) for configuration, permissions,
integrity checks, temporary disk requirements and recovery.

**Concurrency**: work agents per task, in "System Settings" (default 3).

**Untrusted-output boundary (on by default)**: tool results for the worker, planner, chat and main
agent are framed between nonce-tagged markers so the model treats them as data, not instructions.
Unset or empty, the boundary is on; set `SCHNORR_UNTRUSTED_BOUNDARY=0` (or `false` / `off` / `no`) to
disable it. Cost: about 154 bytes per tool result plus one system note.

**Polling and failure loops**: a worker that repeats the same read-only Bash or WebFetch call, with
a sleep between the calls, and gets the same response pauses for operator input. The same guard
covers `ExecuteExtraTool` (every deferred custom tool and every MCP tool) and a direct `mcp__…`
call. The signature is the tool name plus a canonical JSON fingerprint of its parameters, so key
order and whitespace do not hide a repeat, and a wrapped Bash or WebFetch call keeps that tool's
existing rule. By default, a changed response starts a new streak, even for browser reads.
Automatic classification uses only the tool part of `mcp__<server>__<tool>` to recognize
waits and writes. An extra `__` makes the boundary ambiguous and resets the streak.
Writes (such as `click`, `type`, `fill`, `submit`, or an HTTP
`POST` / `PUT` / `PATCH` / `DELETE`) break the streak. `SearchExtraTools`, `ask_operator`,
`record_fact`, and the other platform tools keep resetting it. Three repeats is the default
(`SCHNORR_ANTIPOLL_REPEAT`, integer 2–100; unset or invalid stays 3).
Set `SCHNORR_ANTIPOLL_EXTRA_RESPONSE_HASH=0` (or `false` / `off` / `no`) to count extra-tool reads
by call signature alone. Otherwise, the responses must match.
`SCHNORR_ANTIPOLL_EXTRA_TOOLS` is a comma-separated list of additional exact tool names or prefixes
ending in `*` (`browser_*`) for tools that run outside `ExecuteExtraTool` and `mcp__…`.
To override automatic classification, list full tool names separated by commas. These lists are
empty by default, ignore case and do not accept wildcards. Use the same name for a direct call
and for the tool inside `ExecuteExtraTool`. No separate `SCHNORR_ANTIPOLL_EXTRA_TOOLS` entry is needed.

```dotenv
SCHNORR_ANTIPOLL_READ_TOOLS=mcp__foo__get_status
SCHNORR_ANTIPOLL_WAIT_TOOLS=mcp__foo__wait
SCHNORR_ANTIPOLL_MUTATE_TOOLS=mcp__foo__custom_action
```

A read uses the normal response check. A wait acts like `Sleep`: its result, even `OK` or an empty
string, does not replace the previous read. A write resets the streak. If a name appears in several
lists, a write takes priority over a wait, and a wait over a read. The fixed rules for `Bash`,
`WebFetch`, `Sleep` and reserved names such as `record_fact` and `knowledge_lookup` still apply.

A separate failure loop pauses the worker after the same
call fails with the same error three times (`SCHNORR_FAILLOOP_REPEAT`, same default and range), and
an `ExecuteExtraTool` or MCP failure is counted under the inner tool name. Neither knob changes
Bash or WebFetch matching.

**Noise profile (off by default)**: `SCHNORR_NOISE_PROFILE` paces the requests SCHNORR sends to targets
(WebFetch, HTTP custom tools, the enrich probe). Unset or `off` keeps today's behaviour: no limit,
no cache. `quiet` = 2 req/s per host (burst 4, 1 in flight), `balanced` = 5 req/s (burst 10, 2 in
flight), `aggressive` = 20 req/s (burst 40, 4 in flight). A profile adds jitter, backs off on
429/503 (honours `Retry-After`, bounded retries, GET/HEAD/OPTIONS only), deduplicates identical
in-flight GETs and caches them briefly (60/30/10 s; never POST/PUT/PATCH/DELETE), and logs a
per-host noise line each minute. `SCHNORR_TARGET_USER_AGENT` sets a User-Agent on target requests
that carry none. With traffic capture on, Bash commands that use the proxy (curl, wget,
python-requests) are paced too, per host by the same rate and jitter, and counted in the same
per-host lines. The in-flight caps, retries and cache apply only to SCHNORR's own requests. This is
best effort, not a security boundary. Raw scanners such as nmap are not paced, and neither is a
command that bypasses the proxy (`--noproxy`, a removed proxy variable). With capture off,
nothing launched from Bash is paced. The low-and-slow prompt block supplies the rate flags in
every case.
The **Target noise** card in System settings sets the profile at runtime (no restart) and shows the
per-host counters; once saved, that setting takes precedence over `SCHNORR_NOISE_PROFILE`.

**DNS enrichment egress (own boundary)**: the async enrichment engine queries DNS directly, not
through the recording proxy, so a configured HTTP proxy neither carries nor hides those lookups.
`SCHNORR_DNS_RESOLVERS` selects the resolvers: unset uses the deployment's `/etc/resolv.conf`,
`off` disables DNS enrichment, and a comma-separated list of `IP`, `IP:port` or `host:port`
entries restricts it to those resolvers. Without a usable resolver, enrichment stays disabled
instead of falling back to a public resolver.

**Scanner User-Agent (opt-in per task)** adds a stable SCHNORR User-Agent to supported
target requests so defenders can correlate them with an approved assessment. See the
[configuration and WAF triage guide](scanner-user-agent.md).

**Low-and-slow agent guidance (off by default)**: when a noise profile is set, the planner, worker,
main agent and chat agents receive a code-owned prompt block with the profile's per-host limits and
exact rate/delay flags for the installed scanners. It tells them to test one host at a time, back
off on 429/503 and never raise the rate to meet a deadline.

**Run budgets (off by default)**: `SCHNORR_TASK_BUDGET_TOKENS` / `SCHNORR_TASK_BUDGET_TURNS` cap a
task's total spend (planner rounds and workers); `SCHNORR_INTENT_BUDGET_TOKENS` /
`SCHNORR_INTENT_BUDGET_TURNS` cap one worker run. Unset or `0` means unlimited. A worker is not
started when the remaining task budget cannot cover its estimated cost (the average of finished
workers, else 50,000 tokens and 10 turns). Near the wrap-up reserve (the larger of 5% and 20,000
tokens, and 2 turns) the task enters a forced wrap-up: the planner writes a summary and final goal
judgment, and workers may only write back. The task then ends `done` if its goals are met, else
`timeout`. A normal planner round is only started when the remaining budget covers the planner
estimate and the next worker's; once spend exceeds the task budget plus the reserve, the final
planner round is skipped and the task settles without a final goal judgment (`timeout`).
Practical floor: below 50,000 tokens no worker starts; 50,000-70,000 typically gives one
worker then wrap-up; pick well above 70,000 for real exploration. Planner, worker, judge, and
compactor rows in `llm_usage` are counted back into the cap when a ledger is created, including
after a restart and after a revived run drops its ledger. A restored task already inside the
wrap-up reserve does not get another worker: only that reserve remains, and the run wraps up.
Automatic revival from agent tools (`set_goals`, `add_intent`) refuses timed-out, settling and
budget-exhausted tasks; an operator resume from the console or the chat still works while no run
budget is exhausted.
Chat, goal decomposition, and side questions are stored on the same task and are not counted.
The per-worker average is not restored (usage rows have no run boundary), so the estimate starts
from the defaults until a worker finishes in this process.

**Common flags**: `./start.sh -addr :8787 -proxy :8788` (`-addr` frontend/API, `-proxy` traffic
recording proxy).

### External PostgreSQL

SCHNORR already supports an external PostgreSQL 16+ instance — the `postgres` service in
`docker-compose.yml` is only the bundled default. Because the database is startup configuration and
the system's single source of truth, there is no runtime database switcher in the UI: change the
environment variables and restart the server to point at another instance.

Configure the connection with either a full connection string or individual parts:

- **`SCHNORR_PG_DSN`**: full PostgreSQL connection URL (for example
  `postgres://schnorr:pass@db.example.internal:5432/schnorr?sslmode=require`). When set, it takes
  precedence over the `SCHNORR_PG_*` variables and you are responsible for percent-encoding any
  URL-special characters in the username or password.
- **`SCHNORR_PG_*` parts** (recommended when passwords contain `/`, `?`, `%`, `@`, `:`, or spaces —
  SCHNORR percent-encodes the user and password and removes `SCHNORR_PG_PASSWORD` from the environment
  at startup):
  - `SCHNORR_PG_HOST` — PostgreSQL host
  - `SCHNORR_PG_PORT` — PostgreSQL port (default `5432`)
  - `SCHNORR_PG_USER` — database user
  - `SCHNORR_PG_PASSWORD` — database password (raw, not URL-encoded)
  - `SCHNORR_PG_DBNAME` — database name
  - `SCHNORR_PG_SSLMODE` — TLS mode (`disable`, `require`, `verify-ca`, `verify-full`)

#### Compose without the bundled `postgres` service

To run SCHNORR against an external PostgreSQL server with Docker Compose, remove the `postgres`
service, the `depends_on` block, and the `pgdata` volume from `docker-compose.yml`, and point
`schnorr` at your database:

```yaml
services:
  schnorr:
    image: ghcr.io/saalick/schnorr:latest
    security_opt:
      - "no-new-privileges:true"
    environment:
      # Option A: individual parts (recommended; percent-encodes special characters)
      SCHNORR_PG_HOST: ${SCHNORR_PG_HOST:?Set SCHNORR_PG_HOST in .env}
      SCHNORR_PG_PORT: ${SCHNORR_PG_PORT:-5432}
      SCHNORR_PG_USER: ${SCHNORR_PG_USER:-schnorr}
      SCHNORR_PG_PASSWORD: ${SCHNORR_PG_PASSWORD:?Set SCHNORR_PG_PASSWORD in .env}
      SCHNORR_PG_DBNAME: ${SCHNORR_PG_DBNAME:-schnorr}
      SCHNORR_PG_SSLMODE: ${SCHNORR_PG_SSLMODE:-require}
      # Option B: full DSN (overrides SCHNORR_PG_* when set)
      # SCHNORR_PG_DSN: ${SCHNORR_PG_DSN}
      SCHNORR_JWT_KEY_DIR: /app/keys
    ports:
      - "${SCHNORR_BIND_ADDR:-127.0.0.1}:8787:8787"
      - "127.0.0.1:8788:8788"
    volumes:
      - ./data:/app/data
      - ./keys:/app/keys
    restart: unless-stopped
```

#### Local disk usage (`data/`)

Moving PostgreSQL to an external host does **not** move the runtime `data/` directory off local
disk. `data/` still stores spilled HTTP/TCP traffic blobs (`data/traffic/_blobs`), LLM
transcripts, task working files, and local task archives, so heavy workloads can still fill the
host disk if `data/` is on a small volume. Mount `data/` on a suitably sized volume, and consider
setting `SCHNORR_ARCHIVE_STORAGE=s3` (see [Task archive storage](task-archive-storage.md)) to
offload cold task archives to object storage.

### Reverse proxy deployment (HTTPS / exposing only 443)

The frontend, API and SSE stream share port 8787 (the binary listens on `127.0.0.1:8787` by
default; the Docker container publishes on `127.0.0.1`), and the activity stream is same-origin by
default, so **no `NEXT_PUBLIC_SSE_BASE` is needed**: expose 443 and keep 8787 internal.

SSE keeps a long-lived connection with continuous pushes, so the proxy **must disable buffering**;
otherwise the browser connects but never receives events.

Redirect plain HTTP first, so a bookmarked `http://` URL never reaches the app unencrypted:

```nginx
server {
    listen 80;
    server_name your.domain.com;
    return 301 https://$host$request_uri;
}
```

Then the TLS server:

```nginx
server {
    listen 443 ssl;
    server_name your.domain.com;
    # ssl_certificate / ssl_certificate_key ...

    location / {
        # 512 MiB combined file limit plus 1 MiB of multipart metadata.
        client_max_body_size 513m;
        proxy_request_buffering off;

        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        # SSE essentials: buffering off, long timeouts, HTTP/1.1
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 3600s;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
    }
}
```

**Login rate limit behind a proxy**: login allows 10 attempts per minute per client IP. Behind a
proxy every request comes from the proxy's address, so without further setup all users share one
budget and an attacker who fails 10 logins blocks everyone, admin included, for up to 15 minutes.
Keep the `X-Forwarded-For` line and set `SCHNORR_TRUSTED_PROXIES` (comma-separated CIDRs, empty by
default) to the address SCHNORR sees the proxy connect from:

- **nginx and SCHNORR both on the host** (binary, `./start.sh`): the peer is `127.0.0.1`; start SCHNORR
  with `SCHNORR_TRUSTED_PROXIES=127.0.0.1/32`.
- **nginx on the host, SCHNORR in Docker** (`docker-compose.yml`): the connection reaches the
  container from the Docker bridge gateway (a `172.x` address), not from `127.0.0.1`. Find it with
  `docker network inspect schnorr_default --format '{{(index .IPAM.Config 0).Gateway}}'` (the network
  is `<project directory>_default`), put `SCHNORR_TRUSTED_PROXIES=<gateway>/32` in `.env`, then
  `docker compose up -d`.

For a peer in that list, SCHNORR reads `X-Forwarded-For` from the right and takes the first address
that is not a trusted proxy; from any other peer the header is ignored. Trust only proxies you run:
a trusted peer can claim any client address.

**Security headers**: every response carries `X-Content-Type-Options: nosniff`, a same-origin
referrer policy and a `frame-ancestors 'self'` CSP; console documents additionally get a
`Permissions-Policy` and COOP/CORP. `Strict-Transport-Security` is sent only when the request is
known to be HTTPS: directly over TLS, or via `X-Forwarded-Proto: https` from a trusted proxy. The
same list above enables it, so with nginx in front, the 443 server answers with HSTS after you set
`SCHNORR_TRUSTED_PROXIES`.

> Only when SSE needs a different origin from the page (e.g. a dedicated subdomain) should you set
> `NEXT_PUBLIC_SSE_BASE` **at build time** (it is baked into the static bundle during `next build`;
> setting it at container runtime has no effect).

---

## Operations

### Troubleshooting an empty tool call

In the task's session transcript, expand the affected tool call and compare **Command** and
**Output**. The `UNTRUSTED_OUTPUT` markers identify the boundary around tool output. They are
expected and should stay enabled while troubleshooting.

- **Command shows `{}`.** The recorded tool input is an empty JSON object. For a tool that
  requires a command, this means its command argument was missing. Check which model and version
  produced the call.
- **Command shows `(empty)` or `(failed to load)`.** The transcript has no input detail to display
  or could not fetch it. If the session record contains a command, include that discrepancy in a
  report.
- **Output shows `[]`.** This is the recorded result body. Check the row's success or failure
  indicator and its input separately before drawing conclusions about what ran.

For a recurring problem, share the SCHNORR version or commit, the model and version, and a sanitized
excerpt of the affected input and result. Remove credentials, target data, and other sensitive
content before sharing.

### Reviewing a published vulnerability advisory

See [Reviewing a published vulnerability advisory](operator-advisory-review.md) for the
CVE and GHSA review workflow.

### Backups

`scripts/backup.sh` dumps the Postgres database (and optionally the data directory) with
timestamped output and rotation:

```bash
scripts/backup.sh --with-data          # db dump + host data/ archive, keep 14
scripts/backup.sh --keep 7             # db only, keep 7
```

> **With `docker-compose.desktop.yml` (named volumes):** `--with-data` archives the host `./data`
> directory, not the Docker-managed `data` volume. Back up the named volume directly via
> `docker compose -f docker-compose.yml -f docker-compose.desktop.yml cp schnorr:/app/data ./data`
> (use `-f docker-compose.ghcr.yml -f docker-compose.desktop.yml` for GHCR), or archive it with
> `docker run --rm -v <project>_data:/from:ro -v "$PWD/backups":/to alpine tar -czf /to/schnorr-data.tar.gz -C /from .`
> (where `<project>_data` is the Compose project's `data` volume — inspect volume names with
> `docker compose -f docker-compose.yml -f docker-compose.desktop.yml config --volumes` and
> `docker volume ls`; back up the project's `keys` volume the same way).

With the `postgres` service running and the target database empty, restore the dump:

```bash
gunzip -c backups/schnorr-db-<timestamp>.sql.gz | docker compose exec -T postgres \
  sh -c 'exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Stored secrets (LLM API keys, proxies and gateway custom headers, MCP env, task credentials, notification channel config,
the chat bot token,
Brave/Tavily search keys, web search and global proxies, the execution spec of custom tools, the
capture-proxy rewrite rules) are
encrypted in the database with the key in `keys/secret.key` (generated at first start, mode 0600,
next to `jwt.key`). **A database backup without that key cannot restore those secrets**: back up
`keys/` with the dump, separately. Deployments without a persistent disk set
`SCHNORR_SECRET_KEY` (32 bytes, base64 or hex, e.g. `openssl rand -base64 32`). SCHNORR refuses to start
when the database holds encrypted secrets and no key is available.

Daily cron example (03:20, operator crontab):

```
20 3 * * * cd /path/to/SCHNORR && scripts/backup.sh --with-data >> backups/backup.log 2>&1
```

### Updating and upgrading

> Upgrading swaps the program and never touches data: the Postgres volume `pgdata`, `./data`
> (traffic index, task files, transcripts), `./keys` (`jwt.key`, `secret.key`) and `./skills` are
> preserved. **No manual database step is needed**: on every start SCHNORR applies its embedded
> `schema.sql` baseline, then any pending numbered migration from `db/migrations/`, in order, each
> in its own transaction. Restarting the new binary is the upgrade. Back up `./data`, `keys/` and
> the database before upgrading.

> **On the [Docker Desktop overlay](#docker-desktop-on-windows-and-macos) (Windows/macOS)**, `data`,
> `keys` and `skills` are named volumes rather than host directories. `data` and `keys` carry across
> upgrades the same way, but the `skills` volume is seeded from the image only when it is first
> created, so a newer image's updated built-in skills do not reach an existing volume. After
> upgrading, either refresh it from a local checkout with `docker compose -f docker-compose.yml -f
> docker-compose.desktop.yml cp ./skills/. schnorr:/app/skills`, or — for GHCR installs without a
> checkout — stop the stack first (`docker compose -f docker-compose.ghcr.yml -f
> docker-compose.desktop.yml down`, or `-f docker-compose.yml` for local builds) before removing the
> volume (`docker volume rm <project>_skills`, checking the project's volume name via `docker compose ... config --volumes` / `docker volume ls`) so the next start re-seeds built-in skills from the new
> image (alternatively, bind-mount a host directory of custom skills).

**Update banner (opt-in, off by default)**: start SCHNORR with `SCHNORR_UPDATE_CHECK=1` to ask the
public GitHub releases API for the latest tag, at most once per 24 hours (cached in memory; a
failed check is not retried within that window). When the release is newer, the web UI shows a
dismissible strip linking to Releases. The request sends only `User-Agent: schnorr-update-check`.
Unset, SCHNORR makes no update request and shows no banner.

#### Option 1: one-click update script

```bash
cd SCHNORR
./update.sh
```

The script optionally `git pull`s, then offers **① Docker update** (rebuilds the panel, runner and
sandbox images, then recreates `schnorr` and `schnorr-runner`) or **② local build update** (rebuild the
frontend static assets, then recompile `./schnorr`; restart the process for it to take effect).

#### Option 2: Docker (Compose or GHCR image)

```bash
cd SCHNORR
git pull
docker compose build schnorr schnorr-runner
docker compose --profile build-only build schnorr-worker schnorr-egress-proxy
docker compose up -d schnorr schnorr-runner
docker image prune -f            # optional
```

The `--profile build-only` build keeps the per-task sandbox images current with the checkout, the
same as `./update.sh` does; without it a pull that changed `Dockerfile.worker` or
`Dockerfile.egress-proxy` would leave the running stack on the old images.

If running the prebuilt `ghcr.io/saalick/schnorr` container directly, pull the new tag (`docker pull
ghcr.io/saalick/schnorr:latest` or a pinned `:v<version>`) and recreate the container with the same
`/app/data` and `/app/keys` mounts. If you run the prebuilt Compose stack, the update is:

```bash
docker compose -f docker-compose.ghcr.yml --profile build-only pull
docker compose -f docker-compose.ghcr.yml up -d
```

#### Option 3: prebuilt binaries

Download the new zip, stop the old process, overwrite `schnorr` and `skills/` (keep `config.json` and
`data/`), then restart:

```bash
cp -r <extracted dir>/skills ./ && cp <extracted dir>/schnorr ./
./start.sh
```

#### Option 4: build from source

```bash
git pull
cd web && npm ci && npm run build:static && cd ..
cp -r web/out server/webui/dist
CGO_ENABLED=0 go build -tags embedui -o schnorr ./cmd/schnorr
# restart ./start.sh
```

---


## Container Sandbox (`SCHNORR_SANDBOX=required` default)

> **Breaking change:** `SCHNORR_SANDBOX` defaults to `required`. Agent commands
> (`Bash`, shell, custom command/script tools) execute inside disposable per-task
> `schnorr-worker` containers via `schnorr-runner` rather than on the panel container.
> If `schnorr-runner` is unavailable, SCHNORR refuses to start tasks and pauses
> running tasks with no local fallback. To explicitly opt out for local
> development, set `SCHNORR_SANDBOX=off` (logs a loud startup banner and writes
> `sandbox=off` into each task's event log).

The runner, worker and proxy services are part of `docker-compose.yml` and the
GHCR compose file. `install.sh` and `update.sh` generate `SCHNORR_RUNNER_TOKEN` and
build the three images:

```bash
./install.sh          # first install
./update.sh           # existing checkout
```

Manual, from a source checkout:

```bash
# Put SCHNORR_RUNNER_TOKEN=$(openssl rand -hex 32) in .env once.
docker compose build schnorr schnorr-runner
docker compose --profile build-only build schnorr-worker schnorr-egress-proxy
docker compose up -d
```

From the published images:

```bash
# SCHNORR_RUNNER_TOKEN must be set in .env.
docker compose -f docker-compose.ghcr.yml --profile build-only pull
docker compose -f docker-compose.ghcr.yml up -d
```

`docker-compose.sandbox.yml` remains as a compatibility overlay for existing
commands; it is no longer required.

See [`docs/SANDBOX.md`](SANDBOX.md) for the runner API, per-task internal
network, HTTP/SOCKS5 egress allowlist proxy, and security boundary.
