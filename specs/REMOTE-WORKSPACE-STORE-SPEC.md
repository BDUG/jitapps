# RabbitHole shared database workspace store

Status: implementation in progress; database provider and multi-install qualification are pending.

Current implementation stores revisioned Multiplexer boards, RabbitHole session
snapshots/pages, synchronized files beneath the opened workspace, managed
scripts, and saved skills/workflows/reusable tools in separate workspace/task-
derived partitions. Runtime receipts, workflow execution status and other
transient worker files are still local-first and synchronized afterward. With shared mode enabled, the Rust worker
loads legacy session files read-only, keeps new session mutations in process
memory, and relies on action-boundary database checkpoints; it does not write
new session snapshots to the local session directory.
Migration is explicit and retains local data. Native `write_file`,
`replace_text`, `apply_edits`, single- and multi-file `apply_patch`, `delete_file`,
`restore_file`, `write_script`, `delete_script`, `skill_save`,
`workflow_save`, `tool_save`, and project-memory saves/deletes append and read
back an immutable revision before materializing the local editor/runtime
mirror. In shared mode, snapshot rollback validates all snapshot blobs first,
then commits file updates, mode changes and deletions as one bounded change set
before materializing the workspace. Script records use the stable RabbitHole session namespace; reusable
skills, workflows and tools use the runtime workspace namespace. An extension
watcher captures editor and external file changes. The database is not yet authoritative for arbitrary
process writes. The extension intercepts `run_command`, `run_script`, `nodejs`
and `python3`, runs them in a temporary workspace copy, then commits detected
regular-file changes before materializing them in the editor workspace. Their
command logs are committed through the runtime mirror. This is not an OS
sandbox: commands can target absolute paths or external resources. Shared-mode
workflows with file-writing or process steps are rejected because nested steps
cannot use the host database mediator. In shared mode, Multiplexer CLI tasks
run in a separate temporary Git worktree; changed files commit to the database
before they are pulled into the task worktree. A failed commit retains that
stage for recovery. Git metadata stays local, and the CLI remains an unsandboxed
host process. External editor writes are mirrored after a stable local
snapshot, so local bytes can exist before their database revision commits.
VS Code project memory and multiplexer follow-up suggestions are shared.
RabbitHole's completed-session suggestions are stored in the shared session
revision with a bounded three-item/2 KB-per-item schema; VS Code workspace
state is only a display cache. Migration carries local suggestions alongside
their sessions. A small
set of extension-only artifacts remains local. The worker's active lock and
transient files are excluded. Ready
multiplexer task worktrees are synchronized using a stable task-derived
workspace ID, separate from the base workspace's file namespace. Provider transaction semantics, recovery and multi-install
concurrency are not production-qualified.

## Scope

An opt-in VS Code Extend Wizard setting selects either local storage or a shared
remote store. The intended database mode covers RabbitHole workspace source files, native
worker state, project memory and the Agent Multiplexer board and follow-up
state. The current implementation covers those records through a local mirror,
with extension-only artifacts still local and the limitations listed above.
The optional `rabbithole-db` VS Code filesystem reads source files from shared
revisions and commits VS Code editor writes before updating the local mirror.
It is available after a completed migration through **RabbitHole: Open
Database-Backed Workspace** and can be reverted with **RabbitHole: Open Local
Workspace Mirror**. Native agent tools and staged commands retain their
database-first paths. The local mirror still supports Git, language servers,
build tools and terminal processes; direct terminal or external-process writes
are captured afterward and are not database-authoritative. RabbitHole report
exports and Multiplexer JSON exports commit first when their destination is a
shared workspace file; outside destinations stay local user-selected exports.
VS Code's `onWillSaveTextDocument` event is not a suitable authority boundary:
the editor may save dirty documents without firing it during shutdown, all
listeners share a 1.5-second budget, and slow or frequently failing listeners
are disabled. It can provide best-effort early capture, but it cannot guarantee
that a database commit succeeds before every editor save. The extension declares virtual workspace support and provides a database-backed
filesystem provider. The provider fails closed on unavailable or conflicting
database reads/writes. Its current watch implementation polls shared records;
latency and scale behavior need qualification. Empty directories are local
metadata, not database records. This mode covers VS Code filesystem operations,
not OS terminal writes, direct external processes, Git metadata or absolute
paths outside the workspace; do not describe it as switching every process
write to the database.
Multiplexer task worktrees use a derived workspace partition. Native file
tools use the database-first path; multi-file patches use a read-back-verified
`workspace_change_set` marker so readers ignore prepared file revisions until
the entire set is committed. Arbitrary process writes still
reach their local staging copy before database commit. The configured CLI
executes in a separate temporary Git worktree seeded from the task worktree
and current shared file revisions. After process exit, its regular-file
changes commit as a sequence of bounded, verified change sets before the task
worktree is refreshed. If a batch, database pull or refresh fails, already
committed batches remain shared and the temporary Git worktree is retained so
remaining changes can be retried. After a detached process is confirmed stopped,
task-state inspection attempts that recovery automatically; an ended
interactive terminal stage is handled the same way. This keeps CLI file changes
out of the task worktree until their database commit, but does not sandbox the
CLI from absolute paths, external resources or Git metadata.
Selected-hunk adoption previews the resulting regular-file bytes in a detached
temporary Git worktree, commits them through the shared change-set writer, then
updates the base Git index. Task-branch merging also prepares a no-fast-forward
merge in a detached worktree, commits all added, changed and deleted regular
files as one shared change set, then moves the local base branch and index to
the prepared merge commit without rewriting its already-materialized files.
These flows order the shared file commit before their base Git index/ref update;
Git refs, index state and commit history remain local. A failed local Git step
after a successful remote commit requires local Git recovery; the remote
change-set revision is retained.

Supported adapters are Qdrant, Weaviate, and OpenSearch/Elasticsearch. These
systems are document/vector indexes, not transactional filesystems. The current
adapter appends deterministic immutable revisions and detects some sibling
heads, but does not implement a provider-independent atomic workspace-head
compare-and-set, leases or fencing tokens. File, task-board and follow-up writes
now reread their revision graphs after append and fail if a sibling head is
visible; this narrows the race window but cannot prevent a stale read/write
race or guarantee immediate visibility across provider replicas. Multi-install
race safety is therefore not established. Production enablement requires a
coordination mechanism with conditional writes; clients must fail closed
instead of silently using last-write-wins.

Provider APIs expose different concurrency controls: Qdrant supports conditional
point updates, OpenSearch and Elasticsearch support sequence-number conditional
document writes, while this Weaviate REST adapter uses create-only immutable
objects. Those primitives are not interchangeable, and a lock document alone
cannot fence a paused client from writing a different immutable record after
its lease expires. The adapter therefore does not advertise any of them as a
workspace transaction or strict multi-writer guarantee. The current supported
mode is append-only collaboration with sibling preservation and conflict
resolution; provider visibility delays can still defer conflict detection.

## Logical schema target

Every record has `schemaVersion`, `tenantId`, `workspaceId`, `recordType`,
`recordId`, `revision`, `parentRevision`, `createdAt`, `updatedAt`, `actorId`,
`contentHash`, and `payload`. Tenant/workspace/actor IDs are opaque stable IDs,
not filesystem paths. All queries filter on exact tenant and workspace IDs.
Unknown schema versions, malformed records, hash mismatches and cross-tenant
results are rejected.
Tenant/workspace filters are application-level partitioning, not authorization.
Weaviate also scopes requests to its native database tenant, but Qdrant payload
filters and OpenSearch/Elasticsearch query filters do not prevent a credential
with collection/index access from querying another partition. Operators must
configure provider-side credential and collection/index permissions for their
security boundary; the adapter does not provision per-team database users or
ACLs.
The current adapter also binds deterministic record IDs to their payloads:
file IDs to canonical paths, chunk IDs to file revision and ordinal, session
page IDs to session snapshot and ordinal, and singleton board/migration IDs
to their declared record family. These checks run on append and every provider
read, before a record is consumed by a sync layer.

The production target includes these record families:

- `workspace_manifest`: immutable v1 binding of tenant/workspace identity,
  schema version and enabled record families. Mutable sequence, migration
  progress and current root revision remain in revisioned records rather than
  this create-once identity record.
- `workspace_file`: normalized relative path, MIME/encoding, regular permission
  bits, byte length, SHA-256, chunk descriptors and ACL metadata. File bytes are UTF-8 or binary
  chunks stored as payload documents; vectors are optional retrieval metadata
  and never replace authoritative bytes.
- `workspace_revision`: immutable file chunk with parent file hash, ordinal,
  chunk count, encoded bytes and verified length.
- `workspace_change_set`: a bounded immutable manifest that makes a prepared
  group of file revisions visible together after its full revision and chunk
  set has been read back and verified.
- `agent_session`: session metadata and bounded event-page references. A new
  snapshot can reuse immutable pages from its parent and append only new events;
  each page reference records the snapshot revision that created it.
- `multiplexer_followups`: bounded suggestions keyed by stable task and session IDs, with goal hashes and update times.
- `multiplexer_board`: revisioned task records and board layout, with stable
  task IDs and links to session IDs and workspace revisions.
- `actor_lease`: actor identity, lease expiry and fencing sequence, stored only
  through an adapter capable of atomic conditional updates.

Large files and event histories are chunked below provider request limits.
Chunks include the parent record ID, ordinal, count, byte length and digest;
incomplete sets are not visible as committed revisions. Secrets, API keys,
provider credentials and local machine paths are excluded from shared records.
Provider credentials stay in VS Code SecretStorage under keys scoped to the
database provider and endpoint origin; changing the endpoint cannot silently
reuse a different database's credential.
Regular permission bits (including executable bits) are part of each file
revision and are restored on workspace mirrors; legacy records without a mode
are interpreted as private files with mode `0600`.

## Provider mapping

Each provider has a versioned mapping document and explicit index/collection
setup. Qdrant uses UUID point IDs, payload filters for tenant/workspace/type,
and payload-only authoritative data unless vectors are explicitly configured.
Setup requires Qdrant 1.17 or newer because immutable revision insertion uses
the `insert_only` upsert mode. Concurrent first-time setup is idempotent: a
client that loses collection/index/class creation re-reads and verifies the
resulting schema before enabling writes. Point writes use `ordering=strong` and
wait for completion; point scrolls request `consistency=all`, so a workspace
read checks every replica rather than relying on one Qdrant peer. See the
[Qdrant consistency controls](https://qdrant.tech/documentation/scaling/consistency-guarantees/)
for the provider semantics and replica availability tradeoffs.
Weaviate uses a versioned collection with typed metadata, native multi-tenancy,
and one deterministic database tenant per tenant/workspace pair. Every create,
read and list is scoped by that native tenant, so the adapter never scans other
workspaces' records and filters them locally. Weaviate 1.20 or newer is required
for native multi-tenant collections (REST consistency controls are available
from 1.18), and object creates, reads, deletes and collection
listing request `consistency_level=ALL`. Existing non-multi-tenant classes
must be migrated to a new collection because Weaviate makes this setting
immutable. Tenant/workspace/type/record identity and `contentHash` fields are
filter-indexed; opaque payload JSON is not searchable or filter-indexed. On an
existing multi-tenant class, `contentHash` must have a ready filterable index
before this adapter accepts writes. If the index is absent, an operator must
complete and verify a supported Weaviate reindex or migrate records into a new
versioned class; setup does not launch a potentially long server-side reindex.
See [Weaviate's
replication consistency model](https://docs.weaviate.io/weaviate/concepts/replication-architecture/consistency)
for its tunable read/write guarantees. OpenSearch/Elasticsearch use
versioned indices, strict mappings, keyword identity fields, bounded payloads,
and create-only immutable document IDs. Their writes wait for
`refresh=wait_for` before search-based read-back and sibling checks, adding
refresh latency to each immutable record. The adapters still do not provide
workspace-head compare-and-set. Provider setup validates TLS, authentication,
limits and capabilities before enabling writes. HTTPS is required except an
explicit loopback development endpoint. Redirects, URL credentials, arbitrary
headers, cloud metadata destinations and cross-origin credential forwarding
are rejected.

These provider operations must not be confused with a transaction over the
workspace revision graph. Qdrant `insert_only` protects one point ID, and
OpenSearch/Elasticsearch `_create` protects one document ID; neither
conditionally advances the current workspace head. Weaviate creates one object
per immutable revision and scopes it to a native tenant, but its documented
distributed consistency is eventual and it does not offer transactions or
serializability. Consequently, the common adapter currently guarantees
immutable revision IDs and detects sibling revisions when they are visible;
it does not guarantee that concurrent installs immediately observe all siblings
or elect a single canonical head. Weaviate teamwork must account for replica
convergence, and no provider is currently qualified for production-grade
multi-writer serialization. A future adapter may advertise stronger guarantees
only after it uses and verifies that provider's conditional-write primitive.

The canonical adapter API is `health`, `readHead`, `readFile`, `listFiles`,
`commitRevision`, `readSessionPage`, `writeSessionPage`, `readBoard`,
`writeBoard`, `migrate` and `verifyMigration`. Calls have bounded time, request
and response sizes. Reads and immutable writes retry a small bounded number of
times after timeouts, connection resets, rate limiting, and transient gateway
or service errors; non-idempotent operations are not retried. Writes are
idempotent by operation ID. A successful HTTP response is not enough:
committed revision hashes and workspace head must be read back and verified.

## Extend Wizard and configuration

The VS Code Extend Wizard offers `Local` and `Shared database` storage modes.
After migration, it can open an optional `rabbithole-db` workspace filesystem
that makes VS Code editor reads/writes database-backed before local mirror
materialization. Database mode remains unqualified for concurrent multi-install
writer fencing, and terminal or external process writes remain local-first.
Database setup selects provider, endpoint, tenant/workspace identity, index or
collection, and SecretStorage credential. A capability check shows the target
and enabled data classes before applying configuration. Settings never contain
the API key. Configuration changes do not migrate or delete data implicitly.
An explicit command can update provider settings later.
After a successful connection, the Extend Wizard offers **Migrate local work
now** or **Migrate later**. Choosing the first option enters the same local
inventory preview and explicit migration confirmation used by the standalone
migration command; configuration alone never begins a data copy. Local source
data remains available after migration, and an interrupted migration can be
reviewed and explicitly resumed.
Tenant/workspace IDs partition adapter reads and writes but do not grant
authorization. Provider-side permissions must restrict each credential to its
intended collection/index and tenant boundary.

The wizard explains that source files remain materialized in the opened
workspace for VS Code, Git and build tools. It shows sync state, current remote
revision, pending local changes and unresolved conflicts. Offline edits remain
local pending work and cannot be described as shared until committed.
File-sync checkpoints are scoped to the canonical local root, partition ID,
provider, endpoint, collection, tenant ID and workspace ID, so a checkout
repointed at another database cannot reuse revision bases from the previous
target. The wizard closes old sync handles without pulling during
reconfiguration, retains the local checkout, and enables shared mode only
after the new target's initial pull succeeds; differences remain visible as
conflicts.

## Migration

Migration is an explicit operation with preview, confirmation, copy,
read-back verification and a durable journal. It enumerates regular files
beneath the workspace and ready task worktrees, RabbitHole session/runtime
state, project memory, the multiplexer board and follow-up suggestions. It
also includes reusable Multiplexer browser flows in their own derived
workspace namespace; flow save/delete and archive replacement are database-first.
It excludes `.git`, active locks and temporary files; other regular workspace
files, including untracked files and `.env`, are included in the preview.
Before copying, it records a fingerprint of each partition and the combined
source snapshot. Each partition records pending/running/complete/failed state
and a bounded result summary. Resume re-runs idempotent reconciliation for all
partitions, including completed ones, so a status mark never substitutes for
checking the source against current remote records.
File partitions commit bounded groups of at most 1000 files and 512 MiB through
a read-back-verified `workspace_change_set`; completed groups remain valid if a
later group fails, and rerunning the same fingerprint skips already matching
files. After all copies, source fingerprints are checked again; drift leaves
the journal failed so the changed sources can be reviewed and migrated again.
Rerunning a failed migration uses idempotent imports and retains all local
files. A completed journal is historical evidence only; a later migration
with the same source fingerprint starts a new reconciliation and rechecks every
partition against current remote records before enabling shared mode. The
journal is stored as immutable revisions in the shared
database. Before final fingerprint verification, migration drains pending
filesystem watcher captures and scans its mirrored partitions for local
changes made during the copy. Watchers remain active after completion for
subsequent local-first editor changes. Resuming a journal marked running requires explicit confirmation
that no other install is still migrating; a create-only lock prevents a second
install from acquiring the same active migration, but does not provide a lease
or fencing token. Migration does not create an independent backup, delete
local files or implement a transactional database cutover. Shared mode is
enabled only after all partitions and the final source fingerprint verify; a
failed local-only migration leaves local mode enabled and retains completed
database batches for confirmed resume.

The VS Code command `RabbitHole: Sync Shared Workspace Now` drains queued file
watcher captures and then explicitly reconciles changed local files and remote
revisions for the opened workspace, RabbitHole runtime, project-memory file,
saved browser flows and ready task worktrees. It reports unresolved file
conflicts, attempts independent partitions even when one fails, and commits
file changes in bounded batches. This is a recovery and operator-triggered sync
action; it does not change the local-first behavior of terminal/external process
writes or add a cross-install fencing primitive.
In shared mode, an absent remote Multiplexer board is an empty shared board;
the client never silently substitutes its private local board. Explicit
migration is the only path that imports that private board into shared storage.
Shared follow-up suggestions follow the same rule: an absent remote record does
not expose per-install suggestions, and migration snapshots the local follow-up
store before remote state is loaded.

## Collaboration and recovery invariants

- The database is the source of truth only after verified cutover.
- Every file/session/board update uses an expected revision and actor identity.
- Concurrent writes preserve both revisions and produce a visible conflict;
  no client silently overwrites another install.
- Multiplexer task records carry a per-VS-Code-host run-owner ID while a task is
  running. Opening the shared board only auto-recovers a running attempt owned
  by the current host session when that host has no active task controllers;
  foreign, previous-session or legacy ownerless runs remain running until a
  human verifies the owner stopped and explicitly marks the task interrupted.
- Session event sequence numbers are unique within a session; page hashes
  detect missing, duplicate or reordered events.
- A board task update cannot change another task without its revision check.
- Interrupted migration, sync or provider outage preserves the last verified
  local mirror and an inspectable retry state.
- Export/backup is provider-independent and includes schema version, hashes,
  and a manifest; restore validates fully before cutover.
- Database mode cannot claim all writes are remote while any agent tool,
  terminal process, script, browser action, editor extension or multiplexer
  subsystem can modify source files without the sync mediator.

## Implemented v1 record schema

The adapter accepts `workspace_manifest`, `workspace_file`, `workspace_revision`,
`workspace_change_set`,
`agent_session`, `session_page`, `multiplexer_board`,
`multiplexer_followups`, `migration_journal` and `migration_lock`. It validates
the common tenant/workspace envelope,
content hash, timestamps and per-type payload keys, types, identifiers and
bounds on both append and read. Before a mirror starts syncing, each install
creates or verifies the immutable `manifest-v1` workspace identity record,
binding the tenant, workspace ID, provider, collection/index, schema version
and enabled record families. A mismatch fails closed before workspace writes
begin. A versioned local schema manifest drives
provider mapping setup; setup verifies required Qdrant keyword payload indexes
for tenant/workspace/type/revision lookup and conditional content-hash deletion,
Weaviate property types, vectorizer and index flags, or strict search-index field
types before enabling writes. Unknown record types and fields fail closed.
The v1 `multiplexer_board` record stores a bounded task array rather than
independent task records. When board branches conflict, the resolver can merge
changes to different task IDs from their uniquely nearest common ancestor;
overlapping changes to the same task remain a manual revision choice.
Follow-up conflict resolution applies the same common-ancestor merge to
different task IDs, while competing suggestions for one task remain a manual
revision choice.
Migration start acquires a deterministic create-only `migration_lock` record.
Journal reads reject a complete migration with unfinished partitions, a failed
migration with a running partition, and result summaries attached to any
non-complete partition.
Only its owner may release it after recording completion or failure. A crashed
install leaves the lock in place; resuming requires explicit confirmation that
the previous process is no longer active. If the journal is failed but the lock
remains, the same run can be explicitly resumed for the unchanged source
fingerprint while preserving completed partitions. A completed journal may
release only its matching stale lock; unrelated lock/journal pairs fail closed.
Lock removal is compare-and-delete on Qdrant (payload-filtered deletion),
Weaviate (tenant-scoped batch deletion filtered on exact identity and
`contentHash`), and OpenSearch/Elasticsearch (sequence-number conditional
deletion). Weaviate schema verification requires a ready filterable
`contentHash` property before any writes, so older classes without that index
fail setup closed until an operator performs and verifies the schema migration.
Project memory is stored as an aliased `workspace_file`; it does not use a
`project_memory` record type. `workspace_revision` stores base64 file chunks.
Session pages have ordered page indexes, event counts, and SHA-256 hashes of
their canonical event arrays; each session manifest repeats the page hashes so
the reader checks both page content and its reference. This detects page
substitution and corruption, while the immutable revision graph preserves
older snapshots. Existing v1 pages created before page hashes were introduced
remain readable and may be referenced by later snapshots; every newly written
page includes a hash. Board, follow-up, and session revisions support explicit branch
resolution. The migration journal stores source fingerprints and per-partition
progress; its create-only migration lock has no lease or fencing token. Actor
leases are not implemented.

## Current implementation limits

The current v1 adapter maps all data classes to a provider collection/index and
uses append-only records, bounded payloads and content-hash read-back. It does
not yet enforce the full logical schema above: actor leases and backup/restore
are absent. A
`workspace_change_set` marker gives compliant readers a logical visibility
boundary for multi-file agent patches; providers still do not supply atomic
multi-record writes or cross-install compare-and-set. The migration journal is immutable progress tracking, not a
lease/fencing protocol or atomic cutover. Qdrant/Weaviate/OpenSearch/Elasticsearch
behavior has not been qualified against supported server versions.
The 30-second background pull, plus per-inference/action refresh, and record
pagination need large-workspace load measurements. Visible conflicts pause the
agent, but refresh does not provide an atomic lease or fencing token. Treat this
as an implementation preview, not production-grade shared storage.

In the VS Code preview, native `write_file`, `replace_text`, `apply_edits`,
`delete_file`, and single-file `apply_patch` actions use a database-first host
path: immutable chunks and the file revision are written and read back before
the local editor mirror is replaced. Multi-file `apply_patch` writes all
immutable chunks and file revisions first, then appends and reads back one
`workspace_change_set` manifest before materializing any affected local file.
Readers ignore file revisions whose manifest is absent or does not reference
that exact path and revision. A detected sibling
revision stops local materialization and keeps both database revisions for
resolution. RabbitHole checkpoints each session before model work and after
completed tool actions; a failed checkpoint pauses the run before another
action. Append-only snapshots reuse committed event pages. Managed
script/skill/workflow/tool writes use the same database-first commit
path. Workspace-skill and visual-workflow editor save/delete actions also use
that path in shared mode. Workspace and runtime mirrors refresh before model
requests and action execution; visible conflicts pause the run. This narrows
stale-read windows without providing atomic coordination. One-shot `run_command`,
`run_script`, `nodejs` and `python3` actions run in a temporary workspace copy;
detected regular-file changes commit before the local mirror is updated, and
command logs use the runtime mirror. This is not an OS sandbox, so commands can
still bypass staging through absolute paths or external resources. Interactive
child-process tools, reusable-tool execution, the agent `package_results` tool
and project-knowledge tools are not advertised or dispatched in shared mode
because their native paths write outside the shared database mediator. The
user-facing result ZIP export stores its runtime artifact in shared storage
before exporting it, and uses a database-first commit if its chosen destination
is inside the workspace. When the ordinary `file` workspace is open, editor writes still reach the
local mirror before watcher synchronization. The optional `rabbithole-db`
filesystem instead commits and verifies editor writes before mirror updates. In shared mode, workflow status is retained in
the database-checkpointed session; workflows with file-writing or process steps
are rejected because nested native execution cannot use the host database
mediator. External editor watcher events coalesce for 120 ms; changed files are captured with
two matching snapshots 50 ms apart, then committed as sequential bounded
change sets (at most 1000 files and 512 MiB each). If a later batch fails,
earlier committed batches remain shared and local bytes remain available for
retry. Background capture visibly skips individual files over the 64 MiB
limit; explicit migration preview still fails on such a file so the source
scope is not understated. CLI task
worktrees pull before launch and watch for changes while the process runs; a
failed watcher commit aborts the process and final sync prevents the task from
being reported complete. Local bytes can still exist after the
process wrote them, so these paths do not yet satisfy a strict
database-authoritative write path.

## Acceptance and evidence

Required before production claims: provider contract tests for all adapters;
two-install concurrent edit and fencing tests; offline/reconnect tests; chunk
boundary and corruption tests; migration resume and rollback tests; workspace
mirror drift detection; worker tool and terminal mediation; session/board
revision races; backup/restore; credential redaction; installed VS Code wizard,
editor and task-board flows; and load/latency measurements against stated
limits. Update the status report only with observed command results. Until these
checks pass, remote workspace storage is not production-qualified.
