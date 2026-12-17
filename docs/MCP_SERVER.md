# SCHNORR MCP Stdio Server (`schnorr-mcp-server`)

`cmd/schnorr-mcp-server` exposes a running SCHNORR instance over the Model Context Protocol (MCP) JSON-RPC 2.0 stdio transport so external MCP clients and IDEs can inspect tasks, coverage, findings, egress posture, and reports, or start tasks and finding retests via SCHNORR's authenticated HTTP API.

## Build

```bash
go build -trimpath -o schnorr-mcp-server ./cmd/schnorr-mcp-server
```

## Configuration

| Environment variable | Required | Description |
| --- | --- | --- |
| `SCHNORR_URL` | Yes | Base `http://` or `https://` URL of the SCHNORR server (for example `http://127.0.0.1:8787`). Credentials embedded in the URL are rejected. |
| `SCHNORR_TOKEN` | Recommended | Operator Bearer JWT sent in `Authorization: Bearer <token>`. Never logged or echoed in errors. |

## Security Boundaries

- **No approval bypass**: target-gate and command-intercept approvals remain human-only in the SCHNORR Web UI and are intentionally not exposed as MCP tools.
- **No redirect following**: HTTP redirects are refused so Bearer tokens cannot leak to another origin.
- **Strict ID validation**: `task_id` and `finding_id` must be positive integers before constructing API paths.
- **Bounded payloads**: JSON-RPC input lines are capped at 1 MiB and HTTP responses at 512 KiB.

## Available Tools

- Read-only: `schnorr_health`, `schnorr_list_tasks`, `schnorr_get_task`, `schnorr_list_findings`, `schnorr_get_task_coverage`, `schnorr_get_task_frontier`, `schnorr_get_task_egress`, `schnorr_get_task_report`
- Operator actions: `schnorr_create_task`, `schnorr_start_finding_retest`
