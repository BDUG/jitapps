<p align="center">
  <img src="assets/agentic-desktop-suite.svg" alt="TLAL OS — Agentic Desktop Tool Suite, featuring the TLAL OS mascot" width="920">
</p>

# Coding Agent Platform · RabbitHole, Agent Multiplexer, SDKs & Apps

A local-first coding-agent platform centered on the **RabbitHole Coding Agent** and its **Agent Multiplexer**, alongside multi-language SDKs and 20 exemplary apps.

## Featured: Coding Agent & Agent Multiplexer

Start with the native [RabbitHole VS Code Coding Agent](codingagentlib/vscode/README.md), or use the browser-based [codeiX Coding Agent](webapps/codeiX/README.md). For task planning and durable queues, open the [Agent Multiplexer in muxiX](webapps/muxiX/README.md) or the separate VS Code Agent Multiplexer bundled with RabbitHole.

**RabbitHole for VS Code** runs on a bundled native Rust worker with no Python runtime required. Model requests default to the local suite relay; a direct OpenAI-compatible provider is also available. Start in plan mode, review approvals before edits or commands, inspect the live trace, and resume saved sessions. The bundled Agent Multiplexer provides a task Board, cross-project Fleet, and Attention needed inbox. The screenshots in this section are captured from the VS Code extension and its webviews; browser app screenshots are shown separately in the app catalog below.

RabbitHole also has an opt-in shared database mode for session storage and
collaboration across VS Code installs. It supports **Qdrant, Weaviate,
OpenSearch, and Elasticsearch**; session snapshots are checkpointed around
model work and completed tool actions. Shared storage is an implementation
preview, and multi-install write safety is not production-qualified. See the
[shared database guide](codingagentlib/vscode/README.md#shared-database-for-rabbithole-and-the-agent-multiplexer)
and [database qualification spec](specs/REMOTE-WORKSPACE-STORE-SPEC.md) for
setup and limitations.

### RabbitHole Coding Agent in VS Code

This local demonstration session shows the RabbitHole extension reviewing a source file, recording the file read in its trace, and returning a summary.

[![RabbitHole Coding Agent running in VS Code](assets/screenshots/rabbithole-coding-agent.png)](assets/screenshots/rabbithole-coding-agent.png)

### Agent Multiplexer in VS Code

| VS Code extension · Board | VS Code extension · Fleet | VS Code extension · Attention needed |
| --- | --- | --- |
| [![RabbitHole VS Code Agent Multiplexer board](assets/screenshots/agent-multiplexer-board.png)](assets/screenshots/agent-multiplexer-board.png) | [![RabbitHole VS Code Agent Multiplexer Fleet](assets/screenshots/agent-multiplexer-fleet.png)](assets/screenshots/agent-multiplexer-fleet.png) | [![RabbitHole VS Code Agent Multiplexer attention inbox](assets/screenshots/agent-multiplexer-attention.png)](assets/screenshots/agent-multiplexer-attention.png) |

### Agent Multiplexer views and concept diagram

Fleet is a dedicated cross-project view. **Attention needed** is an unfiltered inbox of tasks awaiting your answer, review, or decision. The project **Board** is separate and uses Kanban, Queue, or Flow to show the same project's tasks. Kanban lanes now expand with the page, so tasks are not hidden in nested lane scroll areas; active filters show their result count and can be cleared. Run approval can be set at global, workspace, and task scope: workspace and task controls show inherited values and let you clear an override to resume inheriting from the next scope. The Multiplexer and RabbitHole webviews also support keyboard navigation across their tabs, menus, dialogs, and drawers.

The diagram is an SVG conceptual model that can be opened in diagrams.net:

![Agent Multiplexer conceptual draw.io diagram](assets/MULTIPLEXER.drawio.svg)

Read the detailed [Agent Multiplexer concepts](docs/MULTIPLEXER.md).

**Get started:** [RabbitHole quick start](docs/VSCODEGETSTARTED.md) · [Coding Agent extension guide](codingagentlib/vscode/README.md) · [muxiX task multiplexer](webapps/muxiX/README.md) · [SDKs](#coding-agent-sdks--python-javascripttypescript-rust) · [20 apps](#exemplary-implementations--the-20-local-first-apps)

This repository brings together:

1. **[RabbitHole VS Code Extension (`codingagentlib/vscode/`)](#vscode-extension--rabbithole)** — A standalone native coding agent for VS Code powered by a bundled Rust worker (`codingagent-worker`), requiring neither Python nor an external server.
2. **[Multi-Language Coding Agent SDKs (`codingagentlib/`)](#coding-agent-sdks--python-javascripttypescript-rust)** — Related **Python**, **JavaScript/TypeScript**, and **Native Rust** SDKs for building ReAct, beyond-ReAct, and embedded coding agents. Capabilities and host integrations differ by language and runtime.
3. **[20 Exemplary Single-Page Apps (`TLAL OS`)](#exemplary-implementations--the-20-local-first-apps)** — Twenty local-first browser/Tauri applications demonstrating the coding agent, shared AI chat, virtual disk, and reviewed native editing across code, diagrams, documents, media, workflows, and research.

[Coding Agent](#vscode-extension--rabbithole) · [Agent Multiplexer](webapps/muxiX/README.md) · [SDKs](#coding-agent-sdks--python-javascripttypescript-rust) · [Research & RAG](#internet-research--rag-module) · [Apps](#exemplary-implementations--the-20-local-first-apps) · [Build & Verify](#build-and-verification) · [Documentation book](docs/BOOK.md) · [Specs](specs/README.md)

## Repository map

| Path | Purpose |
| --- | --- |
| `codingagentlib/` | Python, JavaScript/TypeScript and Rust SDKs, CLI, examples and RabbitHole VS Code extension. |
| `shared-suite/`, `shared-ai/`, `shared-agent/` | Shared browser app shell, AI interfaces and coding-agent UI/integration. |
| `server/` | Local Python server and relay used by the browser suite and optional integrations. |
| `mcp-server/` | Rust stdio MCP servers for Jira and other task trackers plus read-only GitHub/GitLab code-host tools; [vendor MCP connection guide](mcp-server/integrations/README.md). |
| `webapps/*iX/` | The 20 standalone suite applications. Each app has its own README. |
| `desktop-tauri/` | Optional Tauri 2 shell and packaged server sidecar. |
| `docs/`, `specs/` | [Documentation book](docs/BOOK.md), build/configuration chapters, SDK references, specifications and observed status reports. |

The browser apps can run from the local server without installing the desktop shell. RabbitHole is also distributed as a separate VS Code extension with its own native worker.

---

## Project disclosure and license

This is a personal hobby project for learning, experimentation and enjoyment to validate the following [hypothesis](https://medium.com/@dirk.bangel/just-in-time-app-afterthought-d6b7a402ff91). It is not developed for commercial purposes or offered as a commercial product.

The [MIT License](LICENSE) permits commercial use. The disclosure describes the project’s development purpose and adds no restrictions to that license. Bundled dependencies and skill documents retain their respective licenses. Feature coverage and file fidelity vary by app and format.

---

## VS Code Extension · RabbitHole

The **[RabbitHole VS Code extension](codingagentlib/vscode/README.md)** packages the native Rust worker (`codingagent-worker`) directly into a `.vsix` bundle. No Python runtime or suite server is needed.

For graphical relay setup, run `./rabbithole-config.sh` (also the default for
`./configrabbithole.sh`). This standalone TargetBuilder-style wizard provides
stepwise configuration and provider/relay connection tests; VS Code is optional
until applying editor settings. See the [configuration guide](docs/CONFIGRABBITHOLE.md)
for requirements and terminal compatibility.

New to the extension? Follow [RabbitHole for VS Code: get started](docs/VSCODEGETSTARTED.md)
for installation and provider setup. Use the graphical configuration wizard
for relay files, model profiles, connection checks, optional local inference,
and configuration backup/restore. The wizard can also be launched without a
graphical session with `./configrabbithole.sh --cli`.

### Highlights

- **Direct Provider or Optional Relay**: Connect to any OpenAI-compatible endpoint (API keys stored in VS Code `SecretStorage`) or an existing local suite relay.
- **Plan / Build Execution Modes**: `plan` mode restricts the agent to read-only inspection (`read_file`, `code_symbols`, `web_search`, `rag_search`, etc.); `build` mode enables approved edits and commands.
- **Resource Browser (`⊞`)**: Inspect **Memory**, **Skills**, **Agents**, **Tools**, and **Workflows** in a tabbed drawer, search across items, **disable/enable per session**, set the active session agent persona, and **edit instructions/memory inline** per session.
- **Context Compression (`⊟`)**: One-click history compaction (`HistoryContext`) with live event/character budget tracking and exact `read_history` retrieval offsets.
- **Multimodal & Document Attachments**: Attach text/code files, `.pptx`, `.docx`, `.xlsx`, `.pdf`, `.svg`, and `.png`/`.jpeg` images directly to chat; office/PDF/SVG files are extracted to text for model processing while images are sent as native media parts.
- **Default `nodejs` & `python3` Tools**: Execute inline snippets (`code`) or workspace scripts (`path`) under `allowCommands` and `allowedCommands` guardrails.
- **Research & RAG Configuration**: Use the sibling **RAG Integrations** Activity Bar view to activate one of ten providers, manage remote records, adapt and upsert staged source content, and export JSONL. The agent's `rag_search` remains query-only; profiles and credentials stay separate from the Agent Multiplexer.
- **Isolated task worktrees**: Prepare tasks from local HEAD, the origin default branch, or a GitHub-compatible pull request head; inspect diffs, browse task files, and selectively apply reviewed hunks or merge a task branch.
- **Task orchestration and integrations**: Configure dependencies, reusable task templates, team plans, built-in or external CLI agents, and optional MCP clients for drafting and updating tasks. Queue and run actions remain explicitly reviewed.
- **Guardrails & Lifecycle**: Per-action terminal review (`codingagent.commandReview`), verification command binding, LoopGuard, workspace snapshots with rollback, `spawn_agent` subagents, `decisionMode` (`auto` / `assist` / `gate`), model handoff (`shadow` / `auto`), and exportable result ZIPs.

### Build & Package VSIX

```sh
./build.sh vscode --install-deps   # omit --install-deps after first run
# Output: dist/vscode/codingagentlib-<target>-<version>.vsix
```

See [codingagentlib/vscode/README.md](codingagentlib/vscode/README.md) for all commands, settings, and architecture details.

---

## Coding Agent SDKs · Python, JavaScript/TypeScript, Rust

[`codingagentlib/`](codingagentlib/README.md) provides related, protocol-driven coding-agent runtimes in three languages. Shared concepts and selected protocols are documented across the SDKs; optional features and host integrations differ by language and runtime:

| SDK | Package / Crate | Runtime & Highlights | Guide |
| --- | --- | --- | --- |
| **Python** | `codingagentlib` (`python3 -m pip install ./codingagentlib`) | Workspace `Runtime`, `Agent`, `ReactAgent`, beyond-ReAct orchestrators, managed Python environments/scripts, memory architectures, research and optional protocols | [Python & HOWTO](codingagentlib/README.md#howto) |
| **JavaScript / TypeScript** | `codingagentlib` (CommonJS and browser scripts) | Portable agent core, optional `LocalRuntime` adapter and integrations; browser scripts and Node modules have distinct entry points | [JS/TS Reference](codingagentlib/README.md#howto) |
| **Native Rust** | `codingagentlib` (`codingagentlib/rust/Cargo.toml`) | Independent native runtime, portable core, and selected research, orchestration and protocol integrations without Python/Node dependency | [Rust Crate](codingagentlib/rust/README.md) |

### Core SDK Capabilities

- **ReAct & Beyond-ReAct Orchestrators**: `ReactAgent`, `TreeSearchAgent`, `CodeActAgent` / `CodeActREPL`, `AgentlessPipeline`, `StateGraph`, `PlannerExecutorAgent`, `HybridPlanReflexionAgent`, `MultiAgentOrchestrator`, and `ReflexionLoop`.
- **Default Tools & Dynamic Tool Creation**:
  - Workspace & code intelligence: `read_file`, `read_files`, `parallel_read`, `apply_edits`, `apply_patch`, `code_symbols`, `code_definition`, `code_references`, `code_diagnostics`, `git_status`/`git_diff`/`git_log`.
  - Execution & custom tools: default `nodejs` and `python3` tools, `run_command`, `run_script`, `start_process`/`write_stdin`/`stop_process`, and dynamic reusable tools (`tool_save`, `tool_list`, `tool_read`, `tool_run`, `python_tool_save`, `workflow_save`).
- **Layered & Graph Memory**: `MemoryManager`, `StructMemStore`, `EggentEpisodicGraph`, `AMemNetwork`, `MagmaMultiGraph`, `GamMemoryEngine`, and `ProjectKnowledge` ontology/dependency graphs.
- **Managed Python work**: The Python SDK can create managed virtual environments, run inline or reusable scripts with declared dependencies, and retain searchable scripts and structured artifacts.
- **Portable conversation archives**: The JavaScript, Python and Rust SDKs share the versioned Wisper format, migrate legacy suite-chat archives, and export session events as inert reference history. See the [Wisper contract](specs/WISPER-SPEC.md) and [SDK API](codingagentlib/SDK.md#wisper-conversation-archives).
- **Model Routing & Supervision**: `decisionMode` (`auto` / `assist` / `gate`), `ModelHandoff`, `create_model_mosaic`, and `independentReview`.
- **Interoperability & Telemetry**: MCP stdio/HTTP clients and servers, A2A delegation, ACP / SSE / AG-UI streaming, and OpenTelemetry GenAI tracing.

### Project-Level Multi-Agent Flow Guidance

Future multi-agent flow work is guided by the repository [Flow Architect](.agents/agents/flow-architect.md) and [Flow Auditor](.agents/agents/flow-auditor.md) profiles, with the [flow creation skill](.agents/skills/multi-agent-flow-creation/SKILL.md) and [flow review skill](.agents/skills/multi-agent-flow-review/SKILL.md). Root `AGENTS.md` points flow authors to these assets; they guide host-launched agents and do not start agents or grant permissions. Game-oriented reusable personas and skill examples live under [`codingagentlib/examples/agents/`](codingagentlib/examples/agents/) and [`codingagentlib/examples/skills/`](codingagentlib/examples/skills/).

### Quickstart

```sh
# Python SDK & CLI
python3 -m pip install ./codingagentlib
python3 -m codingagentlib --workspace /absolute/path/to/workspace

# Native Rust SDK (no Python required)
cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml

# Build distributable SDK packages
./build.sh sdks --install-deps
```

### Embedded Two-View SDK Example (`EmbeddedAgent`)

The [two-views example](codingagentlib/examples/two-views/README.md) runs a shared browser UI backed interchangeably by `EmbeddedAgent` in **Python**, **JavaScript/TypeScript**, or **Native Rust**:

```sh
python3 codingagentlib/examples/two-views/serve.py python      # or: javascript | rust
```

Open **http://127.0.0.1:8765** (set `TWO_VIEWS_MODEL_URL`, `TWO_VIEWS_MODEL`, and optional `TWO_VIEWS_API_KEY` for live OpenAI-compatible models; deterministic fixture mode works offline).

---

## Internet Research & RAG Module

All three SDKs and the VS Code extension include an isolated **Research Module** designed to keep raw web/database payloads out of the primary coding context window:

- **`web_search` & `web_fetch`**: SSRF-guarded (`ERR_BLOCKED_URL` on loopback/private/link-local/cloud metadata IPs and non-HTTPS schemes, max 3 validated redirects), clean HTML-to-Markdown/code/text extraction, and BM25 heading-chunked `focus_truncate` (`max_chars` up to 25,000).
- **`rag_search` (State-of-the-Art RAG Backends)**: Optional querying of **Qdrant**, **Pinecone**, **Weaviate**, **Chroma**, **Milvus**, **pgvector**, **Elasticsearch**, **OpenSearch**, **LanceDB**, **FAISS**, and **custom** HTTP endpoints in `hybrid`, `dense`, `sparse`, or `rerank` mode, with optional `/v1/embeddings` query vector resolution.
- **VS Code RAG Integrations view**: The host separately provides user-approved provider record CRUD and chunk upserts; these mutations are not exposed as agent tools. See the [provider content management guide](codingagentlib/vscode/README.md#rag-integrations-view) for native REST and gateway requirements.
- **Context Firewall (`summarize_research` & `run_research`)**: Wraps retrieved chunks in `<untrusted_web_content>` / `<untrusted_rag_content>` delimiters, filters prompt-injection directives, enforces hard `max_tool_calls` budgets (`partial_budget_exhausted`), and distills 1–5 sources into a typed `ResearchBrief`.

---

## Exemplary Implementations · The 20 Local-First Apps

This repository also ships **20 local-first single-page apps (`TLAL OS`)** as exemplary end-to-end applications built around the Coding Agent SDK, shared AI chat (`shared-ai/`), shared workspace/virtual disk (`shared-suite/`), and the local Python relay (`server/`).

### Get Started with the Exemplary Suite

```sh
git clone https://github.com/BDUG/jitapps.git
cd jitapps
python3 server/server.py
```

Open **http://127.0.0.1:8000/** for the desktop launcher and **http://127.0.0.1:8000/relay** to configure AI providers.

The server and relay run locally; configure a provider in `/relay` before using
features that send requests to an AI service. The suite can be explored without
the optional Tauri package. See the [server guide](server/README.md) for relay
configuration and operation details.

The launcher catalog can be searched by app name, category, or description and
filtered by category, including **Your apps** for locally installed custom
tools. Custom app cards include a settings action; clearing a search resets
both the query and category filter.

### Shared workspace features

The apps share a browser-local workspace layer in addition to their individual
editors:

- **Virtual disk**: Move supported files between apps, preserve folder trees,
  and back up or restore the complete disk with a versioned ZIP. Storage is
  local to the browser profile and origin; it does not sync through the relay.
- **Workspace tools**: Open the Ctrl/Cmd+K command palette for recovery points,
  portable project backups, reviewed find-and-replace, document preflight,
  selective change review, successive-review comparison, field-aware
  inventories, and portable offline review reports.
- **Cross-app work**: Use shared notes and task lists, review findings, reusable
  templates and native catalogues, and portable worklists. The Content hub
  publishes searchable app snapshots and supports reviewed integration into
  another app.
- **Custom apps and sharing**: Install sandboxed project apps from codeiX, or
  transfer files between computers with the magic-wormhole flow.

See the [shared suite guide](shared-suite/README.md) for storage boundaries,
import/export formats and feature-specific limits. Shared AI chat also supports
reviewed proposals with Undo, structured task briefs, reusable prompt workflows,
attachments, and handing a task to the coding agent; see the
[shared AI guide](shared-ai/README.md).

The local server includes more than the model relay: it provides a local
SuiteDB document/vector/graph API, optional model hosting and local inference
management, and a Rust MCP task tracker bridge for the VS Code Agent Multiplexer. These services
are separate from the browser virtual disk and from RabbitHole's optional shared
session database. See the [server guide](server/README.md) for setup and
qualification details.

| App | Open | Main capabilities |
| --- | --- | --- |
| **[codeiX](webapps/codeiX/README.md)** | [/webapps/codeiX/](webapps/codeiX/) | Project files, code search/editing, local-workspace integration, coding-agent execution (`nodejs`, `python3`, `run_command`), and source/Tauri 2 ZIP export. |
| **[shelliX](webapps/shelliX/README.md)** | [/webapps/shelliX/](webapps/shelliX/) | Goal-driven AI shell with allowlisted server commands, retained stdout/stderr, history search, and saved sessions. |
| **[automatextiX](webapps/automatextiX/README.md)** | [/webapps/automatextiX/](webapps/automatextiX/) | Visual workflow canvas connecting transforms, AI calls, durable bounded Coding Agent tasks, virtual-disk files, web requests, and allowed local commands. |
| **[reportiX](webapps/reportiX/README.md)** | [/webapps/reportiX/](webapps/reportiX/) | Source discovery, public-page crawling, source libraries, cited comparison reports, and SVG charts. |
| **[mergiX](webapps/mergiX/README.md)** | [/webapps/mergiX/](webapps/mergiX/) | Compare text/binary files and folders, review line hunks, three-way merge, and semantic AI merge proposals. |
| **[cncfiX](webapps/cncfiX/README.md)** | [/webapps/cncfiX/](webapps/cncfiX/) | CNCF landscape diagram builder with categories, maturity levels, catalog, and SVG/PNG/YAML/JSON export. |
| **[markiX](webapps/markiX/README.md)** | [/webapps/markiX/](webapps/markiX/) | Visual and source editing for Markdown and reStructuredText with outline, templates, and MD/RST/HTML export. |
| **[formiX](webapps/formiX/README.md)** | [/webapps/formiX/](webapps/formiX/) | Formula notebooks with live LaTeX previews, templates, symbols, and SVG/LaTeX/JSON export. |
| **[colabriX](webapps/colabriX/README.md)** | [/webapps/colabriX/](webapps/colabriX/) | Collaborative whiteboards with notes, shapes, connectors, frames, voting, timers, and magic-wormhole sharing. |
| **[designiX](webapps/designiX/README.md)** | [/webapps/designiX/](webapps/designiX/) | Multi-page graphic design with templates, brand kits, layers, and SVG/PNG/WebP/PDF export. |
| **[graphiX](webapps/graphiX/README.md)** | [/webapps/graphiX/](webapps/graphiX/) | Editable SVG shapes, paths, text, groups, layers, and SVG/PNG export. |
| **[photiX](webapps/photiX/README.md)** | [/webapps/photiX/](webapps/photiX/) | Raster-image effects, selections, and generative fill/expansion/editing via OpenAI-compatible image endpoints. |
| **[sketchiX](webapps/sketchiX/README.md)** | [/webapps/sketchiX/](webapps/sketchiX/) | Connected diagrams, UML/SysML/GSN modes, and draw.io/SVG/PlantUML/PPTX/VSDX interchange. |
| **[mindiX](webapps/mindiX/README.md)** | [/webapps/mindiX/](webapps/mindiX/) | Hierarchical mind maps with notes, task metadata, and JSON/draw.io/SVG/PPTX export. |
| **[projectiX](webapps/projectiX/README.md)** | [/webapps/projectiX/](webapps/projectiX/) | Tasks, milestones, dependencies, resources, Gantt scheduling, and MS Project XML/XLSX/SVG export. |
| **[textiX](webapps/textiX/README.md)** | [/webapps/textiX/](webapps/textiX/) | Rich text documents with headings, tables, embedded snapshots, and DOCX/PDF/HTML/Markdown interchange. |
| **[presentiX](webapps/presentiX/README.md)** | [/webapps/presentiX/](webapps/presentiX/) | Slide decks with speaker notes, presentation mode, and PPTX interchange. |
| **[sheetiX](webapps/sheetiX/README.md)** | [/webapps/sheetiX/](webapps/sheetiX/) | Spreadsheets with formulas, multiple sheets, sorting, and XLSX/CSV/JSON interchange. |
| **[vidiX](webapps/vidiX/README.md)** | [/webapps/vidiX/](webapps/vidiX/) | Layered timelines, clips, drawing frames, motion presets, and animated GIF/SVG/video export. |
| **[muxiX](webapps/muxiX/README.md)** | [/webapps/muxiX/](webapps/muxiX/) | Configure and review durable Coding Agent tasks with bounded DAG execution and VS Code board interchange. |

### Application screenshots

[![TLAL OS desktop application launcher](assets/screenshots/desktop.png)](assets/screenshots/desktop.png)

| | |
| --- | --- |
| **[codeiX](webapps/codeiX/README.md)**<br>[![codeiX workspace](assets/screenshots/codeiX.png)](assets/screenshots/codeiX.png) | **[shelliX](webapps/shelliX/README.md)**<br>[![shelliX AI shell](assets/screenshots/shelliX.png)](assets/screenshots/shelliX.png) |
| | **[graphiX](webapps/graphiX/README.md)**<br>[![graphiX workspace](assets/screenshots/graphiX.png)](assets/screenshots/graphiX.png) |
| **[colabriX](webapps/colabriX/README.md)**<br>[![colabriX whiteboard](assets/screenshots/colabriX.png)](assets/screenshots/colabriX.png) | **[designiX](webapps/designiX/README.md)**<br>[![designiX workspace](assets/screenshots/designiX.png)](assets/screenshots/designiX.png) |
| **[photiX](webapps/photiX/README.md)**<br>[![photiX workspace](assets/screenshots/photiX.png)](assets/screenshots/photiX.png) | **[sketchiX](webapps/sketchiX/README.md)**<br>[![sketchiX workspace](assets/screenshots/sketchiX.png)](assets/screenshots/sketchiX.png) |
| **[mindiX](webapps/mindiX/README.md)**<br>[![mindiX workspace](assets/screenshots/mindiX.png)](assets/screenshots/mindiX.png) | **[projectiX](webapps/projectiX/README.md)**<br>[![projectiX workspace](assets/screenshots/projectiX.png)](assets/screenshots/projectiX.png) |
| **[textiX](webapps/textiX/README.md)**<br>[![textiX workspace](assets/screenshots/textiX.png)](assets/screenshots/textiX.png) | **[presentiX](webapps/presentiX/README.md)**<br>[![presentiX workspace](assets/screenshots/presentiX.png)](assets/screenshots/presentiX.png) |
| **[sheetiX](webapps/sheetiX/README.md)**<br>[![sheetiX workspace](assets/screenshots/sheetiX.png)](assets/screenshots/sheetiX.png) | **[vidiX](webapps/vidiX/README.md)**<br>[![vidiX workspace](assets/screenshots/vidiX.png)](assets/screenshots/vidiX.png) |
| | **[automatextiX](webapps/automatextiX/README.md)**<br>[![automatextiX workspace](assets/screenshots/automatextiX.png)](assets/screenshots/automatextiX.png) |
| **[reportiX](webapps/reportiX/README.md)**<br>[![reportiX workspace](assets/screenshots/reportiX.png)](assets/screenshots/reportiX.png) | **[markiX](webapps/markiX/README.md)**<br>[![markiX markup studio](assets/screenshots/markiX.png)](assets/screenshots/markiX.png) |
| **[formiX](webapps/formiX/README.md)**<br>[![formiX formula studio](assets/screenshots/formiX.png)](assets/screenshots/formiX.png) | **[cncfiX](webapps/cncfiX/README.md)**<br>[![cncfiX CNCF landscape studio](assets/screenshots/cncfiX.png)](assets/screenshots/cncfiX.png) |
| **[mergiX](webapps/mergiX/README.md)**<br>[![mergiX compare and merge](assets/screenshots/mergiX.png)](assets/screenshots/mergiX.png) | |
### Optional Tauri 2 Desktop

Package the desktop launcher, all 20 exemplary apps, and a frozen Python server sidecar with [`desktop-tauri/`](desktop-tauri/README.md):

```sh
./build.sh desktop --install-deps
```

---

## Build and Verification

```sh
# Build & test VS Code extension (.vsix in dist/vscode/)
./build.sh vscode

# Build Python & JS/TS SDK packages (dist/)
./build.sh sdks

# Rust SDK (portable core & full native runtime)
cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react
cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --lib --test native

# Python SDK & server tests
python3 -m unittest discover -s codingagentlib -t . -p 'test_*.py'
python3 -m unittest discover -s server -t . -p '*_test.py'

# JavaScript SDK & Suite checks
node --test codingagentlib/javascript/internet-research-test.cjs
node codingagentlib/javascript/core-test.cjs
node scripts/verify-suite.cjs

# Configuration archive and integration inventory
node scripts/verify-configmanager.cjs
```

For the repository's focused verification gates and complete commands, see
[AGENTS.md](AGENTS.md). These commands cover automated checks; they do not by
themselves establish live provider compatibility, desktop rendering or
installed-extension behavior.

For the guided route through maintained chapters and references, see the [documentation book](docs/BOOK.md).

## Configuration backup and restore

Use `./configmanager.sh collect "$HOME/tlal-settings.config.zip" --vscode --browser-origin http://127.0.0.1:8000`
to collect suite/RabbitHole settings and API keys into one private ZIP. Use
`./configmanager.sh restore ARCHIVE --dry-run` to review a restore, then add
`--overwrite` and the archive's browser/editor flags to restore it. Archives
contain plaintext credentials. See the [configuration manager guide](docs/CONFIGMANAGER.md)
for coverage, custom paths, environment activation and maintenance requirements.

Run `./localrelayinference.sh` for an optional named configuration backup followed by
local relay + pinned Hugging Face LFM3 startup and RabbitHole configuration.
See [all parameters and actual VS Code screenshots](docs/LOCALRELAYINFERENCE.md).
