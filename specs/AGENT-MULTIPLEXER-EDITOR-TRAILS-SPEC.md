# Agent multiplexing, markup editing and development trails

Status: implementation in progress. The VS Code multiplexer has a tested
built-in-agent queue slice and redacted native verification export; trackiX has
tested manually linked trail metadata and receipt-summary import validation;
`muxiX` has a tested local-runtime queue with bounded, read-only parallel tasks; `rstiX` has a bounded
WYSIWYG editor foundation. None of these partial implementations establish the
full requirements or production readiness in this specification. Existing suite
agent, `markiX`, and Coding Agent SDK features remain implementation assets, not
proof of completion.

## Product references and scope

The requested capability references are used as behavior targets, not source
code to copy:

- [wmux](https://github.com/openwong2kim/wmux): durable multi-agent panes,
  fleet attention view, worktree fan-out and selected-hunk adoption, bot
  delegation, cross-agent messaging, browser automation, restart recovery,
  usage-aware scheduling, and explicit permission gates.

- [amux](https://github.com/mixpeek/amux): parallel agent tasks, shared task
  board, scheduling, and usage-limit recovery in a self-hostable control plane.
- [dmux](https://github.com/standardagents/dmux): isolated Git worktrees and
  branches, multiple agent CLIs, durable task terminals, project selection,
  file/diff inspection, hooks, and merge/PR actions.
- [Entire](https://entire.com/): goals linked to code changes, agent session
  capture and checkpoints, review/evaluation gates, continuous project memory,
  and search across code, commits, and sessions.

The implementation remains local-first and must not imply cloud hosting,
authenticated third-party provider access, a secure process sandbox, or live
Git hosting integration where those are not actually configured and verified.

## VS Code multiplexer and `muxiX`

Browser flows are workspace-scoped, bounded JSON action sequences. Recording
supports navigation, click, and type actions only; typed values are never saved,
and navigations containing query or fragment data are rejected. Replay executes
one step per tool call, so the existing host review and native receipt apply to
every action. Flow files use private extension storage separate from temporary
screenshots, survive task cleanup, and contain no browser profile, cookies,
storage state, or executable script. Listing and deleting flows are host tools;
arbitrary JavaScript evaluation is not supported.

Both surfaces share a versioned task/session model and offer:

- create, queue, schedule, pause, resume, cancel, inspect, and archive tasks;
- launch one or more configured CLI agents or the built-in Coding Agent;
- offer explicit bounded CLI parallelism only across clean, distinct task
  worktrees; built-in workers remain sequential while the editor host owns one
  native controller;
- configure model/provider, role/persona, skills, tools, permissions, goal,
  verification commands, timeout and retry/usage policy per task;
- scope built-in task delegation to a selected subset of workspace-configured
  multi-agent roles; legacy tasks with no saved subset inherit all enabled roles,
  and a selected role that is later disabled blocks launch until task review;
- inspect the local native tool catalog and restrict each built-in task to a
  bounded allowlist; this can select native tools already exposed under host
  permissions or task-scoped browser tools that require per-action host review;
  selection cannot grant file-edit or OS-command permissions, stale saved
  selections fail before run approval or model inference, and configured
  multi-agent delegation remains separately controlled by task roles;
- provide a graphical flow canvas with editable task nodes, prerequisite
  connectors, persisted placement, multi-node selection and movement, alignment,
  distribution, selected-subgraph duplication with fresh task IDs, zoom/pan, and
  automatic DAG layout reset; node/group drag updates only moved nodes and
  incident edge geometry on animation frames instead of rewriting the full graph;
- create isolated Git worktrees/branches, show dirty state and diffs, browse
  task files with exact preservation of valid filename whitespace, and offer
  explicit merge/close actions with conflict handling;
- review bounded textual diff hunks across task worktrees and adopt a selected
  set together only after clean-base, stale-input, and full-patch checks,
  preserving valid whitespace and UTF-8 filenames in Git diff headers;
- show live lifecycle and per-node prerequisite readiness (waiting, blocked
  with the source reason, and completed without a result), plus output, usage,
  checkpoints, review and verification evidence; persist enough state to recover after reload/restart without
  replaying uncertain side effects;
- provide a Fleet attention list across open projects with direct workspace
  navigation and clear reporting when project/task scan limits are reached;
- offer explicitly selected, host-mediated browser tools to built-in tasks,
  with dedicated Playwright contexts and bounded, provenance-bearing receipts;
  browser tools cannot inherit workspace file or process access;
- preserve a validated provider rate-limit reset delay through the local relay
  and schedule a saved built-in task session to resume no earlier than that
  reset, with an explicit per-task option to leave the failure for manual review,
  while retaining the ordinary VS Code run approval; external CLI tasks, missing
  reset metadata and waits outside the schedule bound remain manual;
- support multiple repositories/projects, keyboard navigation, responsive
  layouts, clear empty/error states, and explicit launch permission review.

The VS Code extension registers a distinct Activity Bar container/view for the
multiplexer. It must remain useful when no provider is configured, make model
and credential choices explicit, and never start an agent merely by opening or
configuring the view. CLI execution uses literal executable/argument vectors,
workspace validation and bounded output; shell interpolation is not used to
construct launches. Worktree cleanup and merge/delete operations require an
explicit user action and preserve uncommitted changes.

Graph edits use a candidate board and commit only after full dependency validation; rejected queue, schedule or run edits leave both memory and persisted task state unchanged. Canvas position changes use a serialized single/group transaction; storage failure restores in-memory state, a rejected save publishes the authoritative board back to the webview, workspace switching waits for pending saves, and extension shutdown drains the position-save queue. Tasks with dependents cannot be deleted or archived until those dependency edges are removed, so visible workflows cannot silently lose prerequisite nodes.

Current partial implementation: the extension registers an `Agent Multiplexer`
view with a bounded per-workspace task board, persona/model/skill/permission/
timeout and built-in tool allowlist configuration, topological queue execution,
sequential built-in runs, opt-in bounded batching for currently ready independent CLI tasks,
and persisted one-time scheduling through the built-in Coding Agent controller,
run approval, pause/stop,
and interrupted-task review. Schedules are bounded to one minute through one year,
re-arm on extension activation, and still invoke normal run approval when due; after
a failure, simultaneous remaining tasks become queued for explicit review.
Tasks can also select a configured external CLI with an absolute executable and
literal JSON argument vector, require a ready dedicated worktree and per-run
warning/approval, and use bounded runtime/output, cancellation, redaction and a
minimal child environment. CLI paths/arguments are omitted from muxiX interchange.
A worktree is not an OS sandbox, and provider credentials/session recovery remain
CLI-owned.
Recovery implementation slice: when the extension host restarts, a built-in
task with a saved native session is marked interrupted and exposes an explicit
Resume saved session action. The runner continues that session with its saved
step/history state and does not append or replay the original goal. Loading the
board never starts work automatically. Approved CLI jobs are owned by a detached
local supervisor and continue when the extension host or VS Code exits; a reopened
board reconnects through a private local control socket and reconciles bounded,
redacted output and the final receipt. If the supervisor or machine stops, the CLI
process cannot be resumed: the task is marked interrupted for worktree review and
an explicit fresh retry. Interrupted built-in tasks without a
saved session also require a fresh queued run after receipt review. This process continuity is scoped to the same live machine and does not provide
reboot recovery or keep a built-in model stream alive while VS Code is closed.
Provider quota recovery implementation slice: a provider's `Retry-After` delay
is retained in the local relay's sanitized error envelope. After bounded model
retries are exhausted, a failed built-in task with a saved native session may
be scheduled to resume no earlier than the provider's stated delay, within the
existing one-year schedule bound. When due, it resumes that session through
the existing run approval. Missing/invalid reset metadata, external CLI
failures, unavailable saved sessions and over-bound delays stay failed for
manual review; no account switch or CLI replay is inferred.
Task telemetry implementation slice: each built-in task persists bounded model
attempt, failure, retry, reported-token and elapsed-request counters across
resumes. The task card distinguishes unreported or overflowed token usage from
zero. These are provider-reported usage figures rather than a billing ledger;
external CLI process usage is not included.
Tasks can carry a validated trackiX issue key and explicitly export a bounded
bundle of ID-only session references and redacted native verification summaries
for matching issue evidence import. Session records remain pending in trackiX;
check records preserve the receipt summary status and can become stale when the
linked issue changes. The export omits raw command output and source content.
The extension now has opt-in batches of up to eight independent external CLI
tasks, matching wmux's documented fan-out ceiling. A batch may include tasks
whose prerequisites completed in an earlier graph stage; the queue re-evaluates
readiness after each stage. Each batch verifies clean,
distinct prepared Git worktrees and collects every per-task launch approval
before starting; per-task cancellation and failure cancellation of batch
siblings are supported, and built-in tasks remain sequential. CLI output is
redacted and retained as a bounded 4 KB task result for downstream context. This is Git worktree isolation, not an OS security sandbox.
Extension deactivation now stops and awaits active built-in/CLI work, and a pending CLI approval cannot launch after shutdown starts. Concurrent built-in task sandboxes remain open. A
bounded task file browser scans no more than 5,000 Git path candidates per
request using bounded parallel metadata checks, lists at most 1,000 tracked or
non-ignored regular files, and reports when either limit truncates results. It
opens validated files in the VS Code editor;
search, paging and browsing tasks without dedicated worktrees remain open. The
generic VS Code CLI contract has deterministic process
and host-flow tests, but no named CLI provider, live model run, cross-platform
process validation, packaged VSIX or hostile-process sandbox qualification has
been completed.

Worktree lifecycle implementation slice: task boards can explicitly prepare a
task branch in a sibling `.rabbithole-worktrees` directory, inspect bounded Git
status and diffs, merge only when both worktree and base are clean and the base
HEAD still matches the recorded starting commit, and close only clean worktrees
without force removal. Preparation starts from committed HEAD and excludes uncommitted base changes. A clean base remains the default; if it is dirty, a separate confirmation can explicitly create the task branch from HEAD while leaving those edits untouched. The task records that its base changes were excluded, and merge/hunk adoption remain unavailable until the base workspace is clean. Merge and close are separate confirmed actions. The extension worker can run directly from the derived
worktree path without registering it as an editor workspace folder. Native
sessions are rooted there and the task stores that root for inspection/resume.
Concurrent workers and editor diagnostics scoped to a worktree remain unqualified.

Multiplexer dependency-graph implementation slice: task records now carry up to 32 prerequisite IDs and board validation rejects missing, self-referential and cyclic edges. The VS Code board renders an interactive SVG dependency graph: pointer or keyboard connects output/input ports to edit prerequisite edges, and focused edges can be removed with the keyboard. Nodes open the full task editor for model/provider, persona, skills, runtime, timeout, permissions and typed schemas. Board normalization rejects missing, self-referential and cyclic edges, and rejected updates leave the current board unchanged. Tasks without saved coordinates use automatic DAG layering; dragging a node persists its bounded board-local x/y coordinates. Zoom controls and background panning support larger flows. Shift-click or Shift+Enter selects multiple nodes; dragging moves the selected group. Node and group dragging now updates only incident connectors plus moved minimap markers, not every edge and marker in the graph on each animation frame. Align-left, align-top, horizontal distribution and automatic DAG layout reset persist batched positions atomically. Duplicating a selection creates fresh drafts, preserves task configuration, rewires internal graph edges and typed input keys, retains external prerequisites, and never copies sessions, results or worktree state. A navigation minimap displays nodes, dependencies and the current viewport; clicks and arrow keys navigate the canvas. Shift-drag creates a selection marquee, Ctrl/Cmd+Shift-drag adds to the selection, and Shift+Enter adds the focused node; selection remains transient canvas state. Explicit queue execution topologically orders ready tasks, refuses individual runs with incomplete prerequisites, stops after a prerequisite failure, and leaves dependent tasks queued. Opt-in parallel CLI batching batches up to eight independent ready CLI nodes at every graph stage after their prerequisites complete. The Chromium fixture covers rendering, 390 px overflow, and proportional drag updates on a 100-node/2,672-edge graph; model/view tests cover graph validation and failure behavior. Each built-in graph task can select Plan or Build mode. Plan mode reuses the native read-only tool policy, forces edit/command permissions off, and cannot be selected for an external CLI whose OS process boundary cannot enforce that policy. The mode survives muxiX interchange; muxiX Review imports as Build with a review note.
Completed prerequisite tasks retain a redacted, 4 KB-bounded summary; a dependent run receives these summaries labeled as untrusted context with task/session provenance. The summary cannot change permissions, and CLI tasks receive only the bounded receipt-derived fallback when no model summary exists.
Canvas configuration slice: task nodes show the configured provider, skill count and native tool policy in the graph. Nodes also show built-in/CLI runtime, edit and command permission state, multi-agent setting and verification-check count. Their accessible description carries the full model, persona, skills, tool selection and permission configuration; selecting a node opens the detailed editor. Multi-selection can apply persona/provider together, or apply skills/tool allowlists to built-in tasks. The host accepts only these configuration fields, rejects missing/duplicate IDs, archived/running nodes and mixed CLI selections for built-in-only fields, validates the candidate board before persisting, and restores the previous in-memory board if persistence fails. The graph tool policy remains a subset of the live host catalog; this UI cannot grant permissions. Deterministic host tests cover persistence rollback and CLI incompatibility, and Chromium verifies model, skill, tool and runtime configuration presentation.

Tool-policy enforcement slice: the multiplexer passes its selected native tool names into the host controller, which filters the already permission- and mode-filtered tool set before each model request. The extension model adapter applies the same allowlist again after live resource overrides, so the task selection remains a removal-only constraint at the final model boundary. The controller test verifies the exact tool set exposed to the model. This does not grant tools, alter native permissions, or qualify external CLI tools.

Persisted tool configuration must remain visible and unchanged when a reopened editor has not rediscovered its live tool catalog. Editing or running that task must preserve its saved allowlist; an empty catalog cannot be interpreted as a user clearing the selection. The editor keeps saved-but-not-currently-discovered names visible as selected entries and locks changes until discovery refreshes the catalog.

Per-task verification configuration slice: built-in tasks can define up to 20 literal executable/argument checks in the visual task editor. Definitions use the Coding Agent verification contract (unique names, bounded argument vectors, workspace-relative cwd and bounded timeout), persist with the task, survive duplication, and replace workspace-default checks for that task. The existing native permission, command allowlist, receipt and source-freshness gates still decide whether checks can run and count as passed. External CLI tasks must clear this built-in-only configuration; muxiX interchange records a mapping note instead of transferring executable commands. Model and browser tests cover normalization, bounds, clone behavior and editor save payloads. This does not prove that configured commands are adequate tests or qualify a packaged VSIX.
Version-1 muxiX interchange preserves prerequisite edges and typed JSON input/output schemas, validates missing/cyclic references at both ends, and keeps imports as drafts. muxiX now exposes prerequisite selection and bounded typed ports; the queue orders prerequisite tasks first and passes validated outputs as untrusted data. The VS Code board validates typed dataflow on task edits, queueing, scheduling and launch: input properties must name selected prerequisite IDs, required values need a producer output schema, and producer types/required fields must satisfy consumer contracts. Legacy boards still load for review; a new run is blocked until incompatible contracts are corrected. Interactive terminal and detached-supervisor modes cover local task-pane and process-lifecycle slices, but do not establish full wmux pane orchestration, reboot/cross-machine recovery or service-grade durability. The board remains a task DAG editor rather than full automatextiX workflow-node parity.

Agent handoff implementation slice: built-in Controller tasks can send a bounded, redacted message to another queued, paused or failed task in an open project. The message is persisted in that task inbox, and only explicit recipient acceptance makes it context for a later explicit run/resume. The recipient may accept for a later run or use **Accept and run task**; the latter starts the task only after the recipient's click and still uses the normal built-in run approval or CLI worktree/launch confirmations. Handoff context is labeled untrusted and cannot grant permissions. Delivery receipts are recorded in the sender session; accepted messages become uncertain after host interruption and require explicit retry confirmation. This does not provide live shared state for muxiX, closed projects, CLI-to-CLI messaging, or phone notifications.

Fleet implementation slice: the VS Code view aggregates up to 100 tasks from
each of the first 50 open projects, with a 500-task display cap. It sorts
interrupted, failed and paused tasks first, then completed review candidates,
running tasks and idle work. Filters expose Needs you, Ready to review, Running,
Idle and All. Rows open a task only after validating that its workspace remains
open. Counts of missing/corrupt project boards and scan-limit omissions are
surfaced. A paused built-in task's bounded, redacted pending question appears in
its Fleet row; **Answer** opens the task and requests a follow-up before the
saved session can resume through the normal VS Code approval flow. The Fleet
does not scan closed projects or provide phone approvals and push notifications.

Live progress slice: built-in step, plan, action-result, verification, review and
question events update the selected task row in Fleet as well as the board card.
Progress and question text are redacted and bounded, and board writes are
debounced to 500 ms per active task; shutdown flushes pending progress after
active work is drained. CLI output retains its separate byte-bounded output-tail
path. Fleet question answering is desktop-only and retains the task's existing
run approval and session permission boundaries.

Hunk review implementation slice: the VS Code view can collect bounded text
diffs from ready task worktrees, display individual hunks, and apply a selected
set together to a clean base workspace index and working tree after explicit
confirmation. The operation re-reads current task diffs, rejects stale or
unsupported file-operation selections and oversized patches, checks the entire
patch before application, and creates no commit. Rename/mode/new/deleted-file
partial operations and binary diffs are unsupported. This is not a full diff
review UI with inline comments, line-level staging, or a merge-conflict editor.

`muxiX` is registered as a full suite app with its own landing page, model,
renderer, persistence/recovery, undo, AI adapter, icon, prompt starters,
workspace recipe, app catalog entries, tests and documentation. Browser-only
operations may manage task definitions and inspect relay sessions; invoking
local processes or Git worktrees is available only through an explicitly
connected local runtime and must disclose that boundary.

`muxiX` now has a registered browser task multiplexer with bounded task
configuration, local persistence/recovery, explicitly authorized one-time
scheduling, JSON interchange, Undo/Redo, and reviewed AI proposals. After explicit confirmation, it launches durable sessions through the local
Coding Agent runtime. The board defaults to sequential execution and can opt into
up to three concurrent tasks only when every selected tool is on a fixed
read-only allowlist and edit/command permissions are off. Concurrent runs share
the relay workspace; a queue failure cancels the other active sessions. All
tasks check live tool
permission metadata, pins exact catalog skill revisions and named relay-profile
identities, persists session IDs/results, and recovers interrupted work without
automatic replay. Schedules are bounded to one minute through one year and fire
only while a muxiX page is open; due schedules wait for the next app open after a
full browser close. The app locks task fields while a schedule is active, and imported/proposed
schedules are reduced to drafts. Current browser coverage stubs the app executor; the shared
adapter and server-backed durable runtime have separate tests. muxiX and the
VS Code board now exchange bounded version-1 JSON task bundles. VS Code imports
as deterministic, deduplicated drafts only and exports drafts with mapping notes;
agent/provider/skill choices are resolved locally, tools and modes are not
silently treated as equivalent, and session IDs remain non-resumable references.
Focused model/view tests cover the import/export mapping and no-auto-run boundary.
The boards still have separate state/controllers and do not provide shared-state
synchronization. muxiX concurrency is limited to allowlisted read-only tasks;
independent writable task sandboxes and merge coordination remain unimplemented.

## `rstiX` WYSIWYG editing

- Open/edit Markdown and reStructuredText files directly in an editable visual
  document view, with source, split, outline, search/replace, undo/redo, and
  safe import/export.
- Support common headings, paragraphs, inline emphasis/code/links, lists,
  block quotes, tables, code/literal blocks, images and references where the
  source syntax can be preserved. Unsupported Sphinx directives, raw HTML,
  includes and extension syntax remain visible, source-editable and unchanged;
  they are never evaluated.
- Keep bytes/source authoritative and preserve unchanged blocks, line endings,
  directives, options, IDs and need relationships. Editing one block must not
  canonicalize unrelated source. Validation/recovery failures preserve the
  current document and offer the original draft for download.
- Keep existing Sphinx-Needs graph, provenance, dependency and project-memory
  workflows available alongside the document editor.

`markiX` is an existing source-preserving editor implementation candidate. Any
shared editor code must be factored as a documented module or packaged safely;
copying its current bounded Markdown/RST subset does not establish full format
support or production readiness. rstiX's visual block rewrite preserves that
block's detected line-ending style. Its structure toolbar can insert headings,
paragraphs, lists and code blocks at a block boundary and delete a supported
selected block; unknown directives/roles, literal blocks and reference
definitions adjacent to structural edits remain unchanged. The Chromium fixture
checks insertion/deletion beside complex CRLF RST and activates deletion with
the keyboard at 390 px viewport width. This does not expand the parser's
supported syntax or establish full format fidelity.

## `trackiX` development trails

- Link a human goal/issue to one or more agent sessions, worktrees/branches,
  commits, diffs, checks, reviews and merge status. Each evidence item records
  origin and timestamp; an issue status or agent summary alone is not evidence
  that code is correct or merged.
- Import/store session traces and checkpoints with bounded size, secret
  redaction, path validation and explicit retention/deletion controls. Search
  issues, prompts/goals, sessions, files and commits locally.
- Represent acceptance checks/evals as versioned requirements with observed
  run evidence, pass/fail/blocked status and stale-input detection. Review
  findings link to locations and stay actionable until resolved or dismissed.
- Keep current issue board/sprint behavior, JSON/CSV interchange, undo/redo and
  local recovery. Git operations never run from viewing a trail; committing,
  merging, publishing or deleting branches is a separate explicit action.
- Do not upload source, traces, prompts, credentials or inferred memory to
  Entire or another hosted service unless the user configures and invokes an
  integration.

Graph edits use a candidate board and commit only after full dependency validation; rejected queue, schedule or run edits leave both memory and persisted task state unchanged. Tasks with dependents cannot be deleted or archived until those dependency edges are removed, so visible workflows cannot silently lose prerequisite nodes.

Current partial implementation: trackiX stores bounded, versioned acceptance
requirement definitions with stable IDs per issue. Check evidence can link to the
exact requirement revision; changing/removing the requirement or changing the
issue inputs makes the result stale while retaining it. It also stores linked
goal/session/checkpoint/commit/diff/check/review/merge evidence records per issue,
with timestamps, origin labels, pass/fail/blocked/pending status and issue-revision
stale detection. Its explicit VS Code export reads linked session records from
the selected workspace's native store and emits up to 50 content-free event
summaries plus a task checkpoint with status, event/tool/failure counts and
verification statuses. Trace records omit prompts, plans, file paths, command
arguments, tool output and source contents; unavailable session records are
reported and omitted. The same export can include a read-only Git snapshot
(commit, branch, bounded relative paths and aggregate line counts) for a Git
workspace. The snapshot does not infer dirty-file ownership by task. Local issue
search includes evidence text, including goals, sessions, commits, paths and
trace tool/status names. This is explicit export-time capture, not continuous
session/Git discovery or automatic issue linking. Acceptance requirements can
also bind a literal executable and argument vector. **Run check** is an explicit
per-run action through the local RabbitHole workflow-command endpoint and
requires the executable to be in the host allowlist. It uses no shell, records a
bounded redacted receipt, and captures issue/requirement revisions before
launch; edits during execution make the receipt stale. This is a local manual
run, not CI, background tracking, or a full evaluation framework. It inherits
the local server user's privileges and workspace; the browser UI warns against
credentials in portable argv. Browser coverage mocks the command response while
testing UI wiring, redaction, and edit-during-run staleness; a separate
integration check exercised the actual local endpoint with allowlisted Python.
Actionable finding review workflow remains open.

## Acceptance and release evidence

For each surface, tests must exercise the actual registered entry point, model
validation, persistence/recovery, permission-denied and cancellation paths,
keyboard-only operation, narrow layout, and export/import round trips. The
multiplexer additionally needs real editor-host lifecycle checks and isolated
temporary Git repositories for branch/worktree/merge cases. Parallel CLI queue
acceptance must prove clean distinct worktree preflight and batch approval before
any process starts, the eight-task bound, per-task cancellation, sibling
cancellation on failure, receipt persistence, and no automatic merge. Interactive
CLI terminal acceptance must also verify literal argv launch, minimal environment,
explicit approval, timeout/Stop behavior, exit reconciliation after extension
reload, focus of a matching terminal, and interrupted recovery when no terminal
remains. Terminal output must remain visibly distinct from detached captured and
redacted output; persistence across VS Code restart or machine reboot is not
promised without host-specific qualification. `trackiX` trace
acceptance must verify native event reduction, redaction/content omission,
event and file bounds, unavailable-session reporting, duplicate import,
searchability, stale inputs, and explicit removal/retention. `rstiX` needs
fixture-based source-fidelity tests for Markdown and RST, including CRLF,
unknown directives/roles, references, literal code, and visual edits adjacent
to untouched complex syntax. `trackiX` needs native trace validation,
redaction, provenance, stale-check and retention tests.

Production readiness remains unproven until release packaging, editor-host and
browser qualification, provider/runtime failures, security boundaries, and the
relevant all-suite gates have been observed. Multiplexer position acceptance
must cover concurrent single/group moves, rejected validation, storage failure,
canonical webview recovery, workspace switching, and shutdown with pending
saves. Each report must state which local
runtime, agent CLI, provider, Git host and packaging targets were actually
tested.

Installed-release qualification now exercises the packaged RabbitHole VSIX on
Linux x64 with VS Code 1.147.0 in a disposable profile. It opens the actual
Agent Multiplexer view, saves a configured draft, renders its graph node, and
confirms that these actions do not call the model provider. This covers one
installed editor/package target; it does not qualify Windows/macOS, CLI PTYs,
live provider quality, reboot recovery or remote phone approvals.

CLI output is shown in a per-task disclosure pane and retained in the existing
workspace task board as a redacted UTF-8 tail capped at 12 KB. The extension
checkpoints active output on a bounded debounce and flushes pending output during
shutdown; the pane restores the tail after reload. The task board and its
configuration archive include this receipt, while muxiX interchange excludes it.
Output is a bounded diagnostic tail, not a durable full transcript. It cannot
keep a CLI process alive after extension shutdown, and restart recovery marks
uncertain CLI work interrupted instead of replaying it. Stream bursts update
each affected pane at most once per animation frame.

Native visual flow bundle slice: the VS Code multiplexer can export/import a version-1 `rabbithole-multiplexer-flow` JSON bundle. It preserves task goals, agent/provider IDs, skill and native-tool selections, permission/mode settings, verification definitions, bounded typed schemas, prerequisites and canvas coordinates. Imports allocate fresh task IDs, remap internal dependency and schema keys, and always create drafts; opening a view or importing a bundle does not queue or execute work. Runtime/session state, worktrees, receipts, output, usage and results are excluded. External CLI tasks are represented as built-in drafts with a note because executable paths and argument vectors are host-specific. This native format is for visual-flow round trips; muxiX interchange remains the intentionally mapped cross-app format. The model and VS Code host tests exercise state stripping, ID/schema remapping, CLI omission and no-launch import. This slice does not establish full wmux durable process/pane behavior or production release qualification.


Detached CLI continuity implementation slice: after explicit user approval, the extension starts a detached per-task Node worker that owns the external CLI process independently of VS Code. A private local control socket provides status and Stop after host reload. A bounded journal stores only process state, a redacted output tail and result/receipt; it does not retain the task prompt or CLI arguments. Reopened boards reconnect to live tasks and reconcile completed workers; lost workers are marked interrupted for worktree review and explicit retry. The journal lives in VS Code global extension storage and is omitted from configuration archives because process IDs cannot be restored on another host. Terminal entries are bounded by 30-day retention and a 500-record cap when terminal entries are available. This is same-machine process continuity, not reboot recovery, provider-session resume, or an OS sandbox. Linux host fixtures exercise launcher exit and reattachment; cross-platform and packaged VSIX qualification remains open.

Recovery performance slice: detached CLI status reconciliation runs at most eight
independent local status checks at once, then applies all observed task updates
with one board persistence operation. The bound avoids serial socket latency on
larger boards without creating additional agent processes. A 25-task fixture
checks the concurrency ceiling and single final board state. This does not
qualify very large boards beyond the 100-task model limit or remote runtimes.


Interactive terminal implementation slice: CLI tasks persist a `cliMode` with `detached` as the backward-compatible default or `terminal`. Terminal mode uses VS Code integrated terminal options to launch the validated executable directly with literal expanded arguments, the prepared worktree cwd, and a strict minimal environment. It remains behind the existing ready-worktree and per-run approval checks, supports timeout and Stop by disposing the PTY, and provides a Show terminal action for a matching running task. A monotonic task update timestamp forms a per-run terminal identity so retries cannot attach to a prior attempt. The terminal stream is not captured, redacted, or written to task history. A matching terminal can reconcile state after extension reload; a missing terminal becomes interrupted and needs an explicit fresh retry. Deterministic API-fake tests cover argv, environment, completion and cancellation, and the Chromium fixture covers saved task mode. No real editor-host PTY launch, cross-platform behavior, VSIX release or restart persistence qualification has been performed for this slice.

Host-mediated task browser tools now expose bounded navigation, page text, selector click/fill and screenshot capture as explicitly selected multiplexer tools. Each action requires a modal approval. Browser actions are committed through a native-session begin/result receipt; interrupted actions become uncertain on resume and are never replayed. Browser output is treated as untrusted data and text is secret-redacted. Screenshot artifacts are stored under private extension storage with integrity hashes and passed as image attachments only to image-capable providers. Contexts are isolated by workspace/task and close on task stop/completion/archive/delete, workspace switch and extension shutdown. The provider-chat Playwright bridge remains separate because it owns provider login state, selectors and response extraction. Deterministic fixtures cover schemas, task isolation, bounds, cancellation, artifact integrity/cleanup, host approval order, native receipt correlation and restart uncertainty. Local system Chrome and an installed Linux VS Code package have now been exercised; the installed package run passed 13 checks, including selecting a browser tool, approving the task, approving its browser action in the real editor, navigating system Chrome to a local fixture, and returning the native receipt to the model. Permission-denial UX specific to browser actions, Windows/macOS, screenshot consumption by a live model, full wmux parity and production readiness remain unqualified.
