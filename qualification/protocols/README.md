# Independent protocol SDK qualification

These optional local checks use independently maintained MCP, A2A and ACP SDKs
against the checked-in Python, JavaScript and server implementations. They use
synthetic loopback fixtures and do not call a model provider.

## Run

From the repository root:

```sh
python3 -m venv /tmp/tlal-protocol-qualification
/tmp/tlal-protocol-qualification/bin/python -m pip install -r qualification/protocols/requirements.txt
npm ci --prefix qualification/protocols

python3 qualification/protocols/source_digest.py /tmp/protocol-source.json
PYTHONPATH=. /tmp/tlal-protocol-qualification/bin/python qualification/protocols/mcp_interop.py /tmp/mcp-interop.json
PYTHONPATH=. /tmp/tlal-protocol-qualification/bin/python qualification/protocols/a2a_interop.py /tmp/a2a-interop.json
QUALIFICATION_PYTHON=/tmp/tlal-protocol-qualification/bin/python node qualification/protocols/acp-interop.mjs /tmp/acp-interop.json
node qualification/protocols/multiplexer-mcp-interop.mjs /tmp/multiplexer-mcp-interop.json
```

The Python relay is launched as `python -m server.server` so the repository's
`server` package resolves correctly. Each harness starts local subprocesses on
loopback/ephemeral ports and stops them when the run finishes. Reports identify
the independent peer version and the protocol versions exercised.

## Covered behavior and limits

- MCP uses `mcp==1.28.1` over stdio and Streamable HTTP (`2025-11-25`), including
  read-only tool access, denied writes, origin authorization, session rejection,
  reconnect and cancellation notification.
- A2A uses `a2a-sdk[http-server]==1.3.1` for the official v0.3 compatibility
  transport and `@a2a-js/sdk==1.3.0` for official v1.0 JSON-RPC. Both client
  directions are exercised for v0.3; the v1.0 peer discovers the new Agent Card
  and exercises typed `SendMessage`, `GetTask` and terminal `CancelTask` over
  the production Python server. The server keeps v0.3 at
  `/.well-known/agent.json` and `/api/a2a`, and advertises synchronous v1.0 at
  `/.well-known/agent-card.json` and `/api/a2a/v1`. Streaming, task listing and
  push notifications remain unsupported. The harness also checks a missing
  version header and confirms that a stream request gets the explicit
  unsupported-operation error.
- ACP uses `@agentclientprotocol/sdk==2.9.1` over stdio against the production
  JavaScript and Python ACP server adapters. It checks typed initialization,
  sessions, streamed updates, unknown-session rejection, cancellation and a
  subsequent successful turn.
- The Agent Multiplexer board adapter uses
  `@modelcontextprotocol/sdk==1.32.2` over stdio for the 2025-11-25 protocol and
  `@modelcontextprotocol/client==2.5.0` for the 2026-07-28 stateless protocol.
  Both connect to the production bridge and `MultiplexerViewProvider`. The
  modern peer checks discovery, protocol negotiation, request metadata, tool
  listing and structured board reads; the 2025 peer checks scoped tools,
  attributed drafts, durable idempotency, malformed and stale writes,
  cross-identity ownership, active-work and closed-workspace rejection,
  comments, pending handoffs, private credentials, revocation and the absence
  of queue/run operations.

These checks qualify the listed local protocol implementations and versions.
They do not qualify every client, operating system, editor host, authentication
deployment or remote CI run. They are separate from live-model quality scoring.
