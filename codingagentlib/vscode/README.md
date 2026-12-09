# RabbitHole · Native VS Code extension

New users: [Quick start and essential configuration](../../docs/VSCODEGETSTARTED.md).

A standalone VS Code coding agent built on [codingagentlib's native Rust runtime](../rust/README.md). VS Code's extension host provides JavaScript execution; the platform-specific native worker is bundled in the VSIX. Model requests default to the local suite relay at `http://127.0.0.1:8000/api/chat`; an OpenAI-compatible chat-completions provider or browser web provider can be selected instead.

## Build and install

Prerequisites for building from source: Node.js 22+, npm and a stable Rust/Cargo toolchain. Use the platform/architecture of the VS Code extension host. A remote SSH/container workspace runs the extension on the remote host, which needs its matching package.

```sh
cd codingagentlib/vscode
npm ci
npm run verify
npm run package -- --target linux-x64
code --install-extension rabbithole-linux-x64-0.30.0.vsix
```

On Windows x64 use `--target win32-x64`; on macOS use `darwin-arm64` or `darwin-x64`. Build on the corresponding OS/architecture; the build script compiles and copies the host worker. This is not an automatic cross-compilation pipeline. Set `CARGO` to an absolute Cargo executable if it is not on PATH. No Rust compiler is needed to run an installed VSIX. Packages are local artifacts; the build does not publish to the Marketplace. The `bdug` publisher identifier is metadata, not a claim of Marketplace publication.

The development packaging tool is VSCE 4.x (Node.js 22+). Its scoped `minimatch`
override selects the patched 11.x line; keep the lockfile and archive/ignore-rule
checks together when updating it. These development dependencies are excluded
from the installed extension. `npm audit` describes known dependency advisories,
not a security audit of the extension's own code.

Alternatively choose **Extensions → … → Install from VSIX**. To debug from source, build the worker then launch VS Code with `code --extensionDevelopmentPath=/absolute/path/to/codingagentlib/vscode /absolute/workspace`.

## Use

1. Open and trust a filesystem workspace. For multi-root workspaces, select the root when prompted. Virtual filesystem workspaces and browser-only VS Code are unsupported.
2. The default provider is **Suite relay** at `http://127.0.0.1:8000/api/chat`. Start the suite server and configure its active provider at `/relay`, or run **RabbitHole: Configure Model Provider** to select a different connection. For a direct API, choose **OpenAI-compatible provider** and enter its HTTPS chat-completions endpoint, model and API key. The key is stored in VS Code SecretStorage, separately for each provider origin. A blank key preserves a stored key; an unauthenticated local endpoint may use no key. Loopback HTTP is supported.
3. Open **RabbitHole: Open Chat**, **RabbitHole: Reveal Chat View**, or select the status-bar **RabbitHole** button. Describe a goal. Edits and commands are disabled by default. To allow commands, first configure `codingagent.allowedCommands` with the exact executable names/paths you trust, then check **Allow commands**. If the Chat view was hidden from its view menu, run VS Code's **View: Reset View Locations**, then open RabbitHole again.
4. Choose **Start new run**. Review the workspace, edit permission and actual executable allowlist in VS Code's confirmation dialog. Nothing is sent to the model or edited until you approve. Save dirty files before proceeding. File-tool edits apply directly to disk after approval, and the agent observes the actual result before planning again.
5. Watch the plans, observations and foldable live trace. Questions pause the run; enter your answer and choose **Resume / send follow-up**. Runs pause after 500 steps by default, configurable to 1–500. **Stop** aborts provider requests and signals the native worker even during a command. Approval is requested again on resume, with the saved session's permissions.
6. Select a changed file for its file-tool recovery comparison. Commands/external edits without recovery images show a captured current-file snapshot with a notice; a fabricated baseline is not shown. Review the changes with your normal VS Code/Git tools.
7. Use **Export result ZIP** for files, scripts, observed evidence and logs, including after completion. **Saved sessions** loads a run from private workspace storage. Paused runs can resume after VS Code restarts; completed runs require a new run.

Enter `/goal <task>` to run in Build mode with a 500-step budget and autonomous uncertainty resolution. Goal mode is saved with the session and remains active when it resumes. If the model proposes asking you a question, RabbitHole retries the same step up to three times with instructions to inspect available evidence and choose the safest useful permitted path. It pauses without presenting that question if no safe next action is found. Run approval, edit and command permissions, executable allowlists, guardrails, and verification still apply.

### Paused-session answer drafts

When a saved Coding Agent session is waiting for an answer, **Ask AI to suggest an answer** uses the selected session provider and bounded, secret-redacted transcript in a separate request with no tools. RabbitHole puts the proposed reply in the composer for review and editing. It does not answer or resume the session; choose **Resume / send follow-up** and complete the normal run approval to continue. The action is unavailable for web-only providers.

The Multiplexer **Answer question** prompt offers the same kind of AI draft using that task's configured model and saved session. The response is editable and remains a draft until accepted, after which the normal run approval still applies. Paused, failed and interrupted built-in tasks also offer **Ask AI to suggest a resolution** and the temporary **Resolution dialog**; these use bounded saved-session context without tools or board writes. Only an explicit resume action submits a reply. Web-only providers do not support these actions.

After a completed saved-session turn, RabbitHole can suggest up to three context-grounded next prompts, each up to 600 characters. The composer shows compact suggestion tiles; hover or focus exposes each full prompt. Suggestions stay visible beside an existing composer draft. Press Tab to preview and select one; further Tab presses cycle suggestions, and clicking a tile previews it directly. Preview temporarily replaces the draft; Ctrl/Cmd+Z restores the text that was there before preview. Press Return to accept the suggestion as an editable draft, then Return again to send it through the normal session flow. Completed-session suggestions are stored in VS Code workspace state and return when that same completed session is reopened, including after an editor restart. If a completed session has no saved suggestions, **Suggest next steps** offers an explicit way to request them; reopening never triggers a provider request by itself. Starting another turn invalidates the previous suggestions. Suggestions never send automatically. The extension requests them with a separate no-tools model call using the saved session mode and handoff role to select the matching Planning, Primary or Continuation purpose model. It uses a secret-redacted session transcript bounded to 24 KB, preserving the original goal, user turns and open assistant questions before filling remaining space with recent events. It adds read-only local Git branch/change facts and, when GitHub CLI can answer without prompting, bounded pull request and check status. Missing host data remains explicitly unknown. The model is instructed to make each prompt self-contained and actionable, ground file/command/test references in supplied evidence, and return no suggestions when there is no useful next step. Unsupported routes and unavailable context produce no suggestions.

For coding-agent skills, RabbitHole retrieves relevant skills from the shared codeiX profile by default when the local suite server is running at `http://127.0.0.1:8000`. Set `codingagent.skillsCatalogUrl` to another loopback suite-server URL if needed. The extension also bundles all 78 skills in the server-seeded codeiX profile for offline use, from pinned MIT source revisions. It selects up to four prompt-relevant skills within the context budget, falling back to the six core planning, verification, debugging, test-driven-development, security, and frontend skills when no description matches. The checked-in snapshot includes source attribution, revision and content hashes; check it with `node scripts/sync-codeix-default-skills.cjs --check` from `codingagentlib/vscode`, or refresh it with `node scripts/sync-codeix-default-skills.cjs` after reviewing the seed's pinned source licenses. A live profile takes precedence when available; search results are resolved to hash-pinned document text through the catalog read API, and the bundled skill text is used if the catalog cannot be reached. Both paths enforce the UTF-8 context-byte limit; skill text is reference context, and workspace-local skills continue to work independently. Selected shared skill names appear in the run approval summary before inference, and the same bounded skill text is included for built-in Chat and Multiplexer runs. Delegated child agents inherit the selected run’s skill guidance while receiving their own persona and no added permissions. Skill instructions do not grant tools or permissions.

Revision-pinned codeiX skills imported from an automatextiX Agent workflow stay distinct from workspace skills in the Multiplexer task editor. Before approval, the extension reads each exact catalog ID with its SHA-256 content hash; changed or unavailable pins fail closed. Saving the task retains those references, and unchecking a pin removes it. AutomatiX export preserves these pins without copying provider credentials.

The extension checks Workspace Trust and uses the native executable allowlist and per-session permissions. Commands execute with the extension host account's OS permissions; the allowlist is not an OS sandbox. File tools reject traversal, symlink paths and private runtime directories. Unsaved edits in open workspace documents pause model actions so they can be saved before retrying; external processes can still modify files. Use Git/backups for recovery, especially for command side effects.

Guardrails run around provider traffic and proposed actions. RabbitHole redacts
common API tokens, bearer values, private-key blocks and values stored under
credential-like field names from model requests, model responses and
user-visible notifications, and blocks common destructive command forms before
action review or execution. Native session receipts retain the underlying user
and tool data for audit, so protect the workspace runtime directory. These
bounded rules supplement Workspace Trust, run approval, tool permissions and
command allowlists; they do not sandbox processes.

## Multiplexer relay profiles

Built-in Multiplexer tasks use enabled profiles reported by the local Suite relay (`/api/health`); each request pins the chosen `profileId` and current profile revision so the relay owns the upstream model and credentials. Team planning uses the relay active profile for all three planning rounds. External CLI tasks keep their own provider behavior. Use **Migrate models to relay profiles…** in Multiplexer More tools to map existing built-in tasks; the wizard previews the task count and clears per-task model overrides after confirmation. This does not change RabbitHole's Coding Agent provider settings.

## Settings and storage

### RAG Integrations view

Open the **RAG Integrations** Activity Bar view or run **RabbitHole: Open RAG Integrations**. It manages saved connection profiles for Qdrant, Pinecone, Weaviate, Chroma, Milvus, pgvector, Elasticsearch, OpenSearch, LanceDB and FAISS. The current native `rag_search` tool uses one active provider at a time; **Activate provider** switches the existing Coding Agent connection and enables research plus RAG search. The tool switch disables RAG search without changing the saved connection. API keys entered in this view are stored in VS Code SecretStorage and associated with the provider endpoint origin. Existing `codingagent.research.rag.apiKey` settings are migrated to SecretStorage when their provider is activated.

RAG search treats retrieved text as untrusted reference material. The view configures endpoint, collection/index, namespace, search mode, result count, score threshold and an optional OpenAI-compatible embedding endpoint/model. Retrieval, content-management and content-write embedding keys are stored separately in VS Code SecretStorage; native agent retrieval uses the retrieval key. The content endpoint and content key are optional and default to the provider endpoint and retrieval key; the content-write embedding key also defaults to the retrieval key. Provider record pages can be reduced from 100 to 10 records to fit large chunks within the 4 MiB response limit; requests time out after 30 seconds.

**Manage provider records** can browse, edit, create and delete records in Qdrant, Pinecone, Weaviate, Chroma, Milvus, Elasticsearch and OpenSearch using their HTTP APIs. Pinecone browsing requires a serverless index. Qdrant, Pinecone, Chroma and Milvus writes need the configured embedder; Weaviate can use a server-side vectorizer. Milvus direct writes expect a numeric `id` primary key, a `vector` field, and `title`, `text`, `content` and `source` fields; the selected namespace is treated as a partition. Edit/save and staged-source writes require explicit button actions; deleting a remote record opens a confirmation dialog.

pgvector, LanceDB and FAISS use **HTTP gateway adapter** mode by default because they do not share a standard JSON HTTP CRUD API. pgvector is a PostgreSQL extension, FAISS is a library, and LanceDB REST writes use Arrow IPC. A gateway must implement `POST /records/list`, `/records/upsert` and `/records/delete` on the separate content endpoint. List requests include `{ provider, collection, namespace, limit, cursor }` and return `{ records: [{ id, title, text, source, metadata }], nextCursor }`; upsert requests include `records` (with optional numeric `vector` arrays), and delete requests include `ids`. Gateway authentication uses the content-management API key as a Bearer token. Gateway code must enforce provider-side authorization and use parameterized database operations.

The **Content Preparation** panel keeps editable source copies in private VS Code extension storage for the selected workspace. **Add files or folders** reads local UTF-8 text files only; it skips symlinks, generated/dependency directories, unsupported formats and files larger than 800 KB, and stages at most 100 sources of 200,000 characters each within the 8 MiB library limit. Folder discovery is capped at 5,000 candidates. No imported file is executed. Staged entries retain a workspace-safe display path and a private hash of the source path so later imports refresh the same source.

Choose one or more saved provider profiles under **Index into**; this selection is independent of the single active provider used by `rag_search`. **Ask Coding Agent to propose** sends bounded excerpts (up to 18,000 characters per file and 42,000 characters per analysis batch) to the configured Research & RAG model. It has no tools and returns per-file strategy, size, overlap and rationale. Markdown headings, code declarations and paragraphs are split deterministically by the host; model output never supplies chunk text or boundaries. Review and accept the proposal before previewing or indexing. Changed sources invalidate their saved proposal. The fallback character chunk settings remain available without model advice.

Selecting **Run read-only workers on the local Suite relay** creates one read-only relay Coding Agent session per analysis batch, with edits and commands disabled and no tools supplied to the model request. A modal confirmation explains that selected excerpts are sent to the relay and retained in its session history. Worker sessions are saved by the relay; cancelling or failing analysis requests cancellation and does not index content. Direct model analysis uses the configured Research & RAG model without creating a relay session.

**Index selected sources** builds stable-ID chunks once and upserts them sequentially into each selected configured database profile after a modal confirmation. A later provider failure does not roll back earlier writes; the error identifies completed destinations and no target is automatically retried. Repeating an index replaces records with the same IDs, while obsolete chunk IDs remain and can be removed from the provider-record list. Deleting a staged source does not delete remote chunks. Export creates a provider-neutral JSONL bundle and does not write to a database. The native `rag_search` tool remains query-only.

### Shared database for RabbitHole and the Agent Multiplexer

Run **RabbitHole: Configure Shared Database** from the Command Palette and
select Qdrant, Weaviate, OpenSearch or Elasticsearch. The database-backed VS Code filesystem is an opt-in editor path: use **RabbitHole: Migrate Local Data**, then **RabbitHole: Open Database-Backed Workspace**. It commits editor writes before updating the local mirror. Terminals and external processes remain local-first, and cross-install writes have no atomic fencing. The wizard validates the
endpoint and initializes the versioned record schema; Qdrant servers must be
version 1.17 or newer and Weaviate servers 1.20 or newer. Qdrant writes use
strong ordering and all-replica reads; Weaviate object operations request
`consistency_level=ALL`. Remote endpoints require
HTTPS; credentials are kept in VS Code SecretStorage. Use the same tenant and
workspace IDs on every install that should collaborate. Those IDs partition
records but are not an authorization boundary: restrict each credential with
provider-side collection/index permissions. Shared-store credentials are scoped
to the provider and endpoint origin in SecretStorage, so a key for one database
is not reused when configuring another endpoint. Immutable board
revisions detect stale or concurrent updates; if two installs edit from the
same parent revision, saving stops and preserves both revisions for conflict
resolution. OpenSearch and Elasticsearch writes wait for search visibility
before read-back, so each immutable record can add refresh latency.
After connecting, the Extend Wizard offers **Migrate local work now** or
**Migrate later**. The first choice enters the same migration preview and
explicit confirmation flow as **RabbitHole: Migrate Local Data**; it does not
start copying until that second confirmation. Existing local files are
retained, and the migration journal supports reviewing and resuming interrupted
work.
Running Multiplexer tasks record their owning VS Code host session. Reopening
the shared board does not mark a task from another window or previous host
session interrupted. To recover a stale or older task with no owner ID, first
verify its host has stopped, then use
**Mark interrupted**; that action updates the board but cannot terminate remote
processes or undo their writes.

Use **RabbitHole: Migrate Local Data** to copy the current workspace's task
board, saved sessions, workspace source files, project memory, native worker
state, follow-up suggestions, reusable browser flows and ready task worktrees. Before writing, the
command previews file count and total bytes; project files such as `.env`,
agent prompts, scripts, skills, workflows and receipts are included. Git
metadata, active locks and temporary files are excluded. It records source
fingerprints and per-partition progress in an immutable migration journal,
verifies copied revisions and retains local files. Interrupted runs require an
explicit resume confirmation; changed source snapshots are reported for review.
A create-only database lock serializes migration attempts across installs; a
stale lock requires confirmation that its previous owner has stopped. Migration
enables shared mode only after every partition and the final source fingerprint
are verified. A failed migration keeps local-only mode when it was local before
the migration; completed database batches remain available for an explicit
resume. Migration does not provide an atomic cutover.
Weaviate shared storage requires filterable tenant/workspace/identity fields and
a filterable `contentHash`; older classes need an operator-managed reindex or
versioned-class migration, verified before the extension can write. Lock
recovery uses a tenant-scoped exact-match batch delete when that schema is
available.
When shared mode is configured, an absent remote Multiplexer board is treated
as an empty shared board; the private local board is not silently loaded.
An absent remote follow-up record likewise does not expose private local
suggestions. Migrate Local Data snapshots both local sources before remote state
is loaded, then imports the board, follow-ups and the rest of the install's work.

Use **RabbitHole: Open Database-Backed Workspace** after migration to open the
workspace through the `rabbithole-db` filesystem provider. VS Code reads then
come from shared revisions, and editor writes commit and verify a database
revision before the local mirror is updated. **RabbitHole: Open Local Workspace
Mirror** returns to the ordinary filesystem. Both commands require RabbitHole
and Multiplexer runs to be stopped. Terminals and external processes still use
the local mirror and synchronize after changes; this mode does not intercept
absolute paths or provide cross-install writer fencing. RabbitHole report exports
and Multiplexer JSON exports selected inside the shared workspace also commit
before updating the mirror; destinations outside the workspace remain regular
user-selected files. Exports cannot target excluded Git metadata or private
runtime paths.

Use **RabbitHole: Sync Shared Workspace Now** to drain pending filesystem
captures, commit changed files in bounded batches, and pull current revisions
for the open workspace, RabbitHole runtime, project memory, saved browser flows,
and ready Multiplexer task worktrees. It reports unresolved file conflicts and
leaves local bytes available when a database request fails.
A differing remote revision is
reported as a conflict. Use **RabbitHole: Resolve Shared Workspace Conflict**
to choose the local copy or one of the preserved database revisions. For task
boards, the command can merge concurrent changes to different task IDs from
their nearest common saved revision; edits to the same task remain an explicit
choice between saved board revisions. Follow-up suggestions for different
task IDs can also merge; competing suggestions for the same task and session
conflicts are resolved by choosing a saved revision.
Disabling database mode retains both copies.

This integration covers the Multiplexer task board, RabbitHole sessions,
opened-workspace files, project memory, prepared task worktrees, native worker
state and follow-up suggestions. Native `write_file`, `replace_text`,
`apply_edits`, `apply_patch` and `delete_file` actions append and
read back an immutable database revision before changing the local editor
mirror. Project-memory saves and deletes use the same database-first commit
boundary. Concurrent edits preserve both revisions and stop the write.
Multiplexer follow-up suggestions also verify their shared revision before
refreshing the local cache; failed shared commits do not persist a newer local
copy.
Managed script writes/deletes, revisioned skill/workflow/tool saves, and the
workspace skill and visual-workflow editor save/delete actions also commit
their file revisions before updating the runtime or workspace mirror.
Shared workspace and runtime data refresh before each model request and action;
visible conflicts pause the run until resolved. This does not provide atomic
cross-provider fencing. Shared mode records `workflow_run` status in the
database-checkpointed session; workflows containing local file-writing or
process steps are rejected because nested native execution cannot commit those
steps through the host mediator.
Reusable Multiplexer browser flows use a separate workspace database namespace
when shared mode is enabled. Saving, deleting and archive replacement commit
before updating the extension-storage mirror; list and replay refresh from the
shared head and stop on conflicts. Migration previews and imports local browser
flows as a journaled partition. Typed text is never persisted in a flow.
Multi-file patches append immutable file revisions and expose them together
through a read-back-verified `workspace_change_set` marker before the local
mirror is updated. Incomplete change sets stay hidden from pulls. This gives
the supported agent patch tool one visible commit point, although it does not
provide provider-level compare-and-set or atomic local filesystem replacement.
RabbitHole checkpoints its
session to the shared database before model work and after each completed tool
action; append-only snapshots reuse committed event pages. With shared mode
enabled, the Rust worker reads legacy local sessions but keeps new session
writes in memory. A failed checkpoint pauses the run before another action
without writing the new snapshot to the local session directory. Session
follow-up suggestions are included in those shared session revisions; the
workspace-state copy is only a local display cache, and migration imports it
with the session.
restore checks remote revision conflicts and imports a remote session when no
local copy exists. The opened workspace remains a local working mirror. Native
file tools and one-shot `run_command`, `run_script`, `nodejs` and `python3`
actions commit detected regular-file changes before updating that mirror.
Command staging starts from the synchronized database mirror (Git metadata is
copied locally); detected workspace changes are committed as database change
sets before materialization. Session memory findings and scratchpad mutations
also use database-backed runtime files. Commands run in a temporary workspace copy and their retained output is stored
through the runtime database mirror. They are still host processes, not an OS
sandbox: absolute paths or external resources can bypass the staging boundary.
Interactive child-process tools, reusable-tool execution and project-knowledge
tools are hidden and blocked in shared mode because their native paths write
outside the database mediator. The agent `package_results` tool is also hidden;
the user-facing **Export result ZIP** command stores the ZIP in shared runtime
storage before exporting it, and commits it database-first when the selected
destination is inside the workspace.
Shared-mode workflows containing file-writing or process steps are rejected;
read-only workflows remain available. In shared mode, external Multiplexer CLI
tasks run in a separate temporary Git worktree. Their file changes commit to
the database before they are pulled into the task worktree; a failed commit
retains the staged worktree for recovery. A detached run that outlives VS Code
is reconciled after its process is confirmed stopped; an interactive terminal
stage is also recovered after the terminal ends. Git metadata remains local,
and the CLI still runs as the host user without an OS sandbox. In a normal `file` workspace, editor writes still reach the local mirror before
watcher synchronization; the optional `rabbithole-db` filesystem mediates editor
writes first. A small
set of extension-only artifacts remains local. Watcher
events from a burst of file writes are grouped after every captured file has
a stable snapshot, then committed in bounded database change sets. A later
batch failure retains earlier committed batches and local bytes for retry.
Files above the 64 MiB per-file limit are skipped by background capture with a
visible status; the explicit migration preview still fails and identifies an
over-limit source file so the migration scope is clear.
Selected task-diff hunk adoption previews regular-file results in a temporary
Git worktree, commits those bytes as a shared change set, and then updates the
base Git index. Task branch merges prepare a no-fast-forward merge in a detached
worktree, commit its changed files as one shared change set, then update the
local base branch and index to that merge commit. Git refs/index/history remain
local, and a Git failure after the remote commit needs local Git recovery; the
database change set remains available.
Provider behavior and multi-install concurrency are not
production-qualified. See [the shared workspace store
contract](../../specs/REMOTE-WORKSPACE-STORE-SPEC.md) for the planned invariants
and current limits. Weaviate shared-store collections require native
multi-tenancy, with reads scoped in the database to a deterministic tenant per
tenant/workspace pair; existing non-multi-tenant collections require migration
to a new collection. All adapters create immutable revision records, but
provider record-level create-only operations do not atomically advance a
workspace head. Sibling revisions are surfaced when visible; installs can
temporarily see different heads during concurrent writes. Weaviate documents
eventual consistency and no transactions or serializability, so replicas may
need to converge before every install sees all revisions. Treat this as
conflict-preserving collaboration, not production-grade multi-writer
serialization.

| Setting | Default | Purpose |
| --- | --- | --- |
| `codingagent.endpoint` | `http://127.0.0.1:8000/api/chat` | Primary model endpoint. Defaults to the suite relay; HTTPS direct URLs and loopback HTTP are supported. |
| `codingagent.model` | `gpt-4.1` | Model/deployment for OpenAI-compatible transport. |
| `codingagent.transport` | `relay` | `relay` or `openai`. The default requires the local suite relay; direct mode does not. |
| `codingagent.headers` | `{}` | Up to 20 extra single-line headers for direct and relay requests, including API gateway credentials. Reserved transport headers are rejected. Values are plaintext in VS Code settings; per-role overrides accept the same map. |
| `codingagent.allowedCommands` | `["npm", "bash", "sh", "python", "python3"]` | Trusted executable names/paths, separate from per-run command approval. |
| `codingagent.skillsCatalogUrl` | `http://127.0.0.1:8000` | Loopback suite server used to retrieve live skills from the codeiX profile; bundled defaults remain available offline. |
| `codingagent.sharedStore.enabled` | `false` | Enable shared board, session, project memory, follow-up, workspace-file, managed-script, skill, workflow, reusable-tool and task-worktree storage (implementation preview; see qualification limits below). |
| `codingagent.sharedStore.provider` | `qdrant` | Qdrant, Weaviate, OpenSearch or Elasticsearch shared document store. |
| `codingagent.sharedStore.endpoint` | `""` | Database HTTP(S) endpoint. |
| `codingagent.sharedStore.collection` | `rabbithole_workspace` | Database collection or index containing versioned workspace records. |
| `codingagent.sharedStore.tenantId` / `workspaceId` | `""` | Stable opaque IDs that must match across collaborating installs. |
| `codingagent.maxSteps` | `500` | Pause interval, 1–500 planning steps. |
| `codingagent.includeDiagnostics` | `true` | Include fresh workspace diagnostics and editor metadata after run/resume approval. Changes apply on the next run/resume. |
| `codingagent.diagnosticsLimit` | `80` | Maximum diagnostics per turn, 1–200. Errors first; omission counts reported. |
| `codingagent.requestTimeoutSeconds` | `180` | Total model timeout per planning turn, including retry waits, 5–1800 seconds. |
| `codingagent.verificationCommands` | `[]` | Exact commands whose fresh successful native receipts are required for complete. Reviewed at run/resume approval. |
| `codingagent.compactHistory` | `true` | Select a retrievable model-history view while preserving the native audit. |
| `codingagent.historyBudgetCharacters` | `80000` | Soft history JSON-character budget, 8,000–500,000; preserved records may exceed it. |
| `codingagent.maxModelRetries` | `2` | Additional temporary-failure model attempts, 0–3; never tool retries. |
| `codingagent.multiplexerTaskTemplates` | `[]` | Up to 50 bounded, machine-global built-in task configurations. Creating one in a workspace makes a fresh draft; it never starts a task or carries workspace prerequisites, worktrees, sessions or results. |

Provider and executable settings use VS Code's machine setting scope. The setup wizard saves provider settings to global settings; API keys stay in SecretStorage, never in the webview, workspace settings, logs or model prompt. Extra gateway headers from `codingagent.headers` and per-role overrides are also sent on requests, but remain plaintext in VS Code settings because they do not have a SecretStorage path yet. The extension does not set an artificial output-token limit; truncated provider output is rejected before execution. Direct authentication currently uses a Bearer key and the chat-completions JSON API. Image, WAV/MP3 audio and PDF references use native multipart input when the selected provider supports those formats. Provider-specific OAuth, Azure `api-key` authentication, native provider tool-call execution and incremental provider streaming are not implemented. Multipart response text is supported; generated provider media is not previewed or persisted.

The status strip shows the selected provider and model. Use the **Provider** selector to choose the configured default, OpenAI-compatible API, suite relay, or any of the ten browser web providers. The choice is saved per session in VS Code workspace state; changing it while paused affects the next run/resume, and reopening a saved session restores its choice. With no active session, the selector sets the provider for the next new session. Global endpoint, model and credentials are not rewritten by this switch. OpenAI uses the configured OpenAI-compatible endpoint when that is the current default, otherwise the public OpenAI endpoint. The suite relay selects its active server-side model profile and uses the configured relay URL, defaulting to `http://127.0.0.1:8000/api/chat`. Web-provider choices use a visible browser and do not require API keys. Provider switches are disabled while a run is active.

Native sessions, scripts, recovery files, skills/workflows and tool receipts are materialized under `<workspace>/.codingagentlib-rust/`; with shared storage enabled, this directory is synchronized to a separate database partition before the worker starts and after agent tool actions. Active lock and temporary files are excluded. Agent Multiplexer task definitions and results live in `<workspace>/.codingagentlib/multiplexer/board-v1.json`, shared with the project and VS Code users. Board files are written atomically with private directory/file permissions on POSIX. Closing the chat panel leaves a running task active; **Stop** ends it, and deactivating the extension interrupts and closes its worker. A bounded panel trace is retained for display; original events remain in native sessions and ZIPs.

## Implementation and checks

- `src/extension.cjs`: VS Code commands, trust, permissions, SecretStorage, provider setup, comparisons and exports.
- `src/rag-integrations.cjs`, `src/rag-ingestion.cjs`, `src/rag-content-adapters.cjs` and `src/rag-integrations-view.cjs`: ten-provider profiles, separate SecretStorage credentials, active `rag_search` configuration, safe file/folder staging, Coding Agent chunk proposals, relay worker sessions, multi-profile indexing, provider-native and HTTP-gateway record CRUD, chunk preview and JSONL export.
- `src/model-routes.cjs`: session-scoped model-provider choices and transport routing.
- `src/controller.cjs`: multi-turn model/act/observe driver, budgets, follow-ups and cancellation.
- `src/guardrails.cjs`: build-copied JavaScript SDK guardrails used for redaction and destructive-command checks.
- `src/worker.cjs`: request-ID checked native subprocess transport, with out-of-band interruption.
- `media/`: theme-aware webview assets, including the nonce/CSP-protected RAG integrations view; credentials stay in the extension host and imported source text is rendered as text.
- `../rust/src/bin/codingagent-worker.rs`: standalone JSON-lines bridge over the native Rust library. Worker methods `package` and `changes` inspect paused/completed sessions without changing their status.

`npm run verify` builds the release worker and runs provider tests, a mocked VS Code host test with real native execution, file permissions/step budgets, invalid-plan repair, question/resume, completed-result ZIP export and interruption of a real command. No paid model calls are made. `npm run package -- --target linux-x64` creates an installable host-specific VSIX.

Run the separate actual editor-host check against an installed VS Code executable:

```sh
VSCODE_EXECUTABLE=/absolute/path/to/code npm run test:editor-host
```

On Linux, use the Electron executable (for example `/usr/share/code/code`) and an
available graphical display. The runner uses a disposable profile, extensions
directory and workspace. It verifies activation, registered commands, real editor
selections/diagnostics, attachment commands, the production controller with its
bundled native worker, source-bound verification and ZIP export. It requires a
result written by the actual extension host; a launcher returning zero is
insufficient. It uses deterministic model callbacks and does not automate run
approval dialogs or establish live-provider quality. It also opens the dedicated
Agent Multiplexer view without starting a task. Windows/macOS need their own host
runs. `test/conflict-browser.cjs` and `test/multiplexer-browser.cjs` separately
exercise webviews in Chromium.

The optional Docker Compose worktree integration check uses two disposable Git
worktrees, a locally available digest-pinned image, and real task-local Compose
projects. It verifies distinct app/API ports, database names, project networks,
HTTP responses and cleanup. Run it explicitly with a trusted local image:

```sh
RABBITHOLE_TEST_DOCKER_IMAGE='registry.example/test@sha256:<64-hex-digest>' \
  node --test test/worktree-setup-compose.integration.test.cjs
```

For a focused installed-package check of the visual task editor, build a VSIX and
run `npm run test:installed-flow` with `VSCODE_EXECUTABLE` (Electron),
`VSCODE_CLI` (the editor command-line launcher), and `VSCODE_VSIX` set. It uses
a disposable profile and workspace, selects one Flow node, applies and reads
back agent/model, skill and tool configuration, and verifies that the task stays
a draft without making a model request. The cross-platform quality-gates matrix
is configured to download stable VS Code for each runner, install that runner's
exact packaged VSIX, and run this check on Linux (under Xvfb), Windows and both
macOS architectures. The test runner handles Windows `code.cmd` launchers
explicitly.

Text references can select a one-based page with `@file:src/large.txt#page=2`.
Invalid or unavailable pages produce an attachment error and never substitute the
first or last page. Combined text previews have a 48,000-character budget, preserve
Unicode pairs and label omitted content; native file tools can inspect later
pages. Media references retain their separate transport budget.

The extension uses the [native Rust tool set and limits](../rust/README.md#native-capabilities). Advanced Python/browser features are not silently substituted or advertised. The suite's browser applications and Python server remain independent of this extension.

## Telegram phone connection

Run **RabbitHole: Connect Telegram**, enter a bot token from [@BotFather](https://t.me/BotFather), then send the one-time `/pair 123456` code shown by VS Code to the bot in a private chat. The code expires after ten minutes. The extension stores the bot token in VS Code SecretStorage and binds one private Telegram chat; `/disconnect` in Telegram removes the pairing, and **RabbitHole: Disconnect Telegram** removes the saved token too. The extension uses Telegram Bot API long polling, so the bot must not have a webhook configured. The update offset is retained to avoid replaying processed messages after restart. Phone messages and bounded progress/completion notices pass through Telegram's servers.

Phone commands are `/status`, `/sessions`, `/run <goal>`, `/resume [follow-up]`, `/pause`, `/stop`, `/tasks`, and `/task <id> status|pause|stop`. `/run` uses the open workspace, selected model route and current VS Code permissions. `/resume` continues the currently selected session. File/command permissions remain those configured in RabbitHole; any existing host action-review prompt still appears in VS Code and can wait for desktop input. Multiplexer commands inspect or stop/pause tasks already in the loaded project board; they do not create or approve new queue tasks. Telegram cannot approve desktop dialogs or operate CLI task terminals. Do not add the bot to a group. Configuration archives can include the bot credential and paired chat ID; archive files contain plaintext credentials, so protect them accordingly.

## Agent Multiplexer view

Paused, failed and interrupted built-in tasks with saved sessions expose a **Resolution dialog** action on their task cards. It opens a temporary multi-turn chat using the task's configured model and bounded saved-session context. The dialog has no tools and does not change board state; **Resume task with this reply** sends its latest model response as a recovery follow-up while honoring the task's configured run-approval setting. Dialog messages are not saved to the task or agent session. Web-only providers do not support this dialog.

Each built-in task can enable or disable automatic scheduling after a provider returns a validated rate-limit reset time. The default keeps the current behavior: the saved session is scheduled no earlier than the reset, and ordinary VS Code run approval is still required. Turn the option off to leave the task failed for manual review. External CLI tasks do not use this policy.

Open the **Agent Multiplexer** Activity Bar view or run **RabbitHole: Open Agent Multiplexer**. After Quick task saves a draft, the new task is brought into view and focused on the current Kanban board or Flow canvas; Kanban filters are cleared and a collapsed lane is expanded if needed. See the [Multiplexer UX roadmap](../../specs/AGENT-MULTIPLEXER-UX-ROADMAP.md) for product direction and qualification gaps. The top-level **Board**, **Fleet**, and **Attention** tabs keep project work separate from cross-project work. Fleet shows task activity from every open project board; Attention lists every task that awaits a user answer, review, or decision, including Fleet items marked deferred. The project Board presents the same task records in Kanban, Queue, or Flow. The default **Kanban** view is a local task board and needs no external tracker or account; it uses the full webview width and groups saved tasks into Backlog, Ready, In progress, Review, Done and Needs attention lanes, or into agent ownership lanes for workload review. In status grouping, Needs attention takes precedence for unanswered agent questions, pending inbox decisions, and failed, cancelled or interrupted work; cards still show their lifecycle status. Result approvals stay in Review, while overdue tasks stay in their lifecycle lane and match the attention filter. Lane widths can be adjusted by dragging or keyboard-resizing their dividers; widths persist per workspace, and double-click restores the responsive default. All lane cards participate in page scrolling rather than being hidden in independently capped lane scroll areas; current filters show a matching/total count and a Clear filters control. The board heading and accessible name identify the active grouping, and Kanban filters are hidden while Flow is open. Search matches task name, goal, last message and agent; quick filters surface work that needs you, active work, review, ready tasks or completed tasks; a separate priority filter narrows the board to Urgent, High, Normal or Low work; due-date filters cover overdue, today, next 7 days and tasks without a date; overdue active tasks also appear under Needs you. Agent and label filters are built from workspace agent assignments and labels used on active tasks; click an agent avatar on a card to filter to that owner; save them in named views to return to a specific agent’s queue. In By agent grouping, lanes appear only for owners with saved tasks and summarize running, queued or scheduled, and attention work; paused tasks with unanswered agent questions are counted as needing attention. The collapsed Agent team roster lists configured workspace agents and saved-task owners with stable avatars, descriptions and running/queued/attention/completed counts; running agents also show up to two active task titles, and selecting an entry filters the board. Counts describe saved work, not capacity, and no reporting hierarchy is inferred. When provider reports exist, roster cards also summarize model calls, reported tokens and tracked time across that agent’s saved tasks; missing values stay unavailable, with no cost or capacity estimate. Less-used filters and saved-view management sit in the collapsible More filters & views panel, which shows the active-filter count. Save up to 12 named views per webview, including search and all filters, including due date; saved views appear as one-click chips above the board, and the saved-view picker shows each view’s current matching-task count and explains when no views have been saved. Selecting a view fills its name for editing; the action label distinguishes saving a new view from updating an existing one. Import or export views as JSON to share definitions without task data. Clear filters resets them, and Escape clears the search field. Stable colored agent initials identify task ownership, including separate configured external CLI executables; run-history entries repeat the attempt owner’s avatar and resolved name so older work remains attributable; an owner saved from a missing workspace agent stays visible as Unavailable in task editing, Flow, Kanban, Fleet, run history and the roster until you explicitly choose an available agent or the workspace default; handoff cards reuse the sender task identity, while review work also shows the human reviewer. Tasks carry Urgent, High, Normal or Low priority; Kanban sorts priority within each lifecycle lane and Flow shows it with each task. The task editor also supports up to 8 labels per task; labels appear as card chips, are searchable, and travel with templates, Flow JSON and muxiX board interchange. Tasks can also carry a delivery due date, shown as due today or overdue and sorted by date within each priority level; it is separate from the existing Run at schedule and travels with templates, Flow JSON and muxiX boards. Search and filter choices persist across webview reloads. Collapse any lane to a slim header and count, with each lane’s collapsed state remembered across webview reloads. Completed cards still identify whether the worktree is ready to integrate, already merged or closed. Lane status reflects the extension’s saved execution state, so tasks move through queue, run, retry and review actions rather than manual drag-and-drop. For paused, failed or interrupted built-in tasks with a saved session, **Just define done** lets the user enter a completion note and mark the task done manually; dependent tasks may then become eligible. Status pills use plain-language labels such as Waiting on you, Ready for review and Run complete, with distinct theme-aware cues; completion remains separate from integration. Cards expose safe next steps directly: queue a draft, run queued work, answer a pending agent question, resume a saved built-in session, retry interrupted work, or approve a saved result. Kanban cards show the pending question or review summary inline, with Answer, Approve result and (for saved built-in sessions) Request changes actions. Long task outcomes use a three-line preview with an accessible Show full outcome control to avoid nested scrolling in the board. The collapsed More details disclosure also includes the latest bounded attempt summary and status, including after a task leaves review. Run history shows saved session references and elapsed time per attempt; **Open session** opens that attempt’s saved conversation for inspection without running or resuming work. A timeline entry also links to the retained verification receipt when it is attributed to that attempt. Pending and uncertain agent handoffs show the sender agent avatar, sender task and message excerpt; Needs you includes them, and Review handoff opens the task inbox without accepting or running the message. An empty board offers a Quick task entry; an empty filtered view explains the mismatch and offers a one-click reset. Use **Flow** to switch to the dependency graph. Shift-click or Shift+Enter selects multiple task nodes; **Queue selected drafts** adds the selected drafts atomically to the queue without starting agents. Start the queue when ready. Permission settings use one target at a time: Global defaults, Workspace overrides, the Selected task, or New task defaults. The three controls set edit access, commands and tools, and Start run auto-approval. Workspace and New task values can inherit per field; a selected task can inherit its run approval from the workspace. New task defaults are copied into new drafts. Tool, browser and command approvals remain active. The selected view is restored after the VS Code webview reloads; this is a webview UI preference separate from the workspace task board. The Fleet view across open projects separates Needs you (questions, pending agent handoffs, failures, interruptions and result approvals) from Review, Running and Ready (drafts, queued and scheduled work), puts unanswered questions first, shows the primary next action plus any other attention reasons on the same task, summarizes task/action/review/running counts, and searches task titles, outcomes, projects, owners, roles, labels, external tracker keys, attention text and recent collaboration messages. Fleet search and agent selection persist across webview reloads; F focuses Fleet search, Escape clears the query, Clear Fleet filters resets the status, agent and search together, and status-filter counts remain independent of search and agent selection. Save up to 12 named Fleet views that capture the current status filter, project-scoped agent and search; one-click chips show live matching counts, and the saved-view disclosure lets you update, delete, import or export JSON definitions. Fleet view files contain no task data or filesystem paths, and secret-like text is redacted on export; imported agent filters map by project and display name, and ambiguous or unavailable identities are skipped with a status message. Fleet also lets you defer an attention item for one hour in this webview; Deferred keeps it accessible, All still shows it, and it returns to Needs you when the hour expires. Deferral is a local view preference and does not change task state. and shows a concise next step for attention items; queue-disabled actions name the running task when available. Reported per-task model calls, tokens and elapsed time appear only when the saved provider usage data is available; missing token counts remain explicitly unreported. Fleet filter and project-scoped agent choices persist across webview reloads; opening a Fleet task leaves a highlighted return target and **Back to opened task** action so you can jump back to that card. Choose **Quick task** from the header or task editor to create a fresh draft in one screen: enter a short title and outcome, with an optional workspace-agent assignment. Existing tasks open through their own Edit action. The compact composer saves only those basics; its owner selector shows the selected workspace agent avatar and configured description, and it also lets you create an editable draft from a saved global task template. Use the full task editor for model, tools, skills, access, CLI settings and prerequisites. The final action saves a draft only; it never queues or runs a task. **[d] Design a team** opens a planning wizard and sends the goal plus bounded repository facts through three sequential Planning-model rounds: initial task decomposition, a completeness/risk/ownership/dependency audit, then plan refinement. The final review shows the audit and a 2–8 task dependency plan with editable titles, goals, agent assignments, prerequisites and optional human-review gates per task; unnecessary tasks can be removed before saving, while at least two tasks remain. Saving validates the proposal and adds only local draft tasks; no agents start, no worktrees are prepared and no permissions are granted until the user separately queues and approves runs. The planning request excludes source-file contents. The view keeps its bounded task board in `<workspace>/.codingagentlib/multiplexer/board-v1.json`. Its dependency graph connects prerequisite ports by pointer or keyboard, removes selected edges, supports persisted node placement, shift-click/Shift+Enter and marquee multi-selection, group dragging, alignment, horizontal distribution, automatic DAG layout reset, selected-subgraph duplication as fresh drafts, one-prompt built-in or CLI fan-out into 2–8 queued copies that preserve task configuration and use distinct worktrees (no agent starts until the separate queue run and per-task approvals), zoom, canvas panning and a navigable node/edge minimap, and opens each node’s full configuration editor. Drag updates only moved nodes and their incident connectors/minimap edges, keeping per-frame graph work proportional to the moved nodes’ degree at the 100-task board limit. Dependent task cards show whether prerequisites are waiting, blocked with a failure reason, or completed without a result summary. Nodes without saved positions use automatic DAG layering. Tasks capture a goal, optional external tracker link, selected built-in persona, configured model route, workspace skills, edit/command permission, optional configured parallel-role delegation and timeout. A per-task result review gate saves successful output in a review state and pauses the flow until the user approves it; dependent nodes receive no result context before that approval. Native flow JSON preserves the gate. Built-in tasks with a saved session also offer **Request changes**: bounded feedback resumes that same session through the ordinary run/resume approval, then the user reviews its replacement result. CLI review remains approval-only because an external process has no resumable Coding Agent session. Built-in tasks can discover the native tool catalog and select per-task tools. The task editor and Flow canvas distinguish unrestricted access from a restricted allowlist: unchecked means all host-available tools, while a checked empty list disables all native and browser tools. The canvas can apply that choice to one node or a selected group; configured delegation roles remain separately governed. A saved tool allowlist remains visible and is preserved when a reopened editor has not rediscovered the live catalog; those saved entries stay locked until discovery refreshes the available choices. Native tools remain constrained by existing permissions; explicitly selected browser tools run in an isolated task context and require modal host approval for every navigation, snapshot, click, fill, screenshot, flow recording, flow management, or replay step. Browser flows save at most 30 navigate/click/type steps and 100 workspace flows; typed values are omitted and requested again for each replayed type step, while navigation URLs with query or fragment data are rejected during recording. Flow JSON is stored privately under workspace-scoped extension storage, separate from temporary screenshots. ConfigManager archives now include validated flow records mapped to destination workspace names/order; local paths, browser profiles, cookies and storage state are excluded. Browser results are bounded and recorded as native session receipts; screenshot files stay in workspace-scoped editor storage and reach only image-capable model routes. Parallel child roles do not inherit browser controls. Agent and skill catalogs are cached per workspace for up to 15 seconds during Fleet and progress updates; **Refresh** forces an immediate rescan, and task launch still resolves the current workspace agents and skills. Discovery reads the native tool catalog through the shared workspace worker, starting it only when needed, then adds the browser tool definitions. Reusing the worker avoids contending for the workspace session-store lock, and discovery sends no model request. Creating or inspecting a task makes no model request. **Run queue** executes built-in tasks sequentially by default through RabbitHole's native controller; each task still presents the normal VS Code run/resume approval. The opt-in **Parallel built-in** mode batches independent ready tasks only when every task has a distinct prepared worktree; each receives an independent worker/session and its own run approval. Built-in and CLI batch modes share the **Max concurrent** setting of two, four or eight tasks. This mode remains experimental outside the Linux deterministic concurrency paths qualified in the status report. **Stop queue** cancels the active built-in task or CLI batch, then leaves every not-yet-started task queued; direct per-task Stop remains scoped to the selected task. For external CLI tasks, explicitly enable **Parallel CLI**; it uses the same **Max concurrent** setting as Parallel built-in. The queue batches independent ready CLI tasks up to that limit at every graph stage after their prerequisites complete. Each batch requires distinct, clean, prepared Git worktrees and per-task approval; any decline starts none. In detached CLI mode, stdout/stderr is captured as a redacted UTF-8 tail of at most 4 KB and saved as the task result for dependent nodes; it may contain project data and is included in portable task-board archives. While the webview is open, detached-mode task cards also show their own redacted CLI stream with a bounded 12,000-character tail. Stream bursts update each affected pane at most once per animation frame, while the in-memory tail captures every received chunk within its bound. The detached-mode byte-bounded output tail is saved with each task in the workspace board and is included in portable editor configuration archives; it may contain project data. Pause and Stop target the active task ID. Built-in runs carry a task-scoped AbortSignal to their runner; Stop interrupts the associated native run, checks cancellation before and after the run-approval boundary, and records an explicit cancellation as cancelled even if the controller reports paused. A completed Multiplexer task does not trigger Chat’s automatic Parallel Reviewer; that reviewer remains scoped to idle Chat runs and cannot be manually started during a Multiplexer task. CLI Stop cancels only the selected process; a CLI batch failure cancels siblings and later queue work. The task file browser searches task worktrees or the selected workspace for literal, case-insensitive text. It reads regular UTF-8 files only, skips binary and oversized files, caps each file at 256 KiB, total reads at 8 MiB and matches at 1,000, and labels incomplete scans. File lists and search matches display in 100-item pages; the UI identifies the 1,000-match cap so you can narrow a query. Search does not execute file contents or follow symlinks. A worktree is not an OS sandbox, and the CLI runs as the current OS user with network access. A failure stops the queue. One-time schedules (at least one minute and at most one year ahead) persist across extension reloads and re-arm on activation; when a schedule fires, execution still presents the normal VS Code run/resume approval. If an API model returns HTTP 429 with a validated `Retry-After`, a built-in task with a saved session is scheduled no earlier than that delay and continues the saved session after the same approval; missing reset metadata and external CLI failures stay manual. Failed scheduled work is not replayed, and other tasks due at the same time become queued for review. Pause/stop controls apply to the active controller. Interrupted built-in sessions with saved IDs can be explicitly resumed without replaying the original goal. Interrupted detached CLI tasks require worktree inspection before a fresh retry can be queued; the review summarizes uncommitted paths and commits ahead of the task base, and the later CLI process still needs its separate launch approval. Approved CLI processes run under a detached local supervisor, so closing or reloading the extension leaves them running; the board reattaches to their status and bounded output on reopen. If the supervisor or machine stops, the task is marked interrupted for inspection. **Restart once after interruption** is an opt-in task setting for detached CLI tasks: the journal records the CLI child PID, and activation only starts a fresh invocation after confirming both the supervisor and child process have exited; it then checks workspace trust, prerequisite status, the same prepared Git branch, and clean Git state twice before repeating the saved goal. Dirty/missing worktrees, a changed branch, active queue work or untrusted workspaces stay interrupted and require manual review; the attempt is consumed so activation cannot loop. This does not resume a provider-owned CLI conversation, and the process still runs as the current OS user with network access. Interactive-terminal and portable flow imports do not retain this host-specific policy. CLI tasks also offer an **Interactive VS Code terminal** mode: after the same ready-worktree and per-run approval gates, the configured executable runs as the integrated terminal process with its literal argument vector, the prepared worktree cwd, and a strict minimal environment. The terminal shows live interactive output; that output is not captured, redacted, or persisted in the task board. The task card retains a bounded receipt with executable basename, exit status, timeout/cancellation state, and an explicit note that terminal output was not captured; it does not show task worktree paths. The task status can be reconciled from a still-open terminal after extension reload; if the terminal is gone, the task becomes interrupted for review and an explicit fresh retry. Terminal persistence depends on VS Code host behavior and settings; reboot or cross-machine recovery is not promised. **Show terminal** focuses a matching active terminal. An optional task source can be configured per workspace under **More tools**. The Rust tracker MCP supports Jira, Linear, Shortcut, Azure DevOps, GitHub Issues, GitHub Projects, GitLab, YouTrack, Plane, OpenProject, Redmine and Taiga. Explicit sync imports new records as drafts; linked task title and goal refreshes preserve local edits and report conflicts. Publishing creates or updates only the selected task title and goal after a native confirmation. Tokens are requested for each action and are not saved. GitHub Projects asks for `owner/repository` during publish when none is saved in the workspace source; that one-action value is not saved. Source status remains metadata; task lifecycle, permissions, comments and sprint state are not synchronized. Build the MCP binary as described in the [tracker MCP guide](../../mcp-server/README.md).

The task editor keeps the common task fields in view. Skills and context plus Permissions and orchestration are collapsed by default and reopen automatically when the selected task already uses those settings. Optional typed input/output schemas and the external tracker link are grouped under **Advanced task settings**; the section starts collapsed for ordinary tasks and opens automatically when the selected task already uses those options. Prepared worktree setup/teardown options use a separate disclosure that opens for configured tasks. External CLI arguments and process mode appear only when that executor is selected; switching to it opens the configuration panel.

When the task board is empty, choose **Quick task** for one draft or **Plan a team** to ask the configured Planning model for a small, editable task breakdown. The review summarizes which tasks can start independently, shows dependency stages as a compact stage strip, labels each task’s stage, and shows ownership and human review gate counts as compact chips that update when you edit the plan. Before saving, missing task titles or agent instructions are identified on the card and focused for correction. Actual parallel runs still depend on queue settings and ready worktrees. Each proposed task explains why it is a separate deliverable and shows its prerequisites. Kanban cards also link to prerequisite tasks and tasks they unlock. Agent assignments show the selected agent’s avatar and configured description to help check role fit. Reviewing or saving the plan adds drafts only; it never starts agents. Quick task suggests an editable title from the first sentence of the outcome so you can focus on describing the result. The Run task button shows Ctrl+Enter or ⌘+Enter by platform; the shortcut follows the normal run-approval flow and is ignored while focus is in a text-editing control.


Built-in tasks can send a bounded, redacted handoff to a queued, paused or failed task in an open project. The recipient can accept it for a later run or choose **Accept and run task**. That action requires an eligible recipient, starts only after the user click, and still passes the normal built-in run approval or CLI worktree and launch confirmations. Handoff text is untrusted context and cannot grant tools or permissions.

The **Fleet** at the top scans up to 100 saved tasks in each of the first 50 open projects, ranks attention globally, and displays the highest-ranked 500 tasks. Needs you includes unanswered questions, pending handoffs, result reviews, failures, interruptions, cancelled tasks and overdue unfinished work; Review lists only tasks waiting for result approval, Running shows active work, and Ready filters drafts, queued tasks and scheduled tasks. Overdue and Due soon filter incomplete tasks by their local calendar due dates. Completed and cancelled tasks remain available under All. The summary shows action/review/running counts, and unanswered questions sort first. The Agent filter narrows the visible Fleet rows to one owner in one project and shows counts for the currently displayed tasks; it does not merge same-named agents from different workspaces or claim capacity. Rows open the task in its owning workspace. When a built-in task is paused for an agent question, Fleet shows the redacted question and offers **Answer question**; the saved session resumes only after your answer and the normal run approval. Review and failure rows open the owning task for its existing review or recovery actions. Cards show agent identity and reported per-task usage where available. Fleet reports project boards it cannot read and any view-limit omissions.

Each task may also define a prepared-worktree setup executable, literal JSON argument vector and timeout. Setup is inert until **Run setup** is explicitly selected; the host shows the exact executable, arguments, worktree branch, timeout, supplied task metadata and execution boundary before confirmation. The setup process receives `RABBITHOLE_WORKSPACE_ROOT`, `RABBITHOLE_WORKTREE_PATH`, `RABBITHOLE_TASK_ID`, `RABBITHOLE_TASK_BRANCH`, `RABBITHOLE_BASE_BRANCH`, and `RABBITHOLE_BASE_COMMIT`, and a stable `RABBITHOLE_TASK_NAMESPACE` (`rh_` plus 20 hex characters derived from the canonical workspace path and task ID), in addition to the minimal OS environment. Use that namespace for project-specific database, cache, container, or service names. The shipped setup example writes distinct `APP_PORT` and `API_PORT` choices from an ignored base-workspace registry, serialized across concurrent setup runs and checked against loopback listeners when allocated. The host does not hold a socket reservation after setup or create databases; projects must consume the environment file, handle bind failures, and isolate shared external services or serialize work. For a managed Compose start, the task card provides an explicit stop action and prevents setup changes until services are stopped. Setup runs as the current OS user, has network access and is not an OS sandbox. Captured output is capped at 512 KiB; the task board retains a secret-redacted 4 KiB UTF-8 tail in its setup receipt and displays it on reload. Redaction masks configured secret values, but other project data may remain in the tail. Task boards are included in portable VS Code configuration archives, so treat those archives as containing project output. A successful receipt tied to the setup configuration is required before direct or queued agent launch; editing setup invalidates the receipt. Failures, timeouts and cancellation leave the task blocked and the worktree available for inspection. Flow export carries only the inert setup definition; imported flows create drafts and never execute it. An optional **Prepared worktree teardown** uses a separate absolute executable, literal argument vector and timeout; teardown can only be started from its explicitly reviewed action, receives the same bounded task metadata, runs without a shell, and records a separate secret-redacted receipt. A successful current receipt is required before closing, archiving or deleting a ready worktree. Failed teardown keeps the worktree open for inspection and retry. After successful teardown, setup must run again before the agent can continue; setup clears the prior teardown receipt, so the final teardown still must be run before cleanup. The task card offers **Open worktree folder** after a fresh Git worktree inspection. The view can browse up to 1,000 tracked or non-ignored regular files from the task worktree, or from the base workspace when no worktree is prepared, and open them in the VS Code editor. Both scopes use bounded literal search and reject symlinks and oversized files. Worktree preparation offers **Prepare from HEAD** and **Fetch origin default**. The origin action first asks for confirmation, resolves `origin`'s published default branch, fetches that branch noninteractively, and creates the task branch from the resulting exact commit. It updates only the `origin/<default>` tracking ref; it does not switch or edit the base checkout. If the base workspace is dirty, a second confirmation explains that local edits are excluded. The selected source, branch and commit are saved with the task. Either source can then be inspected, diffed, merged when the base commit is still unchanged, or closed when clean without force removal. File listing checks candidates with bounded parallelism and scans no more than 5,000 Git paths per request; the UI reports when either limit truncates the listing. File browsing rejects traversal, symlinks that escape the worktree and files above 2 MiB. **Hunks** lists bounded text hunks from every ready task worktree; select hunks across tasks and apply them together to a clean base workspace. The selection is re-read and validated against current task diffs, and Git checks the complete patch before applying it to the index and working tree. This creates no commit and does not merge or close task branches. It rejects stale selections, unsupported file operations, oversized patches and dirty base workspaces. Built-in Coding Agent sessions run from that worktree path and remain stored there; the task records the root for later session inspection and resume. Preparation defaults to a clean base workspace; when the base is dirty, a separate confirmation is required and uncommitted changes are excluded. Both the local HEAD and fetched origin-default sources are supported. For GitHub-compatible remotes, **Fetch PR head** asks for a pull request number and, after a separate modal confirmation, fetches `refs/pull/<number>/head` from `origin` into an isolated task worktree. The exact commit and PR number are saved; the base checkout remains on its current branch. This requires the remote to publish pull-request refs and does not provide an OS sandbox.

### Task worktree environment setup example

The extension ships [`examples/worktree-setup-template.cjs`](examples/worktree-setup-template.cjs) as a starting point for a project-owned setup command. Copy it into your project, add `.rabbithole/` to the base workspace `.gitignore`, then configure an absolute Node executable and the copied script path in the task’s **Prepared worktree setup** fields. The extension runs it only after **Run setup** and the explicit confirmation dialog. The template checks that it is running in the selected worktree, validates the host-provided task namespace, refuses symlinked paths and user-managed output, and atomically writes a mode-0600 `.rabbithole/task.env` file. It derives stable `DATABASE_NAME`, `COMPOSE_PROJECT_NAME`, and cache namespace values, plus distinct `APP_PORT` and `API_PORT` choices from a private registry under the VS Code profile's global storage. The registry is shared across repositories opened in that profile, serialized across concurrent setup runs, checks IPv4/IPv6 loopback availability before a task first claims a port, and prunes entries for removed worktrees. This machine-local runtime registry is excluded from portable configuration archives; only task-local `.rabbithole/` output needs the project's Git ignore rule. A checked port is not an OS reservation: another process can bind it later, so services must still handle bind failures. Existing task claims stay stable across setup reruns, including while that task's service is listening. After this allocator contract update, tasks with a successful setup receipt from an older runtime must run the reviewed setup again before launch; stop managed Compose services first.

For a Compose project, define service port mappings and database initialization from those variables. To start services as the explicitly approved setup action, configure the template arguments as `["/absolute/path/to/copied/worktree-setup-template.cjs", "--compose-up"]`. It runs `docker compose --env-file .rabbithole/task.env --project-name "$COMPOSE_PROJECT_NAME" up -d`. For example, map `${APP_PORT}` to the web container port and `${API_PORT}` to the API container port, and use `${DATABASE_NAME}` for the database name. To stop only that task's Compose project later, run the copied script with `--compose-down` from that task worktree; the command does not remove volumes and clears its active-service marker only after Compose exits successfully. The task card offers **Stop services** for configured Compose tasks, after showing the exact executable, arguments, project name and execution boundary for confirmation. The board blocks worktree close, archive, deletion, and setup-command changes while that marker exists. This gives each Compose project its own project/network/resource names when the Compose file uses them; it does not create database credentials or migrate a shared external database. The extension does not stop services automatically when a task completes; stop them with `--compose-down` before closing, archiving, or deleting the task. The marker is task-local state, not a live Docker health check, so inspect Docker if a manual cleanup or external change may have made it stale. Projects must handle port-bind failure. Setup still runs as the current OS user with network access and is not a sandbox. See the [Compose CLI options](https://docs.docker.com/reference/cli/docker/compose/) for `--env-file` and `--project-name` behavior.

Typed graph contracts are checked when a task is edited, queued, scheduled or launched. Each input-schema property must be a selected prerequisite ID; required inputs need a producer output schema, and the producer's types and guaranteed required fields must satisfy the consumer schema. Legacy boards remain loadable for review, while invalid dataflow is blocked before execution. Single-node and group canvas moves share one serialized save transaction; failed saves roll back, refresh the authoritative board, and are drained on extension shutdown.

Task progress replaces only the changed task card and direct dependent cards whose readiness labels may change, then updates the matching graph node in place. Unrelated cards, the existing SVG canvas and prerequisite edges stay mounted during live runs; graph reconstruction is reserved for structural or layout changes. The Chromium fixture checks identity preservation on a 100-node graph with 2,672 edges and verifies dependent readiness updates.

Tasks can also use a configured external CLI. Configure an absolute executable path and a JSON argument vector containing `{{goal}}` (and optionally `{{workspace}}`). For detached CLI agents that support MCP over stdio, include `{{mcp-config}}` in the provider-specific argument position where its MCP configuration file path belongs (for example, Claude Code accepts `--mcp-config {{mcp-config}}`). This opt-in creates a private per-task MCP config with read-only `task_status` and `terminal_read` tools. They expose only this task’s status/receipt and bounded, already-redacted output. The config file is mode 0600 on POSIX and removed when the CLI exits. Interactive terminal mode does not support this token. Arguments are passed literally with `shell: false`; only a minimal standard runtime environment is inherited. Do not put credentials or sensitive values in arguments: the task board is included in portable editor configuration archives. Use the CLI credential store. A CLI task must have a ready dedicated Git worktree and every execution prompts for permission. The warning explains that the program runs as the current OS user with network access; a worktree is not a security sandbox. Runtime and combined stdout/stderr are bounded, output is secret-redacted before it reaches the view and saved task result, Stop sends a process-group termination on POSIX, and a bounded execution receipt is stored on the task. After explicit approval, a detached local Node supervisor owns the CLI process and a private control socket; extension shutdown does not stop that worker. The extension reconnects to its bounded, redacted runtime journal on reopen. Recovery compares recorded process-start identities to avoid confusing a reused PID with the old process; missing identity is treated as unknown and blocks automatic restart. A supervisor crash or machine reboot can still interrupt the process and requires worktree review before retry. CLI sessions cannot be resumed through the built-in Coding Agent session store. Visual flow export never transfers CLI paths or arguments.

This remains a local task manager: external CLI agents use their own provider credentials and session systems. The detached worker is process continuity on the same live machine, not reboot recovery or an OS security sandbox. Concurrent built-in task sandboxes and paging tasks without dedicated worktrees remain open. Parallel CLI mode uses Git worktree isolation, not an OS security sandbox. Skills are loaded from the selected project at launch for built-in tasks, not pinned by content hash. Parallel delegation is the existing controller's configured role mechanism, not multiple independently isolated agents. Merge conflicts stay in the worktree for manual resolution. Review project diffs before accepting changes.

Each built-in task also retains bounded model-attempt telemetry across session resumes: attempt/failure/retry counts, reported token totals and elapsed request time. These are provider-reported usage figures, not a billing ledger; absent or overflowed token fields remain explicitly unavailable. CLI usage is not reported by this contract.

Each serialized built-in task run gets a forked Controller session, pause and abort state. After it finishes, RabbitHole restores the Chat Controller and panel state; the task session remains on its task record and does not replace the workspace's default Chat session. The worker and host callbacks are still shared, so this does not enable concurrent built-in task runs.

The Agent Multiplexer runs as part of this VS Code extension. Its project-local
board is the durable source of task definitions and bounded results. **Import
automatiX** accepts automatextiX Agent nodes and an optional manual trigger, maps
Agent-to-Agent dependencies, and creates read-only drafts. Trigger data, item
expressions, field mappings, model profiles, pinned skills and tool selections
are not transferred or evaluated by the multiplexer. **Export automatiX** includes
task prompts and dependencies but omits result data, structured ports,
runtime/session state and host-specific settings. Flow JSON exports task design
only: attempt history, results, verification reports, human review decisions,
inbox messages, sessions, worktrees, merge commits and other runtime state remain
on the local board. The bundle records this limitation in its description.
**Import flow JSON** and
**Export flow JSON** also support optional visual-flow transfer; an import receives
fresh IDs and stays a draft. Native task state does not require an export/import
round trip.

In **Flow**, select one or several nodes to edit task name and goal, agent and
model, Build/Plan mode, permissions, timeout, verification commands, typed data
schemas, result review, workspace skill pins, or built-in tool allowlist. Apply
configuration sends only changed fields; clearing an existing JSON field clears
that setting. Plan mode disables edits and commands. Prompt-relevant shared skills
from codeiX load automatically for built-in tasks; workspace pins add reference
context and never grant permissions. The panel adapts to narrow editor widths. An
unchecked tool restriction means all host-available tools; a checked empty list
disables them.

The task editor also supports **Reusable global task templates** through
`codingagent.multiplexerTaskTemplates`. Save a built-in task configuration to
reuse its prompt, model/provider, persona, workspace skill/tool names,
permissions, orchestration policy and verification definitions across projects.
From **Config**, select a saved template and choose **Edit template
details** to open the full task settings editor. Saving updates the selected
global template; it does not change existing project tasks or start a run.
Using a template creates a new inert draft; it does not launch a model or
process. Workspace prerequisites, worktree setup and location, task IDs,
sessions, results and runtime state are excluded. Review skill and tool names
against each selected workspace before running; the normal trust, tool and run
approval gates still apply. The setting is bounded to 50 templates and included
in the existing machine-settings archive exchange.

## Workspace skills, scripts and workflows

Open **Tools and resources** to create a project skill, import an existing `SKILL.md`, edit or delete a workspace skill, or export it. Skills are stored under `.agents/skills/<id>/SKILL.md`; edits use a SHA-256 revision check so stale editor contents cannot silently overwrite a changed file. Imports are treated as text and never execute. Review imported instructions before asking the agent to use them. Skill/workflow JSON and markdown imports are limited to 64 KiB.

The **automatiX Workflow Designer** can create, import, export, edit and delete project JSON workflows under `.agents/workflows/`. It validates workflow IDs, inputs, step arguments, dependencies, conditions and timeouts, and checks the original file revision before save/delete. It can import automatextiX Agent nodes and export Agent-only designs to automatextiX JSON; app-specific trigger data and mappings are not transferred. A workflow can draft a prompt into the composer; drafting does not start a run or grant permissions. The editor's Reviewer step prepares a review prompt. For an independent read-only review of current changes, use **Parallel Reviewer**; inspect findings before acting on them.

For Python work, the native worker offers `python3` for inline code or workspace scripts and managed scripts through `write_script`, `read_script`, `list_scripts`, `delete_script` and `run_script`. Managed scripts are session-local. Python execution still requires the `python3`/`python` executable to be allowlisted and command permission approved for that run. These tools, file/search and patch editing, code navigation, diagnostics, Git inspection, process controls, reusable skills/workflows/tools, web research and parallel review are available through the native Rust worker. See its [capability and limitation table](../rust/README.md#native-capabilities).

Project SKILL.md and visual workflow files are user-authored workspace resources. The separate native `skill_save` and `workflow_save` tools store session resources in `.codingagentlib-rust/`; native workflow execution is limited to pinned literal file/script/program steps. The visual editor does not turn those native workflows into automatic agent orchestration.

## Version 0.2 workspace workflow

- In Explorer, right-click one or more files and choose **RabbitHole: Attach Workspace Files**. Or select text in an editor and use **Attach Editor Selection**. The panel shows removable references with their names and character counts. File references are UTF-8 snapshots with a SHA-256 digest; selections include source line ranges. They enter native session history only after run approval. The model is instructed to treat them as reference data and reread actual files before edits.
- Native session records keep approved reference snapshots, including their contents; transcript/ZIP exports can contain them. Pending references are held only in extension memory. Private state directories, `.git`, `.env*`, binary files and symlink escapes are rejected. Files are limited to 8 MB and combined references to the native transport's 12 MB input budget; attach shorter selections when needed. There is no fixed reference-count limit.
- Valid model task lists appear as a live checklist with pending, in-progress, blocked and completed states. Completed sessions disable Resume; start a new run for a new task.
- **Saved sessions** restores public plans, observations, questions and task progress. Search by goal, status or ID; the current run is marked, paused and waiting runs show their next action, and completed runs show their saved summary. Refresh the list or start a new session from the drawer. Starting fresh clears only the active transcript and keeps saved sessions and the workspace draft. The most recently used session ID is remembered per workspace; reopening never automatically executes it. A restored incomplete run requires the normal run approval before resuming; completed runs start a new session for another task.
- **Review response** is an optional checkbox beside the session permissions. By default, a detected web-provider response that passes the current session and step schema is used automatically. When enabled, the response Quick Pick opens with the detected valid response available for review; accepting it continues the same request without resubmitting. Dismissing review continues with the validated response. Choosing a candidate stays in the Quick Pick and never opens a text editor. The checkbox is an in-memory UI preference and is off by default.
- **Review Workspace Changes** refreshes the change list. Filter by path or added/modified/deleted status, then select a file for its recovery comparison. **Export Run Transcript** saves the complete native session JSON independently from the result ZIP.
- **Remove Stored Provider Key** removes the current endpoint origin's credential from SecretStorage after confirmation.

The native worker and existing permissions remain authoritative. References do not expand filesystem or executable permissions. Workspace Trust, dirty-editor checks, immutable tool receipts and explicit run/resume approval apply to these additions as well.

## Version 0.3 editor-aware planning

Each approved planning turn refreshes `ideContext` from VS Code's current diagnostics, active editor/selection location and open-file metadata. Paths and locations are relative to the selected workspace and 1-based; open files include document version, language and unsaved status. Buffer contents and selected text are not collected automatically: use Attach Editor Selection for an explicit snapshot.

Every new run and resume opens a modal confirmation before a workspace snapshot, native session creation, or model request. It summarizes the goal, selected model and API endpoint origin (or identifies the browser session for a web provider), agent persona, matched skills, edit/command permissions, approved project-memory snapshot, reference files, diagnostics, verification commands, time limit and terminal-review mode. Choose **Start run** to proceed or **Cancel** to return to the composer; cancellation preserves the draft and attached references and sends no model request. The summary is a review of the captured run configuration, not a sandbox: enabled programs still use the host user's operating-system permissions. The dialog also shows whether diagnostics are included. Disable `codingagent.includeDiagnostics` in VS Code settings to omit the entire context; the choice is fixed for that approved run. **Editor problems** or **RabbitHole: Show Editor Problems** opens the native Problems view. The chat panel reports included/total diagnostics, errors, warnings and omissions.

Errors are prioritized before warnings, information and hints, then the active file and stable file locations. Up to 80 diagnostics (configurable to 200), 20,000 serialized diagnostic characters and 30 open-file metadata entries are included. Individual messages are capped at 1,200 characters with `messageTruncated`; omitted diagnostics/open-file counts and coverage are explicit. Private state, `.git`, `.env*`, dependency/cache directories, non-file URIs, unresolved paths and symlinks outside the root are excluded. Diagnostics can themselves quote source text; review the inclusion choice before approving a run.

Language servers may still be computing, and diagnostics do not cover every file or prove tests passed. They remain untrusted reference data, cannot add tool permissions and are not inserted as verified tool observations. Dirty-file checks still prevent actions over unsaved workspace edits. The model must reread current source and verify its changes with real tools. Context is refreshed for provider requests, not stored as a new native session event each turn; panel telemetry logs counts, not diagnostic messages. Native session/transcript exports therefore do not reproduce these transient IDE context snapshots.

Automated checks cover refreshed versions/messages, workspace/private/symlink boundaries, budgets, disabled context, cancellation during collection and the mocked VS Code host using the real native worker. They do not substitute for testing language servers in an actual VS Code desktop host.

## Version 0.4 live change review

The panel refreshes its changed-file snapshot after observed file mutations and commands, including failed commands that may have produced side effects. It clears the previous run's list when a new session starts, reports capture time and included/total counts, and refreshes again when the run stops. Native inspection currently returns up to 1,000 changes; the panel explicitly reports when more exist. Use Git or native change tools for the full workspace beyond that view. Refreshing scans the current workspace manifest and can add overhead in large projects.

Manual refresh and opening comparisons require the agent to be stopped. A comparison captures both sides as read-only VS Code text documents. Added files compare against empty text, deleted files against an empty current snapshot, and modified files against their verified recovery copy. Disk changes after opening do not silently alter the captured comparison. Unsaved buffers are not substituted for disk contents. Capture is per file, not an atomic snapshot across multiple files.

Recovery metadata must match the file path and initial manifest when available; retained bytes must match their SHA-256. Missing, damaged, mismatched or symlinked recovery files are reported rather than inventing an original. Without a usable original, an existing current file opens as a captured snapshot; a deleted file gets an explicit unavailable-original notice. Binary, invalid UTF-8, private paths and files above 8 MB cannot be compared through this text viewer. Snapshot documents share a 32 MB in-memory budget; close older comparison documents to release their stored text. These copies are not persisted as project files.

Review refresh errors appear as informational feedback and never replay an accepted edit or command. Native tool results and completion checks stay authoritative. Automated tests use a mocked VS Code host with the real native worker, plus filesystem cases for additions/deletions, corrupt backups, symlinks, binary text rejection and stable captured versions. Actual desktop-host testing remains necessary.

## Version 0.5 pause and follow-up drafts

**Pause** or **RabbitHole: Pause After Current Action** asks the controller to stop at a safe planning/action boundary. An already submitted native action finishes and its observation is retained; no next action starts. A model reply still being prepared is discarded before submission. The saved session can be resumed with a fresh turn and optional follow-up, with the usual approval dialog. Pause waits for an active model request to return (or time out); use **Stop** to abort it or interrupt an active command. Completion already accepted by the runtime remains complete. Neither pause nor interruption rolls back effects.

The composer remains editable during a run so you can prepare the next instruction. It is never sent automatically: pause, inspect the result, then choose Resume / send follow-up. Unsent draft text persists in VS Code webview state and extension workspace state under a workspace-root hash and is restored after panel reload or reopening. In a multi-root workspace, select a root before drafts can be saved. Drafts are local editor state, not encrypted SecretStorage; delete the composer text to clear that workspace's saved draft. They are not added to native session history or model requests until submitted and approved. Permission checkboxes are not restored from draft state.

Replaying historical chat no longer erases a draft. Approval clears only the unchanged text actually submitted; a newer follow-up typed while approval is pending stays in the composer. Run preparation disables duplicate submissions. Tests cover these webview-state behaviors, pause before submission, an actual native command finishing without replay on resume, and Stop overriding a requested pause.

## Version 0.6 bounded provider recovery

Temporary connection failures, HTTP 408/429/500/502/503/504, unreadable provider JSON envelopes and empty text responses can retry the **model request only**. Default: two additional attempts, controlled by `codingagent.maxModelRetries` (0 disables retries; maximum 3). Each retry uses the same reserved session/step request and unchanged context; no response is submitted to native tools until a model call succeeds. Retry telemetry shows attempt/total, wait, error classification and HTTP status, without credentials or raw provider error bodies. Extra provider calls may incur cost.

Backoff uses exponential delays with jitter, respecting longer numeric or HTTP-date Retry-After values. A server-requested wait above 30 seconds pauses with guidance to resume later rather than retrying early. The configured model timeout covers the entire turn's attempts and waits. Authentication/access errors, wrong endpoints, oversized requests and truncated output require correction instead of automatic retries. Invalid plan JSON still uses the native bounded repair path; retries do not execute fragments, rewrite identity fields or weaken native validation.

Pause prevents a further attempt once the current request/wait returns; Stop aborts waits and active model transport. Transport cancellation returns a paused/cancelled result instead of surfacing as a fresh run error. Exhausted or permanent failures preserve the native session for explicit Resume after diagnosis. This mechanism never replays agent_submit, file edits or commands. A completed action remains recorded even if a later model call fails.

Checks use simulated provider failures and the real native worker: identical request retries, Retry-After handling, privacy of telemetry, exhausted/permanent failures, pause/cancellation, visible status and a file edited exactly once across failures in multiple planning turns. No live paid provider evaluation or desktop VS Code validation is implied.

## Version 0.7 model usage and timing

The panel shows model attempts, failed attempts, retries, request time, and reported input/output tokens for the current run segment. Counts reset on Start, Resume and saved-session selection; they are not a persisted billing ledger. Model-attempt events in the live trace include per-attempt latency, recognized usage fields and a safe error classification. Provider retry wait time appears separately in retry events and is excluded from request duration.

Usage accepts numeric OpenAI-compatible prompt/completion or input/output token fields. Missing or invalid counts remain unknown, with per-field reporting coverage shown instead of assuming zero. When both input and output counts are known, a missing total is derived and marked totalDerived in the trace. Cached-input and reasoning counts are separate details already included in provider totals, never added again. Tokens reported on truncated or otherwise unusable replies are retained because generation may still have consumed usage. HTTP errors with no readable usage remain unreported.

Telemetry contains no credentials, request text, response text or arbitrary provider metadata. No price or currency is estimated. A model attempt succeeding does not mean its plan, tools or task passed validation. Telemetry observers cannot fail or retry a model request. Tests cover partial/zero/invalid usage, trace privacy, truncated responses, observer failure, panel coverage display and aggregation through the mocked VS Code host with real native execution.

## Version 0.8 selected problems to task drafts

Choose **Draft task from problems** in the panel or **RabbitHole: Draft Task From Editor Problems** in the command palette. Select one or more current workspace diagnostics in VS Code's multi-select picker. The extension appends a focused investigation/fix request to the existing composer, including selected paths, 1-based locations, source/code and document versions when available. It does not read source buffers, invoke the model, run tools, change permissions or start a run. Review the draft, then explicitly choose Start or Resume with the normal approval.

You can prepare the draft while the agent works, then Pause and review before resuming. Existing text is preserved and queued additions are acknowledged once, including panel reloads; workspace identity prevents applying them to a different root. The host retains queued text until the composer draft is saved. Cancelling the picker adds nothing.

This explicit selection works independently of automatic includeDiagnostics: disabling that setting does not disable a diagnostic task you intentionally select and submit. The collector applies the same private-path, symlink and dependency exclusions. Up to 200 diagnostics within the existing 20,000-character diagnostic budget are offered, with included/total counts visible in the picker. Selected messages remain untrusted snapshots and may be stale or truncated. The agent must reread current source and verify its edits. Native Problems view remains available for the full editor collection.

Automated checks cover selected/unselected data, duplicate selections, invalid indices, draft preservation, reload deduplication, root separation and the command/panel handoff without automatic model execution. Actual VS Code desktop validation remains pending.

## Version 0.9 task progress and handoff

The task panel summarizes completed, unfinished and blocked work and filters by status. Optional dependency labels and blocker notes appear beside each task. Missing prerequisite IDs, cycles and tasks marked active/done with unresolved prerequisites produce advisory warnings. These labels and statuses remain agent-supplied metadata: this UI does not enforce a scheduling graph, change permissions or certify execution. Native completion and verification checks remain authoritative.

**Draft unfinished work** appends non-completed tasks, dependencies, notes and plan warnings to the current composer. It preserves existing text, saves the unsent draft and never runs or submits it automatically. Review the current workspace and actual receipts before resuming. Accepted task lists restore from session history on load/resume even when the next model reply omits tasks, and authoritative host state restores the board after panel reload.

**Export task report** or **RabbitHole: Export Accepted Task Report** writes a Markdown checklist from the native session's latest accepted task list, not arbitrary webview data. Pause a running agent before exporting. The report contains task status/dependencies and advisory warnings, not full source snapshots or test evidence. Tests cover native report export, prerequisite warnings, immutable filters, unsent drafts and restoring previous tasks.

## Version 0.10 retrievable history views

Long sessions can send a smaller selected event view to the model while retaining the complete append-only native audit. `codingagent.compactHistory` enables this by default, with `codingagent.historyBudgetCharacters` set to 80,000. Short histories pass through in full. Hosts without read_history retain full history rather than hiding records the agent cannot retrieve.

The selected view preserves all user follow-up instructions, the latest user event, latest accepted task list, unresolved repair and most recent read_history reply. It then fills available budget with events from the newest 24-event window. The original goal, tools, permissions, instructions, current session ID/step and response schema stay unchanged. No source text or tool receipt is silently edited into a fabricated full observation.

A historyView supplies original event offsets for retained records and contiguous ranges for omitted records. Its small ledger points to actual latest edit/command/failure receipts and literal read_history offset/limit arguments. These are retrieval references, not automatic tool calls or verification claims. The agent should retrieve omitted originals when needed and reread current source before editing.

The panel reports retained/original event and character counts, mode and soft-budget overflow. The budget applies to event JSON characters, not model tokens, entire request size or provider capacity. Preserved records can exceed it, especially large reference attachments or history-read replies; keeping a retrieved reply whole avoids repeatedly discarding the very evidence requested. Request metadata, schemas, IDE context and historyView overhead are outside this budget. Provider context-limit errors may still require smaller explicit attachments/history pages or other user changes. Disabling compaction restores full-history requests.

Native audit, transcript export, result ZIPs, file hashes and completion gates are unchanged. No extra summarizer/model call is introduced. Tests cover exact offset coverage, immutable source histories, preserved user constraints/plans, missing retrieval fallback and a real native session retrieving an omitted attachment without losing its reply on the next turn. Actual model quality and desktop-host behavior still need evaluation.

## Version 0.11 no-progress recovery

The VS Code controller derives loopReview from the full native history before the provider's selected history view is built. It matches observations to accepted assistant actions by exact session/step call IDs and tool names, ignores duplicate/unrelated receipts and examines the latest 24 matched top-level actions since the newest user follow-up.

Before submitting another action, the controller pauses if the same executable action (tool, canonical arguments and declared checks) failed three times without a matching success or a recorded successful file/script edit. Changing error text does not evade that budget. It also detects one- through four-action cycles repeated three times with unchanged returned results. Public plan wording, task labels and command job IDs do not establish progress; changed actual output or source values do.

The guard runs only for candidate actions with current request identity and an advertised tool. Native schema, permission, revision and completion validation still apply; the guard does not repair identifiers or execute rejected replies. A guarded turn returns paused/no_progress before agent_submit and cancels the reserved native turn, keeping prior receipts for explicit Resume. No fourth tool replay or automatic rollback occurs.

A visible recovery panel offers **Draft a recovery request**. It appends receipt references and an investigation prompt to your existing draft without sending it or altering permissions. New follow-up text resets this bounded history boundary; resuming without guidance may pause again if the model proposes the same blocked action. A changed approach remains possible.

This is a heuristic over recorded top-level actions, not proof of a permanent failure or a guarantee against every loop. External edits without recorded tool receipts do not reset it automatically, longer cycles can escape detection, and repeated legitimate polling may need a different approach or explicit follow-up. Direct Rust clients retain their own controllers; this guard belongs to the VS Code JavaScript controller. Tests include a real native pause/resume session, exact receipt matching, changed results/errors, cycles, failed checks and unsent recovery drafting. Desktop-host and live-model evaluation remain pending.

## Version 0.12 configured verification checks

Define project checks in user settings. Example:

```json
{
  "codingagent.allowedCommands": ["npm"],
  "codingagent.verificationCommands": [
    {"name": "Tests", "command": "npm", "args": ["test"], "cwd": ".", "timeout": 120000},
    {"name": "Lint", "command": "npm", "args": ["run", "lint"], "timeout": 60000}
  ]
}
```

The exact normalized definitions appear in run/resume approval and are fixed for that run. Profiles do not enable commands or add allowlisted executables: check Allow commands when starting a new session and approve the actual allowlist. A saved read-only session cannot gain command permission through Resume; start a new run if needed. The agent receives the current required checks and their missing/failed/passed status, with suggested literal run_command arguments. Commands are not run automatically by the extension. A root cwd is omitted from the generated native action; other directories use normalized workspace-relative paths.

The VS Code controller requires matching native receipts for complete: same executable, argv and normalized cwd, exit zero, no timeout/cancellation, and no failed declared checks. A later matching failure replaces an earlier pass. A successful recorded file/script edit or new user follow-up invalidates earlier passes. Unknown IDs, duplicates, unrelated trivial commands and model-written summaries do not satisfy a check. Timeout is an execution budget rather than a separate command identity. Identical command definitions can share the same matching receipt.

If a valid complete reply arrives before all checks pass, the controller pauses before submitting completion. The panel lists blockers and offers an unsent verification draft. Resume after reviewing, or report an honest partial/blocked result when checks cannot run. Empty configuration preserves existing behavior. Policy snapshots enter native session history after approval; command arguments can therefore appear in transcript/ZIP exports. Model-visible reports cannot mutate the controller's private completion ledger.

This gate belongs to the VS Code JavaScript controller; direct native Rust clients retain their existing completion behavior. Native permissions, file hashes, failed-check and unfinished-task gates still apply. Freshness tracks recorded edits/instructions, not arbitrary external or command-side file changes; a zero exit is not proof of adequate test coverage or correctness. Select meaningful checks and review their results. Automated checks include actual native pause/check/resume, exact matching and freshness, stale/duplicate receipts, model metadata mutation, configuration validation and unsent recovery drafting. Desktop and live-model evaluation remain pending.

## Version 0.13 retained command output inspector

Choose **Inspect command output** in the panel or **RabbitHole: Inspect Retained Command Output** in the command palette. Pause an active run first. Choose a recorded command/script job and stdout or stderr, then use First/Previous/Next page. The job picker shows step when available, exit status, cancellation, timeout and output-limit flags. The inspector displays one 12,000-character page at a time; it never reruns a command or resumes a session.

Next uses the native nextOffset. Previous moves back by the fixed page size; switching jobs/streams starts at zero. Offsets count Unicode characters in decoded output, not bytes or JavaScript UTF-16 units. Invalid UTF-8 follows the native replacement-character decoding policy. Raw pages render as text and are not appended to the live trace or model request. They remain in panel memory while inspected and can be reopened from retained native logs.

The native read-only output method works for paused/completed sessions without adding tool receipts or changing status, step, pending turns or verification state. Human inspection is not agent verification. Only recorded jobs in the selected session can be read; unknown/cross-session IDs, invalid streams/cursors and symlinked/nonregular log files are rejected. Existing native limits remain: 8 MB retrieval per log and 32,000 characters per API page (the panel uses 12,000). Output-limit flags and missing/corrupt log errors remain visible; no unavailable text is fabricated.

Checks cover actual native Unicode/multipage stdout/stderr, paused/completed reads, unchanged session records, no command replay, cross-session and symlink rejection, inert panel text, cursor forwarding and the mocked VS Code host command path. Native Rust regressions also pass. Actual Electron/VS Code desktop validation remains pending.

## Version 0.14 session overview and handoff

Saved sessions now show native step counts, known unfinished tasks and historical failure-receipt counts, with searchable status/ID details. The currently selected session is prioritized, followed by unfinished sessions. Native sessions contain no timestamps, so the picker does not invent creation dates or sort by assumed recency.

**Session overview & handoff** refreshes after a run ends or a saved session is selected. It can also be opened through **RabbitHole: Show Session Overview**. The collapsed panel shows a deterministic snapshot of the source goal/status, recorded command/file-tool activity, last accepted task plan, recent failure references and archived verification state. Unknown/missing plans remain unknown. Old failures remain explicitly historical even when a later matching check passed. Archived verification uses the last saved approved policy, not current user settings. Paths come from file-tool receipts and do not cover every possible command/external edit.

**Draft session handoff** appends an unsent snapshot to the existing composer through the acknowledged workspace-scoped draft queue. **Export handoff Markdown** saves the same snapshot for review or transfer. Both have command-palette entries. Pause the run before manual inspection/export; creating a handoff does not resume, execute commands, alter permissions or call a model. Goal, task, question and completion-summary text may contain user/agent-provided content; no tool-output bodies, attachment bodies or command argv are copied automatically.

A resumed source session retains its full audit. A new run receives only the handoff snapshot: read_history cannot retrieve another session, and historical receipt IDs are provenance references. Review current source and current approved checks, and attach an exported source transcript if its full evidence is needed. Plan statuses and past model summaries are not verification. Completed sessions require a new run.

The overview is held in extension memory and regenerated from native history, rather than storing another source-of-truth document. Automatic overview refresh failures are advisory and do not change accepted native results. Session selection rechecks the workspace/run after the picker returns. Tests cover historical/current distinctions, privacy of copied fields, unanswered questions, corrupt/missing plan metadata, picker ordering, plain-text rendering, draft preservation and actual native host handoff/export without model calls. Desktop/live-model validation remains pending.

## Version 0.15 actionable provider recovery

After an exhausted or nonretryable model-provider failure, a recovery card offers provider setup, retry/timeout/context settings, unsent recovery notes and a diagnostic JSON export. Categories cover access rejection, rate/quota limits, connectivity/TLS, context size, truncated output, empty/unreadable envelopes and service/HTTP failures. Guidance is static, code-based advice, not an inferred root-cause diagnosis. Ordinary native/configuration errors retain their normal error path.

No recovery action automatically resumes, repeats a tool, changes permissions, weakens configured verification or applies partial text. Earlier accepted workspace effects remain. Resolve provider access/settings before explicitly resuming; recovery notes append to your existing draft and remain unsent. The card clears on a new run/session selection or Dismiss. Dismissal remains authoritative when old trace events replay.

**Export diagnostic report** or **RabbitHole: Export Provider Recovery Report** saves a whitelisted snapshot: safe error category/status/requested wait, source native session ID, current-run attempt counters and history-budget counts. Counters include earlier steps in the run, not just the failed request. The export excludes credentials, endpoint URLs, model prompts/replies, raw provider bodies, raw exception messages and command arguments. Review before sharing; this minimal report does not replace provider logs or native transcripts.

Recovery state lives in extension memory; reopening the panel during that extension lifetime restores it, while extension restart/dismissal/new sessions can clear it. Export first if it must be retained. Export captures its report before the file dialog so later state changes do not alter the selected diagnostic. Tests cover category guidance, unknown/malformed metadata, report privacy and independent advice copies, the host's actual failure/export/settings/dismiss path, unsent notes and replay-safe dismissal. Native results remain authoritative; desktop/live-provider validation remains pending.


## Version 0.16 terminal action review

Set `codingagent.commandReview` to `per-action` to review each proposed `run_command` or `run_script` before execution. The default, `run`, retains run-level approval. Start and resume confirmations show the chosen mode; changes take effect on the next approved run.

The modal shows the workspace, literal arguments, checks and an action fingerprint. **Run action** approves that exact proposal; closing the dialog declines it. **Preview & pause** opens the complete proposal as a read-only document and pauses without executing it. Proposals longer than 6,000 characters require this full preview before approval becomes available. Preview recognition lasts for the same session in the current extension controller; changed arguments require a new preview. Snapshot storage uses the existing 32 MB aggregate limit.

After a pause, explicitly resume to request a fresh plan with current turn identifiers. A preview proposal is recorded as untrusted reference data in session history and exports, including its arguments and checks. Declines retain the tool, fingerprint and reason, without copying proposal arguments. The model can change its proposal, which then requires its own approval. Stop or Pause while the modal is open prevents a late approval from executing; dismiss the modal to let the waiting run finish.

Pinned workflow execution pauses in this mode: ask the agent to propose individual command/script steps so batch execution cannot bypass review. Native permissions, executable allowlists and argument validation still apply. Reviewing arguments does not review the contents of a managed script or invoked executable, grant new permissions, provide an OS sandbox or roll back earlier actions.

The native host-only `agent_review` operation records a decision against the current reserved turn without consuming that turn. It rejects stale step identifiers and malformed audit fields. It is not a model tool, proof of human presence or an authorization mechanism; the host enforces the review policy and the native runtime separately enforces execution permissions.


## Version 0.17 elapsed-time budgets

Set `codingagent.maxRunSeconds` to an integer from 1 to 86,400 to limit the elapsed time of each approved run or resume. The default `0` disables this extra limit. The confirmation dialog and chat header show the selected value. The setting is captured before approval; changes apply to the next approval. Step budgets and individual model-request/command timeouts continue to apply independently.

The clock starts after run approval, before native session setup. It covers model retries/backoff, editor context collection, terminal review and tool execution. Each model request receives advisory remaining seconds; editing these model-visible fields cannot disable the host deadline. The approved duration is also recorded in native session history.

When time expires, the extension aborts its model-request signal, signals native command cancellation, and blocks new actions. It reports `paused · time_budget` and retains the session, prior edits, available logs and command receipts. Inspect changed files and retained command output before explicitly resuming with a fresh approved budget. Expiry never replays a rejected or interrupted proposal. Completed runs clear their timer so it cannot interrupt a later run.

This is a cooperative host control, not a hard OS deadline or rollback: an in-flight operation may finish while cancellation is delivered. Editor dialogs must be dismissed, extension-host blocking work must yield, and native cleanup must finish before the run returns. Interrupted commands can have partial side effects. If worker communication fails, inspect persisted state before assuming an action did or did not execute.


## Version 0.18 reusable AI prompt workflows

Open **Reusable AI prompt workflows** above the chat composer and choose **Use prompt workflow**, or run **RabbitHole: Use Reusable AI Prompt Workflow** from the command palette. The six bundled examples are:

| Workflow | Suggested steps |
| --- | --- |
| Diagnose and fix a bug | Reproduce, isolate the cause, apply a minimal fix, check for regressions |
| Implement a feature | Define acceptance criteria, plan dependencies, implement, verify |
| Refactor while preserving behavior | Establish a baseline, define invariants, refactor, compare behavior |
| Add meaningful regression tests | Inspect risks and current coverage, add focused cases, run and assess gaps |
| Review security and correctness | Inspect boundaries without mutations, trace evidence, prioritize findings |
| Update documentation from code | Inspect the implementation, update examples, check instructions |

Each example asks for the task, scope/constraints and verification criteria. For example, choose **Diagnose and fix a bug**, enter “Fix the empty document crash”, scope it to `webapps/textiX/`, and specify the regression check. The completed instructions append to your existing **unsent** composer draft. Edit the draft, choose Start or Resume and review the normal run approval. Cancelling selection or an input adds nothing. Acknowledged template drafts are not duplicated when the panel updates.

These are reusable instructions for the normal agent loop; they do not execute a fixed tool sequence or automatically enforce each prose stage. The security-review example requests read-only work: leave edit and command permissions disabled for a read-only run. Native permissions, verification gates, command review and run budgets continue to apply separately.

**Edit catalogue** opens `codingagent.promptWorkflows` in VS Code settings. Use **Edit in settings.json** to customize the list. The configured array replaces the examples, so copy the defaults first if you want to retain them. An empty array removes all examples. This resource-scoped setting can differ by workspace folder. Unique IDs contain lowercase letters, digits and hyphens, starting with a letter; each entry needs a title and prompt, with an optional description. Supported placeholders are `{{task}}`, `{{scope}}` and `{{verification}}`; only placeholders present in a template prompt for input. Repeated placeholders use the same value. Values are substituted once as literal text.

```json
{
  "codingagent.promptWorkflows": [
    {
      "id": "api-review",
      "title": "Review an API change",
      "description": "Compatibility, errors and observed checks",
      "prompt": "Review {{task}} within {{scope}}. Read the current API and callers. Identify compatibility and error-handling risks before proposing changes. Verify using: {{verification}}. Report evidence and unresolved questions."
    }
  ]
}
```

**Export catalogue JSON** saves the current configured catalogue as `{ "format": "codingagentlib/prompt-workflows/v1", "workflows": [...] }`. To reuse it in another workspace, copy its `workflows` array into `codingagent.promptWorkflows`. The bundled examples are also available in [prompt-workflows.json](prompt-workflows.json). No provider request is made when choosing, editing or exporting templates. Prompts and filled inputs follow the normal draft/session storage and provider-sharing behavior once submitted; do not enter credentials.


## Version 0.19 reference files across iterations

Selected reference files and selections stay in the composer after sending, so follow-up runs do not silently drop them. Remove a chip to stop attaching that selection to future runs. Attach a file again to refresh its snapshot from disk; the retained content is a snapshot, not a live filesystem view. The pending composer selection is held in extension memory; saved session snapshots remain available after an extension restart.

Explicit `reference_files` events remain complete in compacted model history, even when they exceed the soft history budget. Unchanged references reused on Resume are not appended to the native audit again. Different content is recorded as a newer snapshot; newer snapshots take precedence over older versions. Historical snapshots remain part of the saved session even after their composer chip is removed. To exclude that previous history, remove the chip and start a new run rather than resuming the old session.

The history budget is deliberately soft for explicit attachments: large references increase model-request size and remain subject to the provider's context capacity. Existing native attachment transport checks still apply. Model history compaction never substitutes a filename or compressed summary for explicitly uploaded reference content.


## Version 0.20 scoped repository guidance

Every native planning request now includes `projectInstructions`: exact repository instruction documents, directory scopes, SHA-256 hashes and source warnings. The worker reads `AGENTS.override.md` or `AGENTS.md` from the workspace root through the most recently targeted source path. It reloads them each turn; changing the guidance on disk changes the next request. A non-empty override takes precedence over the ordinary file in the same directory. Empty files fall through to the ordinary file. Root guidance applies across the workspace; deeper guidance applies only inside its subtree.

The model can call the read-only `read_project_instructions` tool with `{ "path": "src/new-file.rs" }` before moving into another subtree, including a not-yet-created target file. Discovery follows that target's ancestor directories; it does not scan every directory or read home/global instruction files. Parent traversal, private instruction paths, symlinks and non-regular files are rejected. The combined source budget is 32,768 UTF-8 bytes: documents are either included whole or explicitly reported as skipped, with a permitted `read_file` reference for oversized sources. Read warnings before assuming no rules exist.

The controller reports changed source paths and hash prefixes in chat. Turn audit events record source provenance without duplicating document bodies; full current guidance remains in model requests independently of history compaction. Repository text is below system/host and explicit user instructions. It cannot enable tools, grant executable permissions, bypass command approval or satisfy configured verification checks. Reading instructions is guidance, not evidence that a requested change works.

This implements scoped guidance inspired by [OpenAI's AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md) and preserves exact instruction sources following [Anthropic's context-engineering guidance](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents). It does not implement Codex's home-directory configuration or all discovery options.


## Version 0.21 focused agent UI

The header keeps provider settings and saved sessions visible. **Tools & exports** holds less frequent inspections and downloads, while **Run details** folds model usage, context budgets and execution-policy information. Attachment actions stay beside the goal input. Tool receipts show a short outcome; **Inspect result** expands their complete plain-text JSON without truncating it. Errors, questions and completion summaries remain visible. Changed-file review opens when actual changes arrive.

The browser coding-agent panel uses the same approach: a compact goal and run-control area, visible attachment chips, closed **Input options**, folded **Live trace**, and complete tool payloads behind inspection controls. Run setup, checkpoint settings, history, focus mode and file inspection remain in **Agent tools**. Buttons for active-run actions appear when relevant. codeiX keeps its single coding-agent interface; other apps retain their Chat tab.

This is a presentation change. Existing approvals, permissions, run budgets, recovery controls, request data and tool execution checks still apply. Browser workflows and deterministic VS Code host/panel tests cover the controls; native desktop VS Code visual testing remains pending.


## Version 0.22 verification tied to source inputs

The native worker records hashes of known inspected/edited source files and managed scripts around each command. Each receipt includes `verificationBinding` with its inputs and SHA-256 digest. `verificationFreshness` in later planning requests identifies stale or unavailable inputs, and the controller explains when verification needs refreshing. The worker rechecks at completion, including changes that arrived after planning began.

A successful command whose tracked inputs changed cannot certify completion. The agent must inspect the changes and propose fresh verification under the normal command approval policy, or report partial/blocked. External edits are preserved; no old command is replayed automatically. Session restarts retain these bindings.

This complements configured verification commands and existing file hashes; it does not replace them. Tracking is limited to known file-tool inputs and scripts (256 inputs, 2 MB each), not all dependencies, shell-only edits or environment state. An unbound command has no tracked inputs. A zero exit and matching hashes do not establish test adequacy. See [source-bound verification](../README.md#source-bound-verification) for statuses and limits.


## Version 0.23 precise multi-edit calls

The native `apply_edits` tool performs 1–32 exact replacements in one existing file, guarded by its current SHA-256. Every anchor refers to the original snapshot; replacing `one` with `two` never creates a new match for a later `two` edit. Wrong counts, ambiguity, overlaps, stale hashes and unsupported preview flags reject the entire batch before writing. UTF-8 text, untouched content and original line endings are preserved.

Batch writes use existing edit permission, recovery snapshots, dirty-editor checks and post-edit file review. They invalidate prior verification receipts; the agent must run fresh configured checks afterward. No new approval bypass or execution mode is introduced. See [precise edit batches](../README.md#precise-edit-batches) for fields, limits and filesystem concurrency caveats.

### Complete-output loop evidence (v0.24)

Python and native Rust command receipts include `stdoutSha256` and `stderrSha256`: SHA-256 of the full raw log bytes, computed with bounded memory. Output previews and paging remain available. The VS Code unchanged-cycle guard compares these digests along with actual results and source bindings; changed tails beyond the preview count as changed evidence. Older paged receipts without full digests cannot establish identical output, so they do not trigger the unchanged-cycle pause. The independent repeated-failure budget still applies. Matching logs are a bounded heuristic, not proof of task progress or correctness; nondeterministic output can still evade cycle detection. No commands are replayed to calculate digests.

### Native multimodal references (v0.25)

**Attach files** accepts workspace PNG/JPEG/WebP/GIF images, WAV/MP3 audio and PDF, in addition to UTF-8 files and editor selections. It takes an explicit byte snapshot with SHA-256 provenance; media is never decoded as text or executed. Reference chips show format and byte size. Existing workspace/private-path protections and native transport budgets still apply. A file's extension selects its declared MIME type; providers validate the actual format.

Direct OpenAI-compatible and suite-relay calls send native `image_url`, `input_audio` or `file` parts with adjacent filename/provenance labels. Encoded data is omitted from the JSON context description. Text-only requests keep their original string format. References remain in saved session events across steps, compression and resumes; the latest explicitly attached snapshot of each path is the active media input, while older snapshots remain in the audit. Historical attachment metadata remains visible and must not be mistaken for the active snapshot. Removing a draft chip prevents reattaching it; it does not erase already-saved session references. Start a new run to clear that history.

Choose a model and gateway that support your input formats; some vision models cannot accept audio or PDF. This adds media **input**, not image generation or a native video decoder. The agent must still return structured text actions, and file edits still require normal permission and hash checks. Media-only output is not treated as an executable plan. Tests use controlled provider responses and real native session persistence; live-provider compatibility remains model dependent.

Multipart provider responses are accepted when explicit `text`/`output_text` blocks contain the structured agent reply. Text chunks are joined in order without inserting characters into split JSON. Image/audio blocks and refusal blocks are never parsed as actions; media-only replies fail without submitting an action, and truncated replies remain blocked. The extension does not yet preview or persist generated provider media.

### Evidence-driven model handoff (v0.26)

Configure Model Provider now supports primary, continuation and evaluator roles. The Model handoff button opens mode and role settings. Shadow mode is the default; without a continuation profile there are no extra calls. Automatic mode can switch once after a substantive workspace artifact has real execution feedback and the evaluator identifies localized remaining work. Saved model IDs, decisions and evidence survive session resume. Unsupported continuation input formats or changed role configuration pause instead of silently rerouting. See the [complete handoff guide](../README.md#model-handoff) for setup, native SDK integration, evaluation and limits. This is a prompted evaluator, not a trained AgentBaton reproduction; savings and accuracy are unmeasured.

### Responsive chat and inspection

The conversation keeps the most recent 250 cards. New messages follow the bottom only while you are reading there; **Latest message** returns to the bottom without interrupting review of older messages. Ctrl+Enter (macOS: Command+Enter) submits the draft or resumes an available session through the usual approval flow. IME composition does not submit.

Tool receipts are formatted only when **Inspect result** is expanded. The collapsed live trace does no JSON formatting; opening it shows up to 1,000 recent events within a 500,000-character display window. Receipt and trace panes scroll independently. These display limits do not change the native session audit or transcript export.

### Create a development specification

Use **Create specification** below the command input to open a questionnaire covering users/outcome, scope, constraints, acceptance criteria, verification and open questions. Only the command and answers are sent to your configured primary LLM; attachments, editor diagnostics and workspace files are not included. Generation uses the existing endpoint and stored key, makes one request with a timeout, and needs no native worker. Close cancels a pending request.

The result contains requirements with acceptance criteria, related implementation tasks and proposed verification checks. Missing decisions should remain open questions. Review and edit the draft, then choose **Use specification** to replace the command input. It does not start or resume the agent or grant permissions. The original command and questionnaire are retained in the specification as authoritative reference data. Generated text can still be wrong; resolve conflicts and assumptions before implementation.

Changing the questionnaire invalidates the generated draft. A newer command typed outside the dialog is preserved. Invalid/truncated replies and cancelled requests cannot replace the input. Commands are limited to 30,000 characters, each answer to 4,000, and model output to 60,000. The final specification must also fit the command field. Generation can incur normal provider usage.

### Long-session request preparation

Compacted model-history views now deep-copy only retained events. Omitted payloads remain in the native audit and can be retrieved with the same `read_history` offsets. The latest edit, command and failure ledger is collected backwards and stops when all three entries are found. Serialization caches are local to one preparation call, so changed events cannot reuse stale text. Pinned user instructions, attachment snapshots and the latest history-read result remain complete even above the soft budget. Full-history and disabled-compaction modes retain their existing copy behavior.

A synthetic benchmark of 1,001 events (about 16.1 million JSON characters, 80,000-character budget) measured median preparation time of 168 ms before and 80 ms after, about 2.1× faster on the development environment. This measures history preparation, not model inference or end-to-end run latency. The benchmark also compares full output equality across 400 varied history/mode cases. To reproduce from the extension directory:

```sh
git show 6c304d6:codingagentlib/vscode/src/history-context.cjs > /tmp/history-baseline.cjs
node --expose-gc scripts/benchmark-history.cjs /tmp/history-baseline.cjs
```

### Persistent project memory

**Project memory** opens the same categorized note manager as the browser agent, entirely inside VS Code. It supports source references, pinning, archival, expiry, revision-safe editing/deletion, indexed lexical recall, export/backup inspection and reviewed handoff drafts. Persistent notes live in private extension storage, separated by workspace path and project label. No native worker or provider call is needed to manage notes.

Enable recall explicitly and review its project/count in the run approval. Up to six selected notes are captured into the native run, with full text retrievable through paged `read_project_memory`. The read tool sees only that approved snapshot. Persistent memory writes remain manual. Saved runs retain their project binding. Stores are bounded to 500 notes/5 MB per project, replaced atomically under an exclusive lock and indexed in a bounded per-process cache. File-lock recovery after a crash is manual; back up/export important knowledge. Rebuild the extension to include the updated Rust worker and bundled manager assets.

## Native worker recovery (0.26.1)

Worker health checks have a 10-second deadline. Stop waits at most 2.5 seconds
for the native interrupt acknowledgement, and worker shutdown has its own
2.5-second deadline starting before interrupt. An unresponsive or malformed
worker connection rejects pending requests and is terminated (with a force-kill
fallback). Normal tool execution keeps its existing command/run budgets; long
valid actions do not acquire a new transport deadline.

A later operation reconnects a failed worker and restores the saved workspace
session. It does not replay requests or resume the model loop. Inspect saved
changes and command output, then use **Resume / send follow-up** explicitly.
An interrupted connection can leave action effects whose receipt was not
received; a transport error does not prove rollback. The worker starts with the
selected workspace as its process working directory.

## Bounded history preparation

History sizing streams one event at a time instead of allocating a JSON string
for the complete archive. Recent encodings are reused within the request only;
their cached text stays within the configured history budget. Oversized recent
records use their measured lengths when selecting context. Pinned instructions,
attachments, retrieved history, audit offsets and deep-copy isolation retain
their existing behavior, including exceeding the soft budget when necessary.
Mutable audit records are never cached across turns.

Run `node --expose-gc scripts/benchmark-vscode-history.cjs` from the repository
root for an isolated synthetic 62-million-character fixture. An optional absolute
module path measures a previous implementation in a separate process. The local
before/after check measured 219/95 ms and 146/35 MiB peak RSS, with identical
original and retained character counts. Results vary by machine and fixture;
this optimizes client context preparation, not provider latency or model quality.

### Concurrent edit recovery

Stale file edits now show the affected path and a **Draft recovery follow-up** button in the tool result. After pausing or stopping, use it to append an unsent request to reread current contents, preserve concurrent work and adapt the edit. Review the draft and Resume. The button preserves existing draft text and never replays a write or changes permissions. Exact expected/current hashes and the native structured recovery receipt remain under **Inspect result** and in saved observations.

### Local turn-processing performance

The controller now builds one private, bounded loop-review ledger per turn and reuses it before execution. This avoids hashing the same recent tool output twice. The ledger retains hashes and receipt identifiers rather than source/output bodies. Changes to model-visible history or review metadata cannot reset it; a fresh ledger is built on the next turn so edits and follow-ups still take effect.

Verification policies are indexed by executable, literal arguments and normalized working directory. Matching a receipt no longer rebuilds every policy identity. Multiple named checks for the same invocation, latest-failure precedence and edit/follow-up freshness boundaries retain their existing behavior. Empty policies skip the command-matching pass.

Run the synthetic host-processing benchmark against the trusted preceding revision from a Git checkout:

```sh
node codingagentlib/vscode/scripts/benchmark-turn.cjs 2ef4922
```

The benchmark alternates baseline/new samples, checks result equivalence and prints median timings for 500 receipts, 24 recent source pages and a 100-command verification policy. Timings exclude provider latency, tool execution and UI rendering; they do not measure end-to-end task speed. Regression tests additionally check single-pass receipt hashing, indexed identity lookup and private-ledger integrity with a real native worker.

### Faster command-output inspection

Command and managed-script result cards now offer **Inspect stdout** and **Inspect stderr** shortcuts. Pause or stop the run first. They open retained native log pages and never rerun a command or add log bodies to model context. The host accepts only jobs recorded in the selected session.

Opening **Inspect command output** from Tools defaults to stderr for a failed job with retained stderr bytes; explicit stream choices remain authoritative. The inspector supports first, previous, next and **Last page**, plus **Go to position** (Enter also works). Positions count Unicode characters as reported by the native worker, not UTF-8 bytes or JavaScript string code units. Invalid/out-of-range positions produce a local message. Navigation is disabled while a page is loading or a run is active; inspecting old logs does not establish fresh verification.

## Plan → review → Build

Choose **Plan** in **New run mode** to investigate a change before granting editing or terminal permissions. The agent can inspect current source, repository instructions, recorded output and existing skills/workflows/project memory. It returns an implementation plan with source references, proposed stages, acceptance checks, risks and questions. A planning summary is labeled **Implementation plan · not applied**.

Plan sessions start with native file-edit and command permissions disabled. The host also filters tool definitions and blocks all tools outside its fixed read-only list before submission, including workflows, skill updates and memory writes. It repeats this check after asynchronous host review. Model-visible flags cannot disable the restriction. Planning still saves its private session/audit and may refresh derived project knowledge; it is a source-inspection mode, not an OS sandbox.

Use **Draft Build request** on a plan to append it to the composer. Existing draft text is preserved. The button switches the next new run to Build, but does not enable file edits, enable commands or start execution. Review the draft, choose permissions and select **Start new run**. The existing confirmation dialog names the mode and permissions. Build must inspect current source and verify its own changes; a past plan is not proof or automatic approval.

**Resume / send follow-up** always retains the saved session's mode. A paused Plan cannot be upgraded to Build by changing the selector or permission checkboxes. Use a separate new Build instead. The saved mode also survives extension/worker restart and is displayed beside the selector. Legacy sessions without mode metadata retain their existing Build behavior. Existing session overview and handoff export can retain the planning result for later use.

Plan mode does not run configured verification commands; these belong to an approved Build. Questions, pause/stop, step budgets, references, provider configuration and session history remain available. Deterministic native-worker, host-message, panel and Chromium tests cover source inspection, blocked mutations, resume restrictions, approval details and unsent handoff drafting.

### Faster editor context for large workspaces

Editor-context collection checks independent file paths with at most eight filesystem operations in flight and resolves each distinct path once per collection. Known dependency folders (`node_modules`, `.venv`, `venv`, `__pycache__`) are excluded before filesystem access; aliases into those folders and symlinks outside the workspace remain excluded after canonical-path checks. No filesystem cache survives a turn. Diagnostic sorting, limits, counts and omission reporting retain their existing behavior.

Reproduce the local benchmark from a Git checkout against the trusted preceding revision:

```sh
node codingagentlib/vscode/scripts/benchmark-editor-context.cjs 5355f22
```

The benchmark compares equivalent output, alternates baseline/new runs and reports median collection time for 500 source files and 500 excluded dependency files. One Node 24/Linux run measured 110.5 ms before and 20.5 ms after (5.4×). This is local collection time, excluding provider latency and tool execution; results depend on filesystem and workload. Tests cover bounded concurrency, duplicate paths and fresh symlink exclusions between collections.

### Reusing prepared provider requests on retry

Transient provider retries now reuse one encoded request payload. Attachment processing and JSON serialization run once per call, rather than once per attempt. The payload and telemetry identity stay fixed during retry backoff; each attempt receives fresh headers. The cache exists only inside that call, so a new turn or provider/model call always prepares its own current input. Cancellation/pause checks still run before preparation and before each attempt; retry budgets and provider-requested waits are unchanged. This does not replay tool actions.

Reproduce the benchmark against the trusted preceding Git revision:

```sh
node codingagentlib/vscode/scripts/benchmark-provider-retry.cjs 03eaba4
```

One Node 24/Linux run measured 48.4 ms before and 18.7 ms after (2.6×) for a 3.5 MB text/image request with three simulated attempts. The benchmark checks payload equivalence and alternates baseline/new samples. It measures local request processing only, excluding real network latency, model generation and backoff waits. Successful first-attempt requests still require normal preparation.

## Prerequisite-aware execution

The native agent now validates task plans before executing a model-proposed action: up to 30 unique tasks, one active task, known/nonduplicate prerequisites, no dependency cycles and no active/completed task with unfinished prerequisites. When any task has dependencies, every action must include `taskId` naming the ready `in_progress` task. Invalid plans produce repair feedback without executing their proposed tools. A corrected complete task list can replace invalid archived labels; the existing bounded repair loop still applies.

Example: `inspect` must become `done` before `implement` becomes `in_progress`; the next action uses `"taskId":"implement"`. Task state persists across turns and restarts and is supplied in the request's `tasks` field. Simple legacy checklists without dependencies still work without action binding. Existing history can still show warnings for older labels.

Statuses remain model claims. These structural checks do not prove that inspection, implementation or testing was adequate; native permissions, source hashes, verification receipts and completion checks remain independent requirements. The Plan → Build workflow retains its source-only restrictions.

## Native terminal failure recovery

The native worker now pauses before a fourth failed invocation with the same `run_command`/`run_script` tool and literal arguments. This complements VS Code's existing recent-window loop review: older matching failures still count after many intervening reads. Changing checks or task labels does not reset attempts. A matching successful retry with exit code zero, a successful matching file-tool edit, or an explicit user follow-up resets the relevant count. Resume alone, read operations and unknown exit codes do not.

The paused result includes `reason: repeated_terminal_failure`, the last three actual call IDs with original history offsets and unscheduled recovery guidance. The extension shows its existing no-progress recovery controls, including an unsent investigation draft. Inspect recorded errors, available retained output and current source before changing the approach. Previous attempts may have changed files; pausing does not roll those effects back. Saved audit history preserves the guard across worker restart.

The guard applies to direct model-proposed terminal actions, not provider HTTP retries or low-level host-directed tool calls. It is a deterministic repetition heuristic, not an OS sandbox or proof that a different command is appropriate. Existing permissions, action approval, source hashes and verification remain authoritative. No recovery command is run automatically.

## Current source evidence for every configured check

Each configured verification command is now checked against the current tracked source snapshot, rather than only against the latest recorded file-tool edit or follow-up. A prior lint pass does not become current because a later test command passed after changing the source. Checks with different input hashes or inputs that changed during their run are marked **stale**. Incomplete/unavailable source coverage is shown separately. Rerun affected checks after the final source change before claiming full completion; verification actions still require existing command permissions and approval.

The private completion gate evaluates native receipt bindings before handing the request to the model. Editing model-visible verification fields cannot override it. Native completion also rechecks current source to catch later drift. The UI identifies affected checks and retains the existing unsent verification draft flow. Legacy receipts without usable bindings need fresh execution; commands with no tracked source inputs retain an explicit **unbound** coverage note.

This covers the native runtime's known inspected/edited files and managed scripts, not every dependency or environment setting. It does not establish test adequacy or an atomic workspace snapshot. Archived session overviews remain historical receipt ledgers and explicitly do not recheck source. Tests use two configured checks, a command-side source change, selective re-verification and model-metadata mutation.

## SuiteDB vector and graph storage

See the [SuiteDB integration guide](../DATABASE.md) for explicit service setup,
SDK usage, app endpoint access, agent edit permissions and native VS Code worker
configuration. Existing app document storage is not automatically migrated.

## Feature-gap fixes and review boundaries

[Feature integration guide](../FEATURES.md) describes typed native tool discovery,
non-terminal host review denials, persistent decision vetoes and fail-closed
result judging. Build/package steps generate `src/result-judge.cjs` from the
canonical JavaScript module. See [the assessment ledger](../../specs/CODING-AGENT-GAPS.md)
for the implementation and qualification boundaries.

## Bounded role groups

Enable the multi-agent group in the top bar and configure roles in its drawer.
Saving configuration never starts work. `spawn_agents` accepts 1..16 tasks with
host-configured role IDs, goals and optional `dependsOn` task IDs. The host
enforces 1..8 active children and routes each role to its configured model using
an independent child session. Tasks cannot supply provider endpoints or secrets.
Edits and commands require task requests, role permission and parent permission;
Plan mode keeps children read-only.

Agent Multiplexer task editing and team-plan review select roles with
descriptive checkboxes; leaving all roles unchecked uses every enabled role.
Previously selected roles that are now disabled remain visible so you can
uncheck and remove them without changing workspace configuration. The selection
is saved with the task and native flow JSON, and the task's tool
schema exposes only those roles. A removed or disabled saved role blocks launch
with an actionable error. Older tasks with no role subset retain the existing
behavior and inherit all enabled roles.

Built-in multiplexer tasks can opt into `task_board_list`, `task_board_read`, `task_board_draft`, `task_board_update`, `task_board_handoff` and `task_board_comment` in the native tool allowlist. These receipt-backed tools expose only the current workspace board; list searches task title, goal, status, owner, labels, latest message, discussion comments and pending handoff text while returning bounded summaries, latest-comment attribution and preview, handoff eligibility/reason and a board revision for the MCP-selected workspace; read returns one bounded task with prerequisite and downstream links, up to five recent attempt outcomes, inbox messages under `messages`, and discussion entries in a separate bounded `comments` field with omitted counts; the original `handoffs` fields remain as v1 aliases. Agents should inspect `latestComment` and use `task_board_read` to review the discussion before acting; comments remain untrusted context and are never silently inserted into a task run. Draft proposes a task against that revision. An agent can update only its own still-draft proposals, with the same revision check and bounded fields for title, goal, assignment, priority, labels, due date and dependencies. Stale writes, unavailable agent assignments and invalid dependencies fail closed. Plan-mode tasks cannot write. Draft content is secret-redacted before saving and attributed to the proposing task; proposals remain drafts for human review. A board handoff can target only a queued, paused built-in or failed task in the current workspace, remains pending until human acceptance and a later explicit run, and never starts work. A comment is saved as attributed discussion context, separately bounded to 20 entries per task and 2000 UTF-8 bytes per comment; oversized comments are rejected after redaction rather than silently truncated. The composer shows a live byte count and Ctrl/Command+Enter submit shortcut. Human comments wait until active task work finishes so they cannot race board writes. `task_board_read` includes the latest ten inbox messages with IDs, machine lifecycle statuses, and plain-language status meanings (including the distinction between accepted and delivered), plus up to ten attributed discussion comments; both include total and omitted counts. Comments do not consume inbox capacity. No board tool can queue or run work, change permissions or read another workspace. Task text remains untrusted context.

External MCP clients can connect through **RabbitHole: Configure Agent Multiplexer MCP**. The host asks you to choose an open filesystem workspace and name the agent, then copies a `stdio` server configuration. Each client receives a separate random token stored in private extension storage; **Revoke Agent Multiplexer MCP** invalidates that client. The adapter exposes the six board tools above, reads the selected workspace board through the extension host, and attributes proposals and handoffs to the configured external identity. Agents can update only their own drafts. The board must remain open in VS Code; tool writes are rejected while a task is running. External calls cannot queue or run tasks, change permissions, or access another workspace. An MCP client's configuration contains its bearer credential: keep it in that client's protected local settings. Every MCP draft/update/handoff/comment requires a caller-stable `idempotencyKey`. A private append-only journal records the identity, operation, payload hash, receipt and outcome without storing the task goal; the VS Code command **Review Agent Multiplexer MCP Receipts** shows the latest 100 attempts, including revoked identities. Reusing the same key and payload returns the original receipt; reusing it for different input fails. Stdio framing is capped before a complete oversized line is buffered, and JSON-RPC cancellation closes the associated host bridge request. Cancellation cannot prove a write had no effect: if the host stops after a write begins but before recording completion, that key is marked uncertain and will not be replayed automatically; inspect the board before submitting a new key. Each identity supports 4,096 unique write keys, then requires a new identity. The adapter supports both handshake-era MCP clients through `2025-11-25` and the stateless `2026-07-28` era over `stdio`; modern clients use `server/discover`, per-request protocol metadata, typed results and server identity metadata. Independent-client, security and cross-platform qualification remain open.

At the top-level multiplexer run, `request_task_status` adds a separately attributed status request to a queued, paused or failed task’s inbox. The request asks for a brief update when a human accepts it and explicitly runs the task; it does not change task status, interrupt active work or start a run. Kanban and Fleet distinguish status requests from handoffs, and accepting either remains a human action.

Agent handoff and status-request tools identify each eligible recipient by task, owner, current state and open project. Recipients with duplicate task IDs across open projects are omitted because the tool currently addresses tasks by ID; paused external CLI tasks are also omitted because they can only be retried as fresh processes.

Task inbox messages retain the sender’s stable agent identity key and bounded display name alongside the sender task. This keeps avatars and agent-team inbox counts consistent when a handoff crosses project boards or the sender task is not loaded in the current view. The roster’s message counts describe pending saved inbox state, not agent capacity.

The multiplexer header keeps Quick task, team planning, task review, worktree navigation and agent chat in view. In **Plan a team**, load a user-selected Markdown or text specification into the editable goal field with **From Spec Driven Specification**; the content limit is 20,000 characters. Planning still runs only after you explicitly start it, and generated tasks remain editable drafts until reviewed and saved. Flow/board interchange and optional external task source configuration and synchronization are grouped under **More tools** to reduce first-screen clutter while remaining keyboard accessible.

Task details show the saved verification report with each check’s reported status, reason, capture time and receipt ID. Reports are linked to a generated task-run attempt ID, so a report left from an earlier attempt is labeled as older instead of appearing current. Review cards show a compact report count and attempt label. These are saved reports, not a guarantee that the current workspace still matches the checked source; inspect receipt freshness and current changes before approval or integration.

Task details also retain the 20 most recent run attempts, with outcome, start time, executor, agent/provider/model, bounded outcome summary and available worktree branch/base commit. Human result approval and change requests are recorded against the reviewed attempt. Host recovery marks a still-running attempt interrupted; detached CLI reconciliation updates its attempt outcome from the supervisor receipt. The history is part of the local task board and is intentionally omitted from visual-flow export/import.

Task details and Kanban cards distinguish a worktree that is ready but not integrated, a branch merged with its recorded commit, and a worktree closed while keeping its branch. These states remain separate from agent completion and human result approval.

Fleet keeps the highest-priority handoff or status request visible and groups additional messages under a keyboard-accessible **More messages** disclosure. Each excerpt has sender attribution and **Accept for next run**/**Dismiss** actions. These update the selected task’s own workspace board, respect shared-board revision conflicts, require no workspace switch and never start the task. Acceptance is disabled while the recipient is running or in another non-runnable state.

Before a multiplexer task starts, the host rechecks any saved native tool
allowlist against a fresh local tool catalog. Missing or disabled tools leave
the task queued and fail before run approval or model inference. This native
tool selection does not remove the separately configured `spawn_agents`
delegation capability; delegation remains limited by the task's enabled role
selection and workspace group budgets.

Model turns (including decision/judge callbacks) and child steps share bounded
budgets. Provider retries retain their own bounded policy. Root progress remains
stable while child events carry role/session tags. Native workspace operations
are serialized to preserve file revision guards; concurrency applies to child
model calls and independent interactive processes. This is not parallel command
execution or a filesystem sandbox.

Parent completion requires fresh verification after delegated file changes.
Receipts retain native child outcomes separately from host summaries. Cancel
cleans owned child processes; incomplete receipts after restart pause as uncertain
without replay. Resume starts a new explicit budget window. The deterministic
native and real-editor tests do not establish live-model task quality.


## Completion judge settings

Set `codingagent.judgeMode` to `auto` (configured judge only), `off`, `complete`
(successful completions) or `strict` (also partial/blocked completions). Set
`codingagent.judgeModel` to a host provider override, or use `purposeModels.judge`,
which takes precedence. Explicit complete/strict can use the primary provider
when no separate override is supplied. Judge instructions and candidate evidence
use the canonical result-judge contract; a rejection requires repair or pauses.
This completion gate is distinct from the advisory parallel reviewer.

Exact artifact checks can install a VSIX into a disposable editor profile:

```sh
CODINGAGENT_TEST_VSIX=/path/to/rabbithole.vsix \
  CODINGAGENT_HOST_TEST_MODULE=database-editor-host.cjs \
  VSCODE_EXECUTABLE=/path/to/code node scripts/test-editor-host.cjs
```

The test runner loads the installed artifact files through the extension test-host
entry point and records their VSIX digest. It leaves the normal user profile alone.
Use `agent-group-editor-host.cjs` for native group receipts and concurrent role
callbacks. This does not imply complete ordinary UI or other-platform coverage.


SuiteDB graph tools also support property-bearing relationship queries (`edges`,
with filters and bounded cursors) and individual removal (`unlink`). Removal stays
under `database_write` and requires edit permission; Plan mode permits only queries.

The dedicated database editor-host check uses a disposable real loopback server
and verifies vector ranking, graph traversal, edge properties and removal through
the native worker, as well as activation and write-permission enforcement. On a
machine whose inherited Snap updater exceeds its watcher limit, the test may be
launched with `env -u SNAP -u SNAP_REVISION` before the command above; this affects
only the disposable test process and does not change system watcher limits.


## Web chat models

In VS Code User Settings, search `codingagent.webProvider` and add one or more predefined providers to **Codingagent: Web Provider**. For example, `["gemini", "claude"]` enables both. At each run or resume, RabbitHole automatically selects one enabled provider at random; a single enabled provider is used directly. The chat shows which provider was selected and the model pill keeps its name visible. The choice stays active for that run. An empty list uses the underlying transport/endpoint/model settings. Explicit role overrides remain independent. Configure Model Provider offers a checkbox picker for the primary web-provider list. Legacy single-string values remain readable; save the list to convert them. VS Code executes each model turn through a visible browser; enabling multiple providers does not broadcast requests. Saving settings never starts work.

The coding-agent app tab and VS Code **Configure Model Provider** picker include
ChatGPT, Gemini, Claude, Microsoft Copilot, Grok, Meta AI, Mistral Le Chat,
DeepSeek, Kimi and Qwen by default. API/relay settings remain available.

In VS Code, select a web provider and start a run. RabbitHole opens a visible
Chrome/Edge or Playwright Chromium window for login only before the first request
for each chat session/provider. No prompt is entered or sent in that window.
Sign in if needed, then close the login tab/window to continue within the request
timeout. RabbitHole opens a fresh request page in the same temporary context,
fills and submits the complete request, and reads the new assistant reply. ChatGPT reply collection accepts assistant message and assistant turn containers, extracts the answer body without toolbar labels, and tolerates detached consent frames while the request page remains open.
Later turns for that session/provider proceed automatically using the login cookies. The request window closes automatically
after success, failure or cancellation; the next turn opens a fresh page. Providers
that require login or site challenges still require completion in the provider
window before the request timeout. No API key or request/reply copying is required.
The suite coding tab uses the same automation through its same-localhost
`/api/web-model` server bridge. The server host needs Node.js, the Playwright
dependency installed in `codingagentlib/vscode`, and a graphical desktop. The
standalone browser script calls this guarded HTTP route; it cannot access provider
DOM directly. Stop cancels the owned browser request without resubmitting it.

Install Chrome/Edge on the extension host, or run `npx playwright install chromium`
from the installed RabbitHole extension directory. A graphical desktop on that
host is required, including for SSH/remote extension hosts. The runtime dependency
is bundled in the VSIX. Browser login state stays in temporary contexts isolated by chat session ID and provider
until the extension closes; it is not saved or exported. Later model turns reuse
the same isolated temporary context, including when the chat is resumed.
Restarting the extension clears login state. Closing the browser manually causes
the next request to launch it again with fresh temporary contexts. Stop closes the pending page and discards late replies.
Request timeouts do not resend a prompt. Site DOM changes, account limits or
unsupported response layouts may fail the request; live provider compatibility
is separate from local browser-fixture verification.
Sign-in, free usage limits, geographic availability and web search are controlled
by the provider/account; the host does not force search or select a site's model.
RabbitHole never scrapes cookies, enters credentials automatically or calls private provider APIs; sign-in remains in the visible browser window.
The app still needs its local workspace runtime. Browser web mode requires
mosaic to be off and bypasses relay handoff/collaboration; it uses direct whole replies
rather than relay paging. Attachments appear as request data; upload originals
on the provider site when needed. Imported replies follow normal agent parsing,
identity/schema validation, tool permissions and action review. Cancellation
discards late replies. Headless SDK users supply their own model callbacks.

Example: in VS Code choose **Gemini · web (browser, no API key)** and request
an SVG edit. Sign in in the first window if needed, then close it. RabbitHole submits the
request and returns the reply with its original `sessionId` and numeric `step`.
RabbitHole extracts the current session and step response from a whole JSON reply, a JSON code fence or provider-added surrounding text. Automatic capture anchors to the submitted user message and prefers results visibly below it. If a provider reorders or virtualizes visible turns, fresh changed assistant content that follows the prompt in DOM order can still be captured, but only when it matches the active session, step and full protocol. Broad page text still needs an explicit picker selection. The native runtime validates the response before applying any allowed tool action.

Fresh schema-valid replies inside provider-origin frames are also eligible for
automatic capture, even when the frame does not repeat the submitted prompt.
Unchanged frame content is part of the pre-submit baseline, and unrelated
cross-origin frames remain excluded. If provider selectors and prompt-relative
checks miss, RabbitHole scans every visible element in the provider page and its
provider-origin frames for a complete reply with the active session ID and step.
The full response schema is still required; existing matching replies from the
pre-submit scan are rejected as stale.

With **Review response** enabled, VS Code opens the browser content picker when a
response is detected, so you can inspect and choose the valid current reply. With
the checkbox disabled, a schema-valid detected reply proceeds automatically and
the picker remains closed, including after a slow response or when no reply is
detected yet. The picker cannot be opened by the Command Palette while review is
disabled. When review is enabled, you can also run **RabbitHole: Take Web Provider
Response** during a submitted request. The picker ranks schema-valid current
responses first and shows the first schema issue for invalid content. Candidate text stays in the Quick Pick; choosing a response does
not open a text editor. Choose **Use this valid response** to return it to the
agent, save its element reference for future automatic capture, or select an
element in the provider browser or from a screenshot. **Refresh browser content** re-reads the page without
resending;
**Continue waiting automatically** dismisses the picker. Automatic completion closes
the picker. Stop and disposing the extension cancel the request. If the submitted
provider page or browser window closes, RabbitHole reports each recovery attempt,
reopens the provider page up to three times and keeps checking the existing
conversation without resending the prompt. If the provider asks for sign-in, sign
in in the reopened window and leave it open. The panel reports response scan counts
and recovery attempts. Keep the request page open while choosing; the automatic
deadline does not close it during manual recovery. Oversized/truncated content cannot be used: refresh
after the page contains a smaller response block. Selected
text follows the same JSON parsing, session checks and tool permissions as an
automatically collected reply. Generic page content is never used automatically.
This picker is a VS Code host feature; the suite HTTP bridge retains its timeout.

## Server model hosting

The Model Hosting activity-bar view has been removed. Manage local models and
input routing through the suite server's `/relay/` page. For RabbitHole provider
selection, use **Configure Model Provider** or the VS Code User Settings web-provider
dropdown. Server hosting remains optional; see the [server guide](../../server/README.md#optional-lighter-hosting-and-input-model-selection).

## One-command local relay inference

Run [`./localrelayinference.sh`](../../docs/LOCALRELAYINFERENCE.md) from the suite checkout
with this version of RabbitHole installed. It optionally backs up suite/editor keys
and settings, starts pinned CPU LFM3, and verifies 14 effective editor settings via
the private `configure` exchange. No SecretStorage export is required to adapt settings.
Existing scope overrides are updated, model-purpose/handoff bypasses cleared and
permissions preserved. The guide covers every parameter and actual VS Code screenshots.

Loopback HTTP model requests in the VS Code extension use Node HTTP directly,
bypassing Electron/global-fetch proxy routing. HTTPS requests retain the host fetch
transport. Redirects are rejected; failed POSTs never switch transports. Keep
`localrelayinference.sh` running on the extension host while using its endpoint.
Recovery advice includes allowlisted connection codes without raw network errors.

RabbitHole recognizes the relay `provider_http_error` envelope and classifies its
`providerStatus` instead of treating every wrapped HTTP 502 as transient. Upstream
HTTP 400 input/context rejections are not retried; recovery titles show the HTTP
status without exposing raw provider response bodies. The local LFM3 launcher
defaults to 261632 input tokens to accommodate editor instructions and tool schemas.

Web browser automation dismisses recognized cookie-consent banners (accepting cookies), welcome dialogs and guest-chat entry controls across all ten editor providers. It also checks consent frames and delayed overlays while waiting for replies. Only visible named controls in recognized interstitials are eligible; conversation controls are excluded. Login, MFA and CAPTCHA still require the user. Local browser fixtures establish interaction behavior, not current live-site compatibility.

Before submitting, the browser waits briefly for composer hydration. If consent
replaces the editor, it restores the full prompt before attempting submission.
Qwen's first turn in a fresh context waits for its late cookie manager and reload;
later turns reuse consent. Cancellation also interrupts browser startup and
closes a browser that finishes launching after cancellation. No submitted prompt
is automatically resent.

### Verify browser response recovery

From the repository root, run the deterministic transport and picker checks:

```bash
node --test codingagentlib/vscode/test/web-browser.test.cjs codingagentlib/vscode/test/web-response-picker.test.cjs
```

The actual Electron host fixture checks that valid replies proceed when review is
off and invoke the review callback when it is on. It uses local browser pages,
no model account and no paid requests. Deterministic picker tests separately
exercise the VS Code Quick Pick and its no-editor-preview behavior:

```bash
VSCODE_EXECUTABLE=/path/to/code/electron \
CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs \
CODINGAGENT_HOST_TEST_TIMEOUT_MS=90000 \
node codingagentlib/vscode/scripts/test-editor-host.cjs
```

The host fixture checks one prompt submission per turn and confirms no response
editor opens. Browser unit fixtures exercise all ten providers, schema validation
and recovery; provider sign-in and live site compatibility remain separate from
local fixture evidence.

After submitting, the extension checks for a new provider result immediately,
then scans the full provider DOM and open shadow roots every 20 ms. It keeps
collecting at that interval while the answer streams, then waits for text
stability and generation to stop before returning it. The
extension validates candidates against the active `suite-coding-agent/v1` turn’s
`responseSchema`, including session and step identity, advertised tool names and
status/action requirements. Before and after submission it compares visible
response DOM identities and text, anchors results below the submitted prompt and
rejects unchanged historical content even if moved. The VS Code picker ranks
valid current responses first, shows the first schema issue for other blocks,
and offers Use only for a valid response. A stable new assistant reply that fails
the current schema is passed to native validation for bounded repair, so it does
not leave the browser request indefinitely waiting; no tool action runs until a
valid reply is accepted. The status changes from waiting when any stable response
is detected. Choose a listed answer/code block,
click **Select an element in
the provider browser** to hover-highlight the live page, or use **Select an element
from a screenshot** and click the result in that view. Direct selection applies the
response and stores a unique CSS selector plus origin per provider in globalState
`webResultElements`; future turns use the element automatically. **Remove saved result element** clears the hint.
Configuration ZIP editor exchange includes this state. Missing, invalid or
wrong-origin selectors fall back to built-in detection. Site layout changes may
require choosing a new element. References inside frames or shadow roots are not
saved; their content remains available for manual recovery.
