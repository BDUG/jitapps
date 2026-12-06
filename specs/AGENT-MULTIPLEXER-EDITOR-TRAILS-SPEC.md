# Agent multiplexing and development trails

Status: implementation in progress; the merged JitApps checkout has not yet
rerun qualification for the combined implementation. The VS Code Multiplexer includes a
visual task graph with per-task agent/model/skill/tool controls, task and
worktree navigation, explicit worktree setup and teardown, opt-in parallel
queues, Tab-driven next-step drafts, reusable task templates, automatextiX
workflow exchange, and bounded `trackiX` evidence export/inbox handoff. The
parallel checkout recorded deterministic and installed Linux VS Code evidence
for some paths before integration; that evidence does not qualify this combined
JitApps tree.
Windows/macOS installed qualification, live-provider suggestion quality,
positive remote CI/check retrieval, broader `wmux` parity, and hosted CI
execution remain open. None of the current evidence establishes full
production readiness or an OS security sandbox. Existing suite agent,
`markiX`, and Coding Agent SDK features remain implementation assets, not proof
of completion.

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

## Reusable task templates

The extension exposes a machine-global `codingagent.multiplexerTaskTemplates`
library bounded to 50 entries and 512 KiB. A template is an allowlisted,
normalized built-in task configuration: title, goal, persona, provider/model,
mode, workspace skill names, revision-pinned codeiX shared skills, native tool
allowlist, permissions, multi-agent roles, verification commands, timeout,
retry and review policy. It excludes task ID, status, prerequisites,
typed flow schemas, canvas position, worktree/setup/CLI settings, runtime state,
session, output and result data. Saving is explicit from a built-in task form;
using one creates a fresh `draft` in the active workspace and never launches
work. Deleting a template leaves existing tasks untouched. Workspace skill/tool
and agent references are workspace-dependent and must be validated by the
normal launch path. Pinned codeiX shared skills resolve by catalog ID and
SHA-256 before run approval; missing or changed revisions fail closed. Machine
settings use the existing manifest-discovered archive bridge.
Host unit tests cover bounds, normalization, archive-compatible setting
storage, clean draft creation, no execution, and deletion; webview browser
coverage verifies the controls and messages. Installed-editor and cross-host
configuration portability qualification remain release gates.

## Agentastic behavior comparison

The requested Agentastic references are behavior targets, not a request to
copy its macOS application or to imply that this repository contains its
website. Current comparisons are grounded in the [Agentastic Tab follow-up
design](https://www.agentastic.dev/blog/tap-tap-tap-follow-up-prompts), its
[worktree setup guide](https://www.agentastic.dev/blog/agent-worktree-environment-setup),
[worktree isolation pitfalls](https://www.agentastic.dev/blog/parallel-claude-code-worktree-problems),
[setup and teardown script lifecycle](https://www.agentastic.dev/docs/guides/setup-teardown-scripts),
[worktree documentation](https://www.agentastic.dev/docs/features/agents),
the [Agentastic blog index](https://www.agentastic.dev/blog), and its
[release notes](https://www.agentastic.dev/whats-new).

- **Tab for next tasks:** the VS Code Chat composer and task prompt field cycle
  up to three suggestions, preview them into editable drafts, and require the
  normal explicit send/run approval. Suggestions are capped at 600 characters
  and use bounded repository facts; optional GitHub CLI PR/check facts are
  included only when available noninteractively. Chat suggestions persist by
  workspace/session across editor restarts. A completed session with no cache
  offers an explicit recovery action; opening it never sends a provider request.
  Linux installed VS Code coverage passes. The positive GitHub PR/check probe
  and live-provider suggestion quality remain unqualified. Task requests expose
  pending state and suppress duplicate provider calls; failures leave an
  explicit retry path, and results are discarded if the source task's session,
  prompt, eligibility, or archive state changes while inference is in flight.
- **Worktree setup and isolation:** task worktrees are adjacent to the
  repository. The task card can prepare one from committed local `HEAD`, or,
  after a distinct modal confirmation, resolve and fetch `origin`'s published
  default branch and prepare from that exact fetched commit. The latter updates
  only the `origin/<default>` tracking ref; it does not switch or edit the base
  checkout. The selected source, branch and commit are recorded with the task.
  Both paths keep uncommitted base changes out and require a second explicit
  confirmation when the base is dirty. A configured literal setup command runs only after a separate review;
  its environment identifies the task and base commit. The shipped recipe
  allocates checked, stable per-task ports and namespaced Compose projects
  through a private registry shared by all workspaces in the same VS Code
  profile. First assignment checks currently bound loopback ports; ports are
  not held OS reservations. A task-card stop action records success and blocks cleanup or setup edits while
  its local active marker exists. The marker is not a live Docker health check,
  ports are not held OS reservations, and databases are not provisioned or
  migrated. The task card can also ask for a GitHub pull request number and, after a separate modal confirmation, fetch `refs/pull/<number>/head` from `origin` into a task-specific ref and worktree. The exact fetched commit and PR number are recorded; the base checkout and branch are unchanged, and dirty base changes require a separate confirmation. This depends on the remote publishing GitHub-compatible pull-request refs and does not provide a sandbox boundary. A repository setup recipe can provide additional project-specific preparation, but does not supply isolation guarantees.
- **Trails:** Multiplexer tasks can export bounded, content-reduced session,
  verification, checkpoint and verified worktree Git facts for explicit import
  into trackiX. An opt-in per-workspace watch atomically refreshes a
  user-selected local bundle after debounced task-board saves. The Multiplexer
  can also send a bounded bundle to the loopback suite server inbox after an
  explicit confirmation; trackiX presents it for explicit matching-board import
  or dismissal. For worktrees explicitly based on a recorded GitHub PR, export
  also makes a bounded noninteractive `gh pr view <number>` request and records
  the observed state, review decision, mergeability and check summary (or an
  explicit unavailable state). TrackiX imports this as pending check evidence;
  a changed newer observation marks the prior snapshot stale and appends the
  new one as pending, a repeated matching observation refreshes its timestamp
  without adding a duplicate, and an older observation cannot roll back newer
  evidence. It does not approve, merge, or close the PR,
  and the read can be stale by the time it is reviewed. Other branches do not
  trigger this lookup. Live PR #36
  lookup and no-check normalization are verified; the repository has no PR with
  a nonempty check rollup, so positive check retrieval remains unqualified.
  The installed Linux VS Code roundtrip covers Multiplexer send, the disposable
  real suite inbox, explicit trackiX review/import and post-commit acknowledgement.
  Windows/macOS installed-editor import remains unqualified.
- **Worktree/task navigation:** the multiplexer provides a multi-project Fleet,
  task board, workspace picker, task/worktree inspection, and a view-scoped
  `Ctrl+Tab` picker for open project roots and prepared task worktrees. It
  shows the configured agent persona and task status, ranks pending questions,
  result reviews and interrupted work before ordinary worktrees, and uses
  recent activity as a tie-breaker. Pending question content is not shown in the
  picker. Project board reads are concurrency-bounded; the picker revalidates
  the chosen task checkout before opening it in VS Code. This does not provide
  Agentastic's system-wide switcher or dedicated native editor tabs; VS Code
  remains the editor and workspace host.

These differences are tracked as open requirements rather than being inferred
as complete from the Tab or Flow designer qualification.

## VS Code Agent Multiplexer

The companion [Agent Multiplexer UX and capability roadmap](AGENT-MULTIPLEXER-UX-ROADMAP.md) defines the prioritized human/agent experience, reference patterns, missing capabilities and product acceptance gates. This specification and its implementation ledger remain the source of truth for detailed contracts and observed evidence.

Built-in VS Code Multiplexer model choices are sourced from enabled local relay
profiles. Requests pin the profile ID and revision; team planning uses the
relay active profile for all three rounds. Existing task routes can be mapped
through an explicit migration wizard that previews the number of affected tasks,
requires confirmation, and clears task model overrides owned by the relay
profile. The migration does not rewrite Coding Agent settings or external CLI
tasks.

The Coding Agent chat is the conversation and run surface: it owns prompt entry, session navigation, edit/command approval, execution mode, provider selection, pause/stop, and run-scoped tools. Keep workspace edit and command permissions visible while grouping secondary run options in a compact disclosure. The Agent Multiplexer is the durable task surface: it owns task configuration, task permissions, team planning, queueing, worktrees, board views, and task lifecycle actions. A linked task conversation may navigate to the Multiplexer task editor, but the chat must not duplicate task configuration controls; editing there opens the selected task in the Multiplexer without starting a run.

The VS Code extension and the standalone muxiX app are separate Agent
Multiplexer product surfaces. The extension stores its durable per-project task
board at
`.codingagentlib/multiplexer/board-v1.json`. JSON flow import/export is an
optional design-transfer feature, not a required persistence or synchronization
mechanism. The Kanban/Flow selection is a VS Code webview UI preference and must be restored after webview reload without modifying task-board data.
The task editor exposes separate workspace-edit and OS-command permissions for each task. When editing a saved task, its action reads **Save task** and persists the edited task configuration to the project board; new work reads **Save draft**.
The task editor exposes each task’s goal/content and configuration, including a selectable relay profile. A **Global task config** tab contains reusable global task templates and profile-wide queue concurrency settings, which persist through VS Code global state. Per-task Run, Resume and Retry controls are disabled with a reason until every prerequisite is completed and declared typed inputs validate; the host repeats readiness checks at launch.
A **Projects** tab manages the local project folders in the open VS Code workspace. The first folder is labeled `<default>` in the tab and project picker and is selected when no saved project choice exists. Users can add a folder or remove a folder from the workspace; removing it never deletes files or its saved task board, and at least one folder must remain open. Project list changes refresh the picker and keep the selected project valid.
Task-card titles and status/priority pills use separate rows so a narrow Kanban lane cannot squeeze the title to a one-character column. Local Coding Agent native sessions and Multiplexer task definitions/results persist under `<workspace>/.codingagentlib-rust/` and `<workspace>/.codingagentlib/multiplexer/board-v1.json` respectively; a window restart retains saved data, while an active built-in run is interrupted and must be explicitly resumed from its saved session.
The Kanban heading and accessible board name identify whether lanes are grouped
by lifecycle status or agent; Flow hides Kanban-only filters. Agent-grouped lane
headers appear only for owners with saved tasks and summarize running tasks,
queued or scheduled tasks, and tasks requiring attention (review, failed,
cancelled, interrupted, paused with a pending question, overdue, or carrying a
pending/uncertain handoff). Fleet, Kanban attention filters, and agent summaries
use the same rule. These counts use the complete workspace
board so filtering does not obscure an owner's workload; lane badges separately
show visible and total card counts. Cards continue to show each task's own
lifecycle and priority. Acceptance checks must cover grouping, workload
summaries, and the Kanban/Flow visibility switch against the shipped webview
markup.

The Coding Agent workflow designer and Agent Multiplexer expose an `automatiX`
JSON bridge for agentic task graphs. Import accepts automatextiX Agent nodes and
an optional manual trigger, maps Agent-to-Agent edges to task prerequisites, and
creates read-only drafts. Trigger payloads, field mappings, relay model profiles,
and planning/tool-call limits are not transferable.
Import retains compatible native tool IDs as a task allowlist, exact codeiX
skill IDs/content hashes as pinned task references, and the Agent timeout as
the task run limit. It adds
task notes when a relay model profile or step/call limits need manual
reconfiguration. A pinned shared skill must still resolve at its exact hash
from the destination loopback catalog; a missing or changed pin fails before
inference. The editor displays these separately from workspace skills and can
remove a pin before saving. Prompt-relevant default codeiX skills continue to
load separately. Tool IDs are revalidated against the destination runtime.
Imported tasks remain drafts with edit and command permissions disabled regardless of
the source flags. Export emits a manual trigger and Agent nodes from active
task definitions, including compatible tool selections and run timeout, while
omitting sessions, runtime state and host-specific settings. Import never queues
or runs tasks; each task must pass the normal review and run approval.

Browser flows are workspace-scoped, bounded JSON action sequences. Recording
supports navigation, click, and type actions only; typed values are never saved,
and navigations containing query or fragment data are rejected. Replay executes
one step per tool call, so the existing host review and native receipt apply to
every action. Flow files use private extension storage separate from temporary
screenshots, survive task cleanup, and contain no browser profile, cookies,
storage state, or executable script. Listing and deleting flows are host tools;
arbitrary JavaScript evaluation is not supported.
The ConfigManager archive now carries normalized flow records through a
validated extension-data section capped at 8 MB. Restore maps workspace names
and order to the open destination folders, stages each flow directory and rolls
back prior replacements if a later workspace fails. The archive excludes local
paths, browser profiles, cookies, storage state and original typed values.

Both surfaces share a versioned task/session model and offer:

- create, queue, schedule, pause, resume, cancel, inspect, and archive tasks;
- make **Stop queue** cancel an active task or CLI batch, abort preflight/approval
  before a task reaches the runner, and leave all not-yet-started tasks queued;
- launch one or more configured CLI agents or the built-in Coding Agent;
- offer explicit bounded CLI parallelism only across clean, distinct task
  worktrees. An experimental built-in parallel queue option can batch independent
  ready tasks only when each has a distinct prepared worktree; it defaults off,
  is bounded by the same one-to-eight concurrency limit, and still requests each
  task's normal run approval. Extension-host and installed Linux VS Code fixtures
  now exercise simultaneous built-in model requests and task-specific worktree
  reads with deterministic providers. The installed fixture also covers a
  review-gated successful task while an independent sibling remains active, and
  simultaneous per-task browser navigation with separate approved page receipts.
  The installed Linux scenario now also exercises task-scoped native writes and
  approved commands in each prepared worktree, plus approved screenshots whose
  task-isolated PNG bytes reach the declared image-capable provider with matching
  artifact hashes. A separate extension-host integration covers an allowlisted
  task-message handoff to a queued recipient. These deterministic paths are
  qualified on Linux; Windows/macOS, live-provider quality and broader wmux
  parity remain open. A built-in
  task with a distinct prepared worktree owns a separate native worker/session
  store for its run; the Chat worker stays open and is restored by identity. Each
  Controller run exposes a frozen callback context with its worker, controller,
  session accessor and optional task runtime identity. Model/handoff requests use
  that worker/controller and a snapshot of the task provider config, memory
  binding, resource overrides and capabilities; browser screenshot lookup uses
  the task identity plus its base workspace scope. Task action review, diagnostics
  and post-action change capture use the task root/worker. Other direct
  preparation/action callbacks and approval UI still share extension state;
  Controller lifecycle/model telemetry is task-bound. Tasks without a worktree
  reuse the open workspace worker to respect the native workspace lock;
- configure provider and an optional configured model ID, role/persona, skills, tools, permissions, goal, verification commands, timeout and retry/usage policy per task; model IDs remain constrained to the selected VS Code provider configuration and credentials/endpoints stay in host settings;
- offer a direct **Delegate to agent** flow that chooses a discovered workspace
  persona and creates a named task draft; delegation does not invoke a model or
  start the task, and the saved task still uses normal queue/run approval;
- scope built-in task delegation to a selected subset of workspace-configured
  multi-agent roles; legacy tasks with no saved subset inherit all enabled roles,
  and a selected role that is later disabled blocks launch until task review;
- inspect the local native tool catalog and optionally restrict each built-in task to a
  bounded allowlist; an unchecked control means all host-available tools, while a
  checked empty allowlist means no native or browser tools; this can select native
  tools already exposed under host permissions or task-scoped browser tools that require per-action host review;
  selection cannot grant file-edit or OS-command permissions, stale saved
  selections fail before run approval or model inference, and configured
  multi-agent delegation remains separately controlled by task roles;
- expose `send_task_message` as an explicit built-in task tool when another
  eligible task exists in an open project. Include it in task tool selection
  and enforce that selection at the model boundary. Messages are bounded,
  secret-redacted pending inbox entries; recipients must accept them before a
  later explicit run. Sending never launches or interrupts a task, and a
  delivery receipt must remain correlated to the sender's native session;
- provide a graphical flow canvas with editable task nodes, prerequisite
  connectors, persisted placement, multi-node selection and movement, alignment,
  distribution, selected-subgraph duplication with fresh task IDs, zoom/pan, and
  automatic DAG layout reset; node/group drag updates only moved nodes and
  incident edge geometry on animation frames instead of rewriting the full graph;
  selecting one node immediately exposes its agent, model, skill and tool controls;
  applying a configuration to one node or a group is one validated, atomic board
  update; the selected configuration controls stay disabled until that exact
  save request succeeds or fails, so a delayed response from an earlier board
  publish cannot overwrite newer edits. Skill/tool changes remain limited to built-in tasks; the graph
  editor distinguishes unrestricted tools (`null`) from a checked empty allowlist
  (`[]`) so users can disable all tools intentionally without losing the reset path;
- support an optional, explicitly configured environment setup command for prepared task worktrees; require user launch approval, invoke an executable with literal arguments, enforce bounded time/output, and expose success/failure status before task launch; never execute repository setup files implicitly;
- support a separate optional teardown executable/argument vector for a prepared worktree. Run it only from an explicit reviewed action, in that exact task worktree, with the same bounded metadata and no shell. Require its successful version-matched receipt before close, archive or delete; a successful teardown blocks task launch until setup is explicitly rerun. Failure leaves the worktree open and visible for repair/retry. Teardown runs with the user's OS permissions and network access, not in a sandbox;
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
- allow a user to request bounded changes to a review-gated built-in task by
  resuming only its saved session through normal run approval; replace stale
  reviewed output and keep dependents blocked until the replacement is approved.
  External CLI results remain approval-only because they have no saved agent
  session to resume;
- provide a Fleet attention list across open projects with direct workspace
  navigation and clear reporting when project/task scan limits are reached;
- offer a task-level, one-time restart policy for detached CLI processes after
  unexpected host interruption; restart only during trusted VS Code activation,
  after prerequisite and same-branch checks, and only when the prepared worktree
  is clean; consume the attempt on any refusal and disclose that this starts a
  fresh CLI invocation rather than restoring a provider conversation;
- fan out one configured built-in or external CLI prompt into two through eight
  queued task copies, preserving agent/model/skills/tools/policy and giving each
  copy a fresh dedicated Git worktree; confirm the whole
  preparation once, roll back newly created worktrees on failure when clean,
  and never launch a process from the fan-out action;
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

Cross-task messaging implementation slice: built-in agents can select
`send_task_message` when an eligible queued, paused or failed task exists in an
open project. The tool is included in the live catalog and remains subject to
the task's native-tool allowlist. Handoffs are redacted, bounded, persisted as
pending inbox messages and correlated to the sender's native session receipt;
recipients explicitly accept before a later run. Delivery rechecks recipient
status so a task that became active or archived cannot receive a stale handoff.
The extension-host integration covers an allowlisted sender and queued
cross-task recipient; no provider request is made just by discovering tools.

Prepared-worktree setup implementation slice: a task may save an absolute executable, bounded literal arguments and timeout. Setup runs only after a dedicated user confirmation; it executes without a shell in the prepared task worktree with a minimal environment, bounded output and cancellation. It receives the validated `RABBITHOLE_WORKSPACE_ROOT`, `RABBITHOLE_WORKTREE_PATH`, `RABBITHOLE_TASK_ID`, `RABBITHOLE_TASK_BRANCH`, `RABBITHOLE_BASE_BRANCH`, and `RABBITHOLE_BASE_COMMIT` metadata plus `RABBITHOLE_TASK_NAMESPACE` (`rh_` plus 20 hex characters derived from the canonical workspace path and task ID); the approval dialog discloses their values. Projects can use this stable identity hint for resource names, but the host does not reserve ports, provision resources, or isolate shared databases. The task launch path requires a successful receipt matching the saved setup configuration. Changes to setup invalidate that receipt, and imported flow configuration remains inert until separately prepared and explicitly run. This does not sandbox setup, qualify it across operating systems, or establish production readiness.
A shipped `codingagentlib/vscode/examples/worktree-setup-template.cjs` demonstrates consuming the validated namespace: it writes ignored, mode-0600 task-local environment identifiers for an application instance, database name, Compose project, cache namespace, and distinct app/API port choices. A private versioned registry under VS Code profile global storage coordinates setup across repositories open in that profile, serializes concurrent template runs, checks IPv4 and IPv6 loopback availability before first assignment, keeps a task's assigned port stable across reruns, and prunes entries for removed worktrees. This registry is machine-local runtime coordination state and is excluded from portable configuration archives. This is a checked allocation, not an OS socket reservation; an unrelated process may claim the port after setup. The template checks the selected worktree root, requires task-local output to be Git-ignored, refuses symlinks and user-managed output, and atomically replaces its generated files. Successful setup receipts record the setup runtime contract version; legacy receipts require an explicit reviewed setup rerun before task launch. Managed Compose services must be stopped before rerunning setup. The explicitly configured `--compose-up` option can start that worktree's Compose project as part of the reviewed setup command; `--compose-down` stops only its namespaced project without removing volumes. Service startup still occurs only after the user runs the configured setup and approves its exact executable/arguments. The template writes an ignored task-local active-service marker only after a successful start and clears it after a successful stop. The task card provides a confirmed stop action for tasks configured with the shipped template, and setup edits are blocked while the marker exists so the stop route remains available. The task board also blocks worktree close, archive, and deletion while the marker exists. The marker records the template lifecycle and is not a live Docker health check, so external or manual cleanup can leave stale state. The example copies no credentials, creates no databases, and does not manage external shared services. Projects must configure their app/Compose/database to consume the values and handle bind failures; shared external databases still need distinct databases or serialized work.

The built-in Coding Agent and Multiplexer tasks automatically request prompt-relevant shared skills from the loopback codeiX catalog. The bounded lookup completes before run approval so matched codeiX skill names are included in the disclosure; validated skill text is passed as untrusted reference context and never grants tools or permissions. Delegated child agents inherit the selected parent run's skill guidance and skill metadata while receiving their own role persona and no additional permissions. Workspace-local skills remain available independently. When the loopback catalog is unavailable, the extension selects up to four prompt-relevant entries from a reproducible snapshot of all 78 server-seeded codeiX skills, retaining the six core defaults as a fallback when no skill description matches. The snapshot pins MIT source revisions, content hashes and attribution; a check command verifies parity with the server seed. Both paths use the same context budget.

The Kanban board separates result approval, agent-run completion, work awaiting integration, and branches with a recorded successful merge. It must not label a completed agent run as integrated; a closed worktree without a merge receipt has unknown integration state.

The VS Code extension registers a distinct Activity Bar container/view for the
multiplexer. It must remain useful when no provider is configured, make model
and credential choices explicit, and never start an agent merely by opening or
configuring the view. CLI execution uses literal executable/argument vectors,
workspace validation and bounded output; shell interpolation is not used to
construct launches. Worktree cleanup and merge/delete operations require an
explicit user action and preserve uncommitted changes.

Task configuration, queue, schedule, archive and delete mutations are rejected from launch preflight through task completion, so catalog and role validation plus the subsequent permission prompt apply to the same saved task revision. Graph edits use a candidate board and commit only after full dependency validation; rejected queue, schedule or run edits leave both memory and persisted task state unchanged. Canvas position changes use a serialized single/group transaction; storage failure restores in-memory state, a rejected save publishes the authoritative board back to the webview, workspace switching waits for pending saves, and extension shutdown drains the position-save queue. Tasks with dependents cannot be deleted or archived until those dependency edges are removed, so visible workflows cannot silently lose prerequisite nodes.

Guided task configuration implementation slice: the VS Code multiplexer exposes a four-step setup guide for selecting an agent/model, describing the task, choosing access and behavior, and reviewing the result. Provider setup is reachable from the first step and uses the existing Coding Agent settings flow. The guide edits the existing task form and saves only a draft; it does not queue, schedule, or run work. A selected task is updated in place. Opening the guide does not start an agent. This does not imply full multiplexer requirements or production qualification.

Current partial implementation: the extension registers an `Agent Multiplexer`
view with a bounded per-workspace task board, persona/model/skill/permission/
timeout and built-in tool allowlist configuration, topological queue execution that advances independent ready tasks before reporting blocked dependencies,
sequential-by-default built-in runs, an experimental opt-in batch for currently ready built-in tasks in distinct prepared worktrees, and bounded batching for independent CLI tasks with a user-selected concurrency limit from one through eight,
and persisted one-time scheduling through the built-in Coding Agent controller,
run approval, pause/stop,
and interrupted-task review. Schedules are bounded to one minute through one year,
re-arm on extension activation, and still invoke normal run approval when due; after
a failure, simultaneous remaining tasks become queued for explicit review.
Tasks can also select a configured external CLI with an absolute executable and
literal JSON argument vector, require a ready dedicated worktree and per-run
warning/approval, and use bounded runtime/output, cancellation, redaction and a
minimal child environment. CLI paths/arguments are omitted from visual flow interchange.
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
process cannot be resumed: the task is marked interrupted. Queueing a fresh CLI
retry first inspects the existing branch and requires explicit worktree-review
confirmation with its uncommitted path and commit-ahead summary; running it still
requires the separate CLI launch approval. Interrupted built-in tasks without a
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
tasks, with a run-level operator-selected concurrency limit from one through eight, matching wmux's documented fan-out ceiling. A batch may include tasks
whose prerequisites completed in an earlier graph stage; the queue re-evaluates
readiness after each stage. Each batch verifies clean,
distinct prepared Git worktrees and collects every per-task launch approval
before starting; per-task cancellation and failure cancellation of batch
siblings are supported; at this implementation stage built-in tasks were still
sequential. CLI output is
redacted and retained as a bounded 4 KB task result for downstream context. This is Git worktree isolation, not an OS security sandbox.

Built-in task runs now fork the native Controller's mutable run state (session,
pause request, abort handle and running flag) while sharing its worker and host
callbacks. After run approval and Controller startup, the task runner restores
the Chat Controller and Chat-facing panel state immediately while keeping Chat
operations locked until the task finishes. Task session IDs remain on the
task record rather than replacing the workspace's default Chat session. This
prevents one task's session and cancellation state from overwriting Chat state;
it does not isolate worker storage, provider callbacks or extension-global
resources and does not enable concurrent built-in task execution. Multiplexer task completion also does not launch the Chat-only automatic Parallel Reviewer against a task session or worktree, and the Chat reviewer entry point refuses to run while a Multiplexer task is active.

One-prompt fan-out implementation slice: the graph toolbar enables a fan-out
action for one selected, configured, non-archived task with a goal. It asks for
a count that fits the board limit, then presents one modal confirmation. The
action creates two through eight queued copies. Each copy retains the source
goal and runtime-specific configuration, receives a fresh task ID and branch,
and gets a dedicated worktree prepared from the user-selected source: committed local
HEAD by default, or the fetched `origin` default branch after a separate modal
confirmation. The origin choice is applied to every copy and records the same
resolved commit in each task. A dirty base requires another confirmation that
its edits will be excluded. Preparation does
not launch an agent process or model request. CLI copies use the parallel CLI
queue's clean-worktree checks and collect each launch approval before the first
process starts. Built-in copies can use the opt-in parallel built-in queue only
after distinct worktrees are ready; each copy retains its selected agent, model,
skills, tool allowlist and permissions, and receives an independent native
worker/session. Each built-in task still requires its normal run approval. If
preparation fails, already-created clean worktrees are closed before the board is
committed; cleanup failures remain visible as saved drafts with their worktree
metadata for recovery. This supports configured external CLIs and built-in
Coding Agent tasks.
Extension deactivation now stops and awaits active built-in/CLI work, and a pending CLI approval cannot launch after shutdown starts. Concurrent built-in task sandboxes remain open. A
bounded task file browser scans no more than 5,000 Git path candidates or
non-Git directory entries per request, lists at most 1,000 regular files, and
reports when either limit truncates results. Non-Git browsing skips common
vendor/build trees. It opens validated files in the VS Code editor from either
a prepared task worktree or the base workspace when no worktree is prepared.
Literal search reads only regular UTF-8 files, skips binary and oversized
inputs, scans at most 8 MiB across at most 1,000 files, and returns at most 100
bounded line snippets; any skipped file or reached limit is reported as an
incomplete result. Search does not execute task content or follow symlinks.
VS Code's direct provider path rejects truncated responses before parsing or
applying any tool action. On a multiplexer task failure, the task now retains
the native session ID established before the failed request, records a bounded
explanation that no partial action was applied, and offers **Resume saved
session** after the user raises the provider output limit. A failed built-in
task with a saved session resumes that session rather than replaying its goal;
its dependent tasks remain blocked. A focused task-view test verifies session
retention, no partial result summary, the recovery guidance and explicit session
resumption. This is safe recovery, not paging: direct VS Code requests do not
support multi-page response assembly or retained partial-reply takeover.

Paging remains open for end-to-end multiplexer response paging and partial
recovery. The
generic VS Code CLI contract has deterministic process
and host-flow tests, but no named CLI provider, live model run, cross-platform
process validation, packaged VSIX or hostile-process sandbox qualification has
been completed.

Worktree lifecycle implementation slice: task boards can explicitly prepare a
task branch in a sibling `.rabbithole-worktrees` directory, inspect bounded Git
status and diffs, merge only when both worktree and base are clean and the base
HEAD still matches the recorded starting commit, and close only clean worktrees
without force removal. Preparation starts from committed local HEAD by default, or from the exact fetched `origin` default commit after a separate confirmation. Either source excludes uncommitted base changes; a dirty base requires another confirmation and remains untouched. The task records that its base changes were excluded, and merge/hunk adoption remain unavailable until the base workspace is clean. Merge and close are separate confirmed actions. The extension worker can run directly from the derived
worktree path without registering it as an editor workspace folder. Native
sessions are rooted there and the task stores that root for inspection/resume.
Concurrent workers and editor diagnostics scoped to a worktree remain unqualified.

Multiplexer dependency-graph implementation slice: task records now carry up to 32 prerequisite IDs and board validation rejects missing, self-referential and cyclic edges. The VS Code board renders an interactive SVG dependency graph: pointer or keyboard connects output/input ports to edit prerequisite edges, and focused edges can be removed with the keyboard. Nodes open the full task editor for model/provider, persona, skills, runtime, timeout, permissions and typed schemas. Board normalization rejects missing, self-referential and cyclic edges, and rejected updates leave the current board unchanged. Tasks without saved coordinates use automatic DAG layering; dragging a node persists its bounded board-local x/y coordinates. Zoom controls and background panning support larger flows. Shift-click or Shift+Enter selects multiple nodes; dragging moves the selected group. Node and group dragging now updates only incident connectors plus moved minimap markers, not every edge and marker in the graph on each animation frame. Progress-only updates replace the changed task card and its direct dependents' cards, then update the affected graph node in place, preserving unrelated cards, the SVG canvas and dependency edges; structural edits still rebuild the graph. This keeps prerequisite readiness labels current while limiting card updates to affected records. Align-left, align-top, horizontal distribution and automatic DAG layout reset persist batched positions atomically. Duplicating a selection creates fresh drafts, preserves task configuration, rewires internal graph edges and typed input keys, retains external prerequisites, and never copies sessions, results or worktree state. A navigation minimap displays nodes, dependencies and the current viewport; clicks and arrow keys navigate the canvas. Shift-drag creates a selection marquee, Ctrl/Cmd+Shift-drag adds to the selection, and Shift+Enter adds the focused node; selection remains transient canvas state. Explicit queue execution topologically orders ready tasks, refuses individual runs with incomplete prerequisites, stops after a prerequisite failure, and leaves dependent tasks queued. Opt-in parallel CLI batching batches up to the selected one-to-eight independent ready CLI nodes at every graph stage after their prerequisites complete. The Chromium fixture covers rendering, 390 px overflow, proportional drag updates on a 100-node/2,672-edge graph, and graph/card identity preservation during task progress; model/view tests cover graph validation and failure behavior. Each built-in graph task can select Plan or Build mode. Plan mode reuses the native read-only tool policy, forces edit/command permissions off, and cannot be selected for an external CLI whose OS process boundary cannot enforce that policy. The mode survives visual flow interchange.
Completed prerequisite tasks retain a redacted, 4 KB-bounded summary; a dependent run receives these summaries labeled as untrusted context with task/session provenance. The summary cannot change permissions, and CLI tasks receive only the bounded receipt-derived fallback when no model summary exists.
Canvas configuration slice: task nodes and Kanban cards show the configured provider and optional model ID; nodes also show skill count and native tool policy in the graph. Nodes also show built-in/CLI runtime, edit and command permission state, multi-agent setting and verification-check count. Their accessible description carries the full model, persona, skills, tool selection and permission configuration. The Flow panel edits task title/goal, agent, provider and optional model ID (provider changes clear stale model IDs), build/plan mode, permissions, timeout, verification definitions, typed input/output schemas, review gate, workspace skill pins and native tool policy. Applying to one or multiple selected nodes sends only changed values; clearing an existing JSON field explicitly clears its configuration. Plan mode clears write permissions. Native skill, tool, verification and typed-port fields remain built-in only. The host accepts only supported configuration fields, including modelId, rejects missing/duplicate IDs, archived/running nodes and mixed CLI selections for built-in-only fields, validates the candidate board before persisting, and restores the previous in-memory board if persistence fails. The graph tool policy remains a subset of the live host catalog; this UI cannot grant permissions. Deterministic host tests cover full normalized configuration, Plan-mode permissions, invalid-schema rollback, persistence rollback and CLI incompatibility; Chromium verifies direct edits and a focused patch that leaves unchanged fields alone.

Tool-policy enforcement slice: the multiplexer passes its selected native tool names into the host controller, which filters the already permission- and mode-filtered tool set before each model request. The extension model adapter applies the same allowlist again after live resource overrides, so the task selection remains a removal-only constraint at the final model boundary. The controller test verifies the exact tool set exposed to the model. This does not grant tools, alter native permissions, or qualify external CLI tools.

Persisted tool configuration must remain visible and unchanged when a reopened editor has not rediscovered its live tool catalog. Editing or running that task must preserve its saved allowlist; an empty catalog cannot be interpreted as a user clearing the selection. The editor keeps saved-but-not-currently-discovered names visible as selected entries and locks changes until discovery refreshes the catalog.

Per-task verification configuration slice: built-in tasks can define up to 20 literal executable/argument checks in the visual task editor. Definitions use the Coding Agent verification contract (unique names, bounded argument vectors, workspace-relative cwd and bounded timeout), persist with the task, survive duplication, and replace workspace-default checks for that task. The existing native permission, command allowlist, receipt and source-freshness gates still decide whether checks can run and count as passed. External CLI tasks must clear this built-in-only configuration; Visual flow interchange does not transfer executable commands. Model and browser tests cover normalization, bounds, clone behavior and editor save payloads. This does not prove that configured commands are adequate tests or qualify a packaged VSIX.
Visual flow interchange preserves prerequisite edges and typed JSON input/output schemas, validates missing/cyclic references, and keeps imports as drafts. The task editor exposes prerequisite selection and bounded typed ports; the queue orders prerequisite tasks first and passes validated outputs as untrusted data. The VS Code board validates typed dataflow on task edits, queueing, scheduling and launch: input properties must name selected prerequisite IDs, required values need a producer output schema, and producer types/required fields must satisfy consumer contracts. Legacy boards still load for review; a new run is blocked until incompatible contracts are corrected. Interactive terminal and detached-supervisor modes cover local task-pane and process-lifecycle slices, but do not establish full wmux pane orchestration, reboot/cross-machine recovery or service-grade durability. The board remains a task DAG editor rather than full automatextiX workflow-node parity.

Agent handoff implementation slice: built-in Controller tasks can send a bounded, redacted message to another queued, paused or failed task in an open project. The message is persisted in that task inbox, and only explicit recipient acceptance makes it context for a later explicit run/resume. The recipient may accept for a later run or use **Accept and run task**; the latter starts the task only after the recipient's click and still uses the normal built-in run approval or CLI worktree/launch confirmations. Handoff context is labeled untrusted and cannot grant permissions. Delivery receipts are recorded in the sender session; accepted messages become uncertain after host interruption and require explicit retry confirmation. This does not provide live shared state for muxiX, closed projects or CLI-to-CLI messaging.

Telegram VS Code phone bridge implementation slice: RabbitHole can connect an opt-in Telegram bot using a one-time, ten-minute pairing code sent from one private chat. The bot token uses VS Code SecretStorage; phone commands can inspect agent sessions and loaded multiplexer tasks, start/resume a Coding Agent run under the current workspace/model/permission configuration, and pause/stop active work. Main-agent and built-in multiplexer completion/progress summaries are sent as bounded notices. Phone control does not grant permissions or satisfy VS Code host action-review prompts; it cannot start or approve multiplexer queue tasks or operate external CLI terminals. Group chats are ignored. Telegram Bot API long polling requires that no webhook be configured for the bot. Bot tokens are included in private ConfigManager archives as plaintext credentials; transient pairing codes and polling offsets are excluded. Source implementation is present; live Telegram pairing, delivery, interruption behavior and installed-editor qualification remain unverified.

Fleet implementation slice: the VS Code view scans all saved tasks (at most
100 per board) from the first 50 open projects, globally ranks candidates, and
then applies a 500-task display cap so early projects cannot crowd later
attention work out of the inbox. It ranks unanswered questions, handoffs,
result reviews, failures, interruptions, cancelled work and overdue tasks before
ordinary activity, then uses priority, due date and recency. Initial state and
live progress use the same Fleet ordering. Filters
expose All, Needs you, Ready to review, Running, Ready, Drafts and Queued.
Ready includes draft, queued and scheduled tasks; Drafts isolates drafts and
Queued groups queued and scheduled tasks. Needs you includes pending
questions, pending or uncertain agent handoffs, failures, interruptions, cancelled tasks, overdue unfinished work and result approvals; handoffs are counted without exposing their message text in Fleet. Review includes only
tasks gated for result approval. Rows open a task only after validating that its
workspace remains open. The Agent filter scopes by both project root and agent/runtime identity, and its counts describe the displayed Fleet candidates only. Counts of missing/corrupt project boards and scan-limit
omissions are surfaced. A paused built-in task's bounded, redacted pending
question appears in its Fleet row; **Answer question** opens the task and requests a follow-up before the
saved session can resume through the normal VS Code approval flow. A newly
paused question also raises one VS Code information notification per task and
question; its Answer action opens the follow-up prompt, while Open Agent
Multiplexer leaves resumption to the user. During an active queue the toast
offers navigation only. The Fleet itself does not scan closed projects or provide
phone approvals; RabbitHole's separate Telegram bridge provides bounded notices
and pause/stop/status commands for tasks in the loaded project.

Live progress slice: built-in step, plan, action-result, verification, review and
question events update the selected task row in Fleet as well as the board card.
Progress and question text are redacted and bounded, and board writes are
debounced to 500 ms per active task; shutdown flushes pending progress after
active work is drained. CLI output retains its separate byte-bounded output-tail
path. Fleet question answering is desktop-only and retains the task's existing
run approval and session permission boundaries.

Fleet publish performance follow-up: workspace agent and skill catalogs are
cached per root for at most 15 seconds, with concurrent discovery coalesced and
the cache bounded to 20 workspaces. Explicit **Refresh** and workspace
selection force discovery; task launch still resolves the current agent and
skill definitions for execution. This avoids repeating filesystem catalog
scans for every debounced progress update without turning cached UI choices
into launch authority.

Hunk review implementation slice: the VS Code view can collect bounded text
diffs from ready task worktrees, display individual hunks, and apply a selected
set together to a clean base workspace index and working tree after explicit
confirmation. The operation re-reads current task diffs, rejects stale or
unsupported file-operation selections and oversized patches, checks the entire
patch before application, and creates no commit. Rename/mode/new/deleted-file
partial operations and binary diffs are unsupported. This is not a full diff
review UI with inline comments, line-level staging, or a merge-conflict editor.

The VS Code extension stores each project's bounded task board and results in
`.codingagentlib/multiplexer/board-v1.json`. Optional visual flow JSON import and
export creates fresh draft IDs and never runs tasks. No separate browser board
or live cross-surface synchronization is maintained. Versioned muxiX board
import/export is a distinct, explicit draft exchange described below.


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

trackiX's explicit **Send to tracker** action is a separate, user-directed
integration boundary. Create/update sends the selected issue's title and
description; import reads bounded issue fields from the chosen destination.
Provider credentials
are request-scoped, must not enter board persistence, exports, logs, or trail
evidence, and are cleared from the UI after the request. Store the returned
remote issue reference on the local issue. Remote creation can have external
side effects and is not undoable. Connector failures and uncertain timeouts
must be reported; do not retry an uncertain create automatically. The current
connector contract covers explicit issue creation, local-to-remote
title/description updates for a linked issue, and additive remote issue import
that skips provider/key references already present locally. Import maps basic
issue fields and leaves existing local records untouched. It does not claim
continuous synchronization of status/comments, deletes, OAuth connection
management, or bidirectional synchronization.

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
reported and omitted. The same export includes a read-only Git snapshot per
linked task, reading that task's prepared worktree only after verifying its
registered Git worktree and deriving its canonical path; otherwise it uses the
selected workspace root. An unverified or missing worktree omits that task's
Git snapshot. The root snapshot is reused for tasks without worktrees, and
worktree inspection is limited to four concurrent tasks. Each snapshot contains commit, branch, bounded
relative paths and aggregate line counts; it contains no source text and does
not infer dirty-file ownership beyond the task's worktree. Local issue
search includes evidence text, including goals, sessions, commits, paths and
trace tool/status names. The default is explicit export-time capture. An opt-in per-workspace watch
atomically refreshes a user-selected JSON file after debounced task-board saves;
trackiX import stays explicit, and no remote merge/review discovery or automatic
issue linking is provided. Acceptance requirements can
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
Actionable trackiX findings are structured review evidence with a safe
repository-relative path, optional line, severity, and an open/resolved/dismissed
lifecycle. Open findings sort ahead of other trail entries, remain searchable,
and cannot be deleted as ordinary evidence; they must first be resolved or
dismissed. Both dispositions can be reopened. Issue edits may make the evidence
stale, but they do not silently close its finding state. Deterministic model and
browser checks cover location validation, persistence, search, stale evidence,
and lifecycle transitions. This remains a user-maintained issue trail, not
automatic source discovery or a claim that a finding was independently fixed.

## Acceptance and release evidence

For each surface, tests must exercise the actual registered entry point, model
validation, persistence/recovery, permission-denied and cancellation paths,
keyboard-only operation, narrow layout, and export/import round trips. The
multiplexer additionally needs real editor-host lifecycle checks and isolated
temporary Git repositories for branch/worktree/merge cases. Parallel CLI queue
acceptance must prove clean distinct worktree preflight and batch approval before
any process starts, the eight-task bound, per-task cancellation, sibling
cancellation on failure, receipt persistence, and no automatic merge. One-prompt
fan-out acceptance must prove the two-to-eight bound, fresh task IDs and branches,
one worktree per queued built-in or CLI copy, source configuration preservation,
a single preparation confirmation plus a separate dirty-base disclosure when
needed, rollback of cleanly prepared trees on failure, preservation of cleanup
failures as visible drafts, and zero process starts or model requests until the
user separately runs the queue and approves each task. Interactive
CLI terminal acceptance must also verify literal argv launch, minimal environment,
explicit approval, timeout/Stop behavior, exit reconciliation after extension
reload, focus of a matching terminal by durable per-attempt run identity, and
interrupted recovery when no terminal remains. A recovered running terminal
must be stoppable and record cancellation when its original extension host is
gone. Terminal output must remain visibly distinct from detached captured and
redacted output; persistence across VS Code restart or machine reboot is not
promised without host-specific qualification. `trackiX` trace
acceptance must verify native event reduction, redaction/content omission,
event and file bounds, unavailable-session reporting, duplicate import,
searchability, stale inputs, and explicit removal/retention. `trackiX` needs native trace validation,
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
shutdown; the pane restores the tail after reload. The project-local task board includes this receipt.
Output is a bounded diagnostic tail, not a durable full transcript. It cannot
keep a CLI process alive after extension shutdown, and restart recovery marks
uncertain CLI work interrupted instead of replaying it. Stream bursts update
each affected pane at most once per animation frame.

Native visual flow bundle slice: the VS Code multiplexer can export/import a version-1 `rabbithole-multiplexer-flow` JSON bundle. It preserves task goals, agent/provider IDs, skill and native-tool selections, permission/mode settings, verification definitions, bounded typed schemas, prerequisites and canvas coordinates. Imports allocate fresh task IDs, remap internal dependency and schema keys, and always create drafts; opening a view or importing a bundle does not queue or execute work. Runtime/session state, worktrees, receipts, output, usage and results are excluded. External CLI tasks are represented as built-in drafts with a note because executable paths and argument vectors are host-specific. This native format is for visual-flow round trips and remains separate from muxiX board interchange. The model and VS Code host tests exercise state stripping, ID/schema remapping, CLI omission and no-launch import. This slice does not establish full wmux durable process/pane behavior or production release qualification.

Separate muxiX board interchange uses versioned `muxix-task-board` JSON.
Export includes bounded task design, selected agent/provider identifiers,
skills, native tool IDs, permissions, typed schemas, prerequisites and layout;
it excludes session IDs, worktrees, CLI paths, execution receipts and results.
Import validates and remaps task references, maps available agent/skill/provider
choices, creates fresh task IDs as drafts, and never starts work. This format is
distinct from visual-flow JSON and the automatextiX workflow bridge. The merged
JitApps implementation retains this existing target feature; qualification was
not rerun for the combined code in this integration.


Detached CLI continuity implementation slice: after explicit user approval, the extension starts a detached per-task Node worker that owns the external CLI process independently of VS Code. A private local control socket provides status and Stop after host reload. A bounded journal stores process IDs and available OS process-start identities, a redacted output tail and result/receipt; it does not retain the task prompt or CLI arguments. Reopened boards reconnect to live tasks and reconcile completed workers; lost workers are marked interrupted for worktree review and explicit retry. Recovery compares process-start identity where supported so PID reuse cannot impersonate the prior worker or CLI; missing or unreadable identity fails closed. The journal lives in VS Code global extension storage and is omitted from configuration archives because process identities cannot be restored on another host. Terminal entries are bounded by 30-day retention and a 500-record cap when terminal entries are available. This is same-machine process continuity, not reboot recovery, provider-session resume, or an OS sandbox. Linux host fixtures exercise launcher exit, PID reuse, identity uncertainty and reattachment; cross-platform and packaged VSIX qualification remains open.

Detached CLI MCP bridge: a CLI argument containing `{{mcp-config}}` opts into a private, per-task MCP JSON config for providers whose CLI accepts an MCP config path. The stdio server offers only `task_status` and `terminal_read`, scoped to that task's control socket; returned output is already bounded and secret-redacted by the supervisor. The config has owner-only POSIX permissions and is removed when the CLI exits. Interactive VS Code terminal mode does not provide this bridge. Provider-specific configuration is explicit and global provider files are never mutated. Deterministic host tests cover stdio initialize/list/call, config permissions and cleanup; live CLI provider interoperability remains unverified.

Recovery performance slice: detached CLI status reconciliation runs at most eight
independent local status checks at once, then applies all observed task updates
with one board persistence operation. The bound avoids serial socket latency on
larger boards without creating additional agent processes. A 25-task fixture

Persistence integrity slice: each workspace-board save now captures an immutable
normalized task-array snapshot before it enters the serialized storage queue. A
concurrent CLI completion or progress update cannot mutate a value already
queued for persistence, and switching the in-memory board afterward cannot
change the saved payload. A delayed-storage test verifies the exact state of
successive writes and the final durable board. This protects the existing
bounded parallel CLI mode; at this stage built-in workers remain sequential because the
extension host still shares one native Controller and callback state.
checks the concurrency ceiling and single final board state. This does not
qualify very large boards beyond the 100-task model limit or remote runtimes.

Built-in task cancellation slice — 2026-12-03: each serial built-in task now owns
an AbortController in the multiplexer run registry. Its task ID and signal are
passed to the runner, and Pause/Stop callbacks receive the active task ID. Stop
aborts that task signal and invokes a task-ID-checked controller stop callback. The extension checks cancellation before entering the
workspace runner and after the normal run-approval dialog, so a stopped task
cannot proceed to model inference after approval resolves. Explicit cancellation
is persisted as `cancelled` even when the native controller reports `paused` or
throws during interruption, and the task controller is removed at run cleanup.
Unit and extension-host fixtures exercise signal propagation, active provider
request interruption, cancelled status and cleanup. This gives built-in runs
task-scoped cancellation, but does not isolate their shared Controller, worker,
model route or other extension callback state; at this implementation stage
built-in runs remain sequential.

One-time detached CLI restart slice — 2026-12-03: task configuration can opt
into one fresh CLI invocation after a detached supervisor is lost and the journal
proves that both the supervisor and CLI child process have exited. The worker
records the child PID before continuing, and an orphaned live CLI child blocks
automatic and manual duplicate launches. Extension
activation reconciles boards and continues bounded status polling so a recently
updated journal is not mistaken for a live process indefinitely. Recovery checks
workspace trust, prerequisite completion, the same prepared branch and a clean
worktree, then repeats the saved task goal at most once. Refusal consumes the
attempt and leaves the task interrupted with a reason for manual review. This
does not resume a provider-owned CLI conversation; terminal-mode and portable
flow imports do not retain the policy. Focused model/view coverage exercises a
clean restart, dirty and untrusted refusals, delayed interruption detection,
missing child identity, a surviving orphan process, and the flow-import
disclosure. Windows/macOS and actual reboot/host crash qualification remain open.

Recovery integration follow-up — 2026-12-03: a host-view test now composes the
real detached supervisor journal, actual worker and CLI process termination,
workspace-board reload, safe-restart decision, and a fresh supervised CLI run
that writes a completion marker in its worktree. This verifies the opt-in path
across the real local process boundary on POSIX. The test simulates process loss;
it is not a physical reboot test and is skipped on Windows pending that host's
process-tree qualification.


Interactive terminal implementation slice: CLI tasks persist a `cliMode` with `detached` as the backward-compatible default or `terminal`. Terminal mode uses VS Code integrated terminal options to launch the validated executable directly with literal expanded arguments, the prepared worktree cwd, and a strict minimal environment. It remains behind the existing ready-worktree and per-run approval checks, supports timeout and Stop by disposing the PTY, and provides a Show terminal action for a matching running task. A monotonic task update timestamp forms a per-run terminal identity so retries cannot attach to a prior attempt. The terminal stream is not captured, redacted, or written to task history. A matching terminal can reconcile state after extension reload; a missing terminal becomes interrupted and needs an explicit fresh retry. Deterministic API-fake tests cover argv, environment, completion and cancellation. An installed VSIX on Linux x64 / VS Code 1.147.0 now launches a harmless Node CLI through the actual integrated terminal, confirms the explicit worktree and launch dialogs, verifies a marker inside the prepared worktree, and observes completion plus the displayed exit receipt. This does not qualify terminal timeout/Stop in a real desktop, other OS/editor targets, named provider CLIs, or terminal persistence across editor or machine restart.

Host-mediated task browser tools now expose bounded navigation, page text, selector click/fill and screenshot capture as explicitly selected multiplexer tools. Each action requires a modal approval. Browser actions are committed through a native-session begin/result receipt; interrupted actions become uncertain on resume and are never replayed. Browser output is treated as untrusted data and text is secret-redacted. Screenshot artifacts are stored under private extension storage with integrity hashes and passed as image attachments only to image-capable providers. Contexts are isolated by workspace/task and close on task stop/completion/archive/delete, workspace switch and extension shutdown. The provider-chat Playwright bridge remains separate because it owns provider login state, selectors and response extraction. Deterministic fixtures cover schemas, task isolation, bounds, cancellation, artifact integrity/cleanup, host approval order, native receipt correlation and restart uncertainty. Local system Chrome and an installed Linux VS Code package have now been exercised. An exact-package Linux VS Code run passed 22/22 checks for deterministic screenshot/image routing and Git workspace browsing from a task without a prepared worktree. A later exact artifact, including non-Git workspace support, passed 23/23 installed checks on Linux x64 / VS Code 1.147.0. Its installed scenarios exercise Git worktree and workspace browsing plus task browsing/search in a non-Git workspace after moving the disposable fixture's Git metadata outside its root; the non-Git scenario also verifies `node_modules` exclusion. Live-provider image interpretation, Windows/macOS, full wmux parity and production readiness remain unqualified.

Human result review gate implementation slice: a task may set `reviewRequired` in its editor or portable flow design. Successful built-in, sequential CLI, parallel CLI, and recovered detached-CLI outcomes persist their bounded result into a durable `review` status. Dependents continue to require `completed`, so queue execution pauses and downstream prompts receive no gated result until the user activates **Approve result**. Approval only marks the result accepted; the user starts or resumes the queue separately. The Fleet review filter includes awaiting-review work, graph nodes disclose the gate, and native flow export/import preserves the configuration. visual flow export carries the host approval behavior. This is a task-level acceptance gate, not a proof of code correctness or a substitute for configured verification commands.


Task file browsing now works with or without a prepared worktree, including non-Git workspace folders. Git workspaces enumerate tracked or non-ignored files; non-Git workspaces use a deterministic bounded directory walk that skips common generated/vendor trees (`.git`, `node_modules`, `vendor`, build outputs and virtual environments). Both paths scan at most 5,000 entries and list at most 1,000 regular files. Both scopes reject traversal and symlinks, open only bounded regular files, and use literal case-insensitive search capped at 256 KiB per file, 8 MiB total and 1,000 matches. Search output contains relative path, line number and a 360-character snippet; UI rendering uses text nodes and names the active scope. File lists and search matches are displayed in client-side pages of 100, with controls omitted for a single page and cleared when the browser closes. The host distinguishes the 1,000-match result cap from other scan truncation so the UI can prompt users to narrow a capped query. Results are marked incomplete when listing, file, byte or result limits exclude content. Deterministic worktree, host and Chromium fixtures cover Git and non-Git workspace/worktree search, leading-space names, symlink rejection, generated-tree exclusion, binary/oversized files, markup safety, pagination and result-cap disclosure. Windows/macOS filesystem behavior and performance under maximum-size listings/searches remain open.


Agent Multiplexer bounded built-in queue overlap slice — 2026-12-03: added an opt-in parallel built-in queue control sharing the one-to-eight concurrency limit with CLI batches. The scheduler batches only independent ready built-in tasks with distinct prepared worktrees; default queue behavior stays sequential. Setup uses a serialized mutex, prevents two tasks from owning one workspace root, and restores Chat state once a task Controller starts. Active task IDs are published together, queue Stop cancels all active tasks, and task cards expose task-scoped Pause/Stop controls. An incomplete built-in outcome or launch preflight exception immediately aborts active siblings and invokes their Controller Stop callbacks. Extension-host integration now drives two real task Controllers and workers in distinct prepared worktrees to overlapping model requests through deterministic injected provider transports, checks route separation, and verifies that serialized workspace route persistence retains both session mappings. The exact packaged VSIX passed 20 installed-editor checks on Linux x64 / VS Code 1.147.0; its added editor scenario holds both model requests together and verifies each task's `read_file` result contains only that task's unique worktree marker. This qualifies the tested overlap and read-file path on Linux with deterministic providers. Windows/macOS, live-provider quality, other concurrent host actions and broader wmux parity remain unqualified; the feature remains opt-in and should not be described as fully production-ready across those boundaries.

Agent Multiplexer concurrent browser action qualification follow-up — 2026-12-03: extended the installed Linux VS Code scenario so two concurrent built-in task workers each request an explicitly selected `browser_navigate` action after reading a unique file from its own prepared worktree. The real editor presents and receives approval for both browser actions. Distinct local fixture pages return task-specific titles, and each native session must receive its own matching browser receipt. Later installed-artifact checks also exercise concurrent task-scoped writes, approved commands and integrity-checked screenshot/image routing. One task enters the result-review gate while the other remains active and completes after release. This qualifies only the deterministic Linux fixture paths; delegation, Windows/macOS, live-provider interpretation and broader wmux parity remain open.

Built-in batch launch preflight failure recovery: a task that throws during
preflight before entering `running` now fails the batch immediately, cancels
still-running sibling task signals, invokes each sibling Controller Stop
callback, and leaves the rejected task queued for correction. The focused test
covers missing native-tool discovery while another task is blocked in its
runner. The extension-host and installed VSIX evidence for simultaneous built-in
requests and worktree-specific `read_file` results is recorded above. The
three-platform GitHub Actions lifecycle matrix now builds the native worker and
includes the extension-host overlap and worker-lifecycle suites. Local Linux
execution passed 134 tests; Windows/macOS CI results and installed-editor
qualification on those platforms remain pending. Live-provider quality, other
concurrent host actions and broader wmux parity remain unqualified.

Task-scoped next-prompt slice: built-in Multiplexer cards with a saved session can request up to three self-contained, actionable next-step prompts of up to 600 characters each. The host reads the session from its recorded workspace, reusing the healthy native worker when that workspace is already open and creating a separate worker only for a distinct task worktree. It gathers repository facts from that same workspace and asks the task's selected non-web provider without tools, resolving the saved task mode and any recorded model handoff to the matching purpose model. Repository facts include bounded local Git state and an optional five-second, noninteractive `gh pr view` summary; absent PR data stays unchecked. Multiplexer task suggestions remain ephemeral and are discarded when the task runs again or the board changes workspace; stale concurrent results are ignored. Chat suggestions are instead persisted in VS Code workspace state by workspace and session, restored only when that same saved session is complete and idle, and invalidated when another turn starts. Reopened completed sessions without a cache expose an explicit Suggest next steps action; loading a session does not itself issue a provider request. Choosing one creates an editable draft dependent on the source task and carries forward its agent, model, mode, skills, tools, permissions and verification settings; it never queues or starts the draft. The Chat composer shows up to three compact prompt tiles with Tab keycaps, accessible full prompt text and direct click-to-preview; suggestions remain available beside an existing draft, Tab cycles previews, Ctrl/Cmd+Z restores the replaced draft, Return accepts the preview, and a second Return submits after optional edits. The task prompt field uses the same Tab/Return sequence and creates an editable dependent draft after optional edits. Browser and host tests cover this keyboard and draft path. The model is instructed to ground file, command and test references in supplied transcript/repository evidence, include useful verification, and stay silent when no useful action remains. Prompt normalization preserves details through 600 characters and rejects longer content. Model-backed suggestion quality, the positive GitHub CLI PR/check path, cross-platform packaged VSIX behavior and live-provider quality remain unqualified.


### Local VS Code-to-trackiX inbox

The Multiplexer may send a bounded evidence bundle to `/api/trackix-trails` only after a modal confirmation that states the local origin, issue keys, record count, and included/omitted content classes. The suite server accepts same-origin loopback requests only and stores at most 20 pending bundles / 5 MiB total in a mode-0600 file, expiring items after 30 days. trackiX polls only when served from a loopback HTTP(S) origin. It presents pending records as text and requires an explicit matching-board import confirmation or dismissal; successful import is acknowledged only after the board commit. Static file access to the inbox is blocked. File export/import remains the portable fallback.

Installed worktree-card lifecycle follow-up — 2026-12-04: exact Linux x64 VSIX
coverage now exercises task-card preparation, saved-configuration setup and
teardown approvals, receipt-gated clean close, and graph inertness in VS Code
1.147.0. Host task-card actions now use the saved task configuration when no
editor draft is supplied, and closed worktree records preserve their prepared
base metadata for model normalization. The installed fixture selects custom
VS Code dialogs and ignores runtime board state. Focused host/worktree tests
passed 146/146; the exact installed flow passed 15 checks. This closes only the
previously observed Linux fixture gap; Windows/macOS, live-provider quality,
positive GitHub PR/check behavior, external project diversity, and release
qualification remain open.

Kanban usability and party identity slice — 2026-12-05: the local VS Code Kanban
uses six concise lifecycle lanes (Backlog, Ready, In progress, Review, Done,
Needs attention), board-level search across task title, goal, last message and
agent, and quick filters for attention, active, review, ready and completed
work. Search and filter selection persist across webview reloads. Fleet separates
attention, review, running and ready work; Ready contains drafts, queued tasks and scheduled tasks, while completed and cancelled tasks remain under All. The summary gives task/action/review/running
counts, unanswered questions sort first, and cards provide answer, review-result
and inspect-failure actions. Per-task Fleet usage
shows only persisted reported model-call, token and elapsed-time fields, labeling
unreported token counts as unavailable. Task, fleet and handoff cards show
stable colored agent initials and identity. Kanban distinguishes workspace-default, named built-in and external CLI agents; handoff rows show named sender and recipient identities beside their avatars. Review-gated tasks also identify the human reviewer. Completed cards retain the
worktree integration note, so the shorter Done lane does not imply that code has
been merged. Search/filter and avatar rendering are implemented in the webview;
Cards also expose the safe next action for their current state: queue a draft, run queued work through the normal approval, answer a pending question, resume a saved built-in session, retry failed or interrupted work through queue validation, and approve a saved result. Each action uses the existing host command and its state/dependency checks; no action bypasses run approval. This integrated JitApps checkout has not yet received browser or installed-editor
qualification for this slice.

Team planning slice — 2026-12-05: the top-bar **[d] Design a team** button opens
a planning wizard. It resolves the currently selected Coding Agent provider
configuration, including the Plan-mode model override when configured, before
completing three sequential
rounds using the objective, bounded repository facts and available agent
metadata: initial task decomposition; a structured completeness, risk, ownership,
acceptance and dependency audit; and a final plan revision informed by that audit.
The host validates the bounded schemas between rounds and shows the audit with
editable task title, instruction, agent assignment and acyclic prerequisites.
The host validates agent IDs, dependencies and board capacity before persisting
local drafts. Planning never starts agents, prepares worktrees, grants tools or
permissions, or bypasses normal queue/run approval. Plans are ephemeral until
saved; provider output is untrusted. Source-file contents are not included in
the planning request. Round progress is shown in the wizard. A deterministic
extension-host test verifies that all three rounds use a session-pinned Coding
Agent web-provider route. Live provider and installed-editor behavior remain
unqualified.


Quick task composer slice — 2026-12-05: the primary task-creation entry point is a
single-screen compact composer for agent assignment, task title and outcome. Both
Quick task entry points create a fresh draft even when another task is selected;
existing tasks open through their own Edit action. The host creates a new task only after save, validates board capacity and the selected workspace agent, and persists the result as a draft; closing the composer leaves no empty task behind. It never queues or launches work. Running tasks keep the composer fields and save action disabled.
Model, tools, skills, permissions, CLI/worktree setup and dependencies remain in
the full editor; this slice has source checks only and has not been browser or
installed-editor qualified.


Task priority slice — 2026-12-05: each task has a bounded priority enum
(Urgent, High, Normal, Low), defaulting to Normal for legacy boards and imports.
The full task editor and multi-selection Flow configuration can change it; Kanban
cards show the priority and sort by it within each lifecycle lane. Flow nodes and
versioned task templates retain it. Flow and muxiX interchange carry the field;
imports without it use Normal, while unsupported muxiX values fall back to Normal.
Priority never changes task lifecycle or execution permissions. This integrated
checkout has source checks only for the slice; browser and installed-editor
qualification remain open.

Kanban priority filter slice — 2026-12-05: the Kanban toolbar can filter by
Urgent, High, Normal or Low independently of lifecycle, label filter and text search.
Legacy tasks without a priority are treated as Normal. Both priority and
lifecycle filter and search survive webview reloads. Source syntax and diff
checks only; browser and installed-editor qualification remain open.

Kanban filter reset slice — 2026-12-05: a contextual Clear filters button appears
when text search or any Kanban filter is active. It restores all tasks, clears
search and every filter, and returns focus to search. Escape clears a non-empty
search field. View state remains persisted; source syntax and diff checks only.

Kanban question and review slice — 2026-12-05: paused tasks with a pending
question display the question inline and expose Answer on the card. Review tasks
show the saved result summary when available and expose Review, Approve result,
and Request changes for built-in sessions. These actions use the existing host
commands and approval gates. Source syntax and diff checks only; webview behavior
has not been qualified.

Kanban empty-state slice — 2026-12-05: an empty active board offers a Quick task
entry with a brief explanation that saving creates an inert draft. A search or
filter combination with no matches explains that the view is narrowed and offers
a one-click reset. Source syntax and diff checks only; webview behavior remains
unqualified.

Task labels slice — 2026-12-05: each task accepts up to 8 case-insensitively
unique labels of at most 32 UTF-8 bytes each. Labels are editable as a
comma-separated list, displayed as Kanban chips, searchable with task text, and
retained by task templates, subgraph duplication, Flow JSON and muxiX board
interchange. Legacy records without labels default to an empty list. Labels are
classification metadata and do not change lifecycle, execution or permissions.
Source syntax and diff checks only; webview and interchange runtime qualification
remain open.

Kanban label filter slice — 2026-12-05: the label selector lists distinct labels
from active tasks and filters independently of lifecycle, priority and text
search. Its selection persists across webview reloads and Clear filters resets
it together with the other view controls. Source syntax and diff checks only;
webview behavior remains unqualified.

Kanban saved views slice — 2026-12-05: save up to 12 named views per webview.
Each stores bounded search text, lifecycle/priority/due-date/label/agent filters, and status-or-agent lane grouping; the
user can apply, overwrite by name or delete a view. Saved views use VS Code's
persisted webview UI state and never modify task records. Source syntax and diff
checks only; persistence and browser behavior remain unqualified.

Kanban view interchange slice — 2026-12-05: named saved views can be imported
and exported as a versioned JSON bundle containing only view names, search text, status-or-agent lane grouping,
and lifecycle/priority/due-date/label/agent filters. Imports are bounded to 32 KB and 12 views,
validate unique names and field limits, merge by case-insensitive name, and reject
an import that would exceed the 12-view local limit. Task records, prompts,
results, workspace paths and runtime settings are never included. Source syntax
and diff checks only; picker and cross-workspace behavior remain unqualified.

Kanban handoff visibility slice — 2026-12-05: recipient cards surface pending
and uncertain task-to-task handoffs with sender agent identity, sender task title and
message excerpt. The Needs you filter includes these recipients, and the card's
Review handoff action opens the existing inbox. Acceptance and execution still
require the existing explicit recipient actions and run approvals. Source syntax
and diff checks only; webview interaction remains unqualified.

Fleet handoff slice — 2026-12-05: each open-project Fleet row includes a count of
pending or uncertain handoffs. Those recipients enter Needs you, sort after
pending questions and alongside result review, and open directly in the task
inbox. Fleet transfers no handoff body text. Live task progress refreshes the
count. Source syntax and diff checks only; cross-project live refresh remains
unqualified.

Handoff party identity slice — 2026-12-05: newly sent messages retain the
sender's agent ID separately from sender task ID/title. Inbox and Kanban avatars
identify the agent when available, while task titles continue to show which work
is being routed. Older messages without an agent ID fall back to source task
lookup or task title. Source syntax and diff checks only; cross-project identity
rendering remains unqualified.

Task due-date slice — 2026-12-05: tasks accept a validated date-only delivery
field (`YYYY-MM-DD`), separate from `scheduledAt`, which remains an automatic
run time. Kanban and Fleet display due dates and flag dates before the local
calendar day as overdue for incomplete tasks. Within each lifecycle/Fleet status,
priority sorts first and earlier due dates break ties before recency. Due dates
survive templates, subgraph duplication, Flow JSON and muxiX interchange. Legacy
tasks without dates default to none. Source syntax and diff checks only; timezone,
webview and installed-editor behavior remain unqualified.

Kanban due-date filter slice — 2026-12-05: the board filters by overdue, due
today, due within 7 days, no due date or any date, independently of lifecycle,
priority, label and text search. The selection persists with Kanban UI state and
in named saved views/interchange; older views without a due-date filter default
to Any due date. Overdue incomplete tasks also enter Needs you in Kanban and
Fleet. Source syntax and diff checks only; timezone and live view behavior remain
unqualified.


Fleet due-date filter slice — 2026-12-05: Fleet adds Overdue and Due soon filters across open projects. Both exclude completed tasks; Due soon spans the local calendar day through the next seven days, inclusive. Existing Needs you still includes overdue tasks. Source syntax and diff checks only; timezone and live view behavior remain unqualified.


Kanban workload clarity slice — 2026-12-05: active search and filters identify the narrowed board in the toolbar and show matched versus total counts for each lane; the result summary also distinguishes shown tasks from total tasks. With no filters, lane counts remain full totals. Source syntax and diff checks only; visual VS Code verification remains unqualified.


Quick task simplification slice — 2026-12-05: quick task creation presents the outcome, title and optional agent assignment in one guided screen, with a direct save action and a live draft summary that updates as fields change. Advanced runtime and permission choices remain available in task configuration after creation. Responsive layout places the default agent choice beside the outcome fields on wider panels and stacks them on narrow views. Source syntax and diff checks only; webview layout remains unverified.


Kanban lane focus slice — 2026-12-05: each lifecycle lane can be collapsed to a narrow title/count rail or expanded independently. Accessible expand/collapse labels and `aria-expanded` expose the state; collapsed lanes retain task counts and the state persists with webview view preferences, without changing task records. Source syntax and diff checks only; visual interaction remains unqualified.


Kanban status clarity slice — 2026-12-05: task cards present human-readable lifecycle pills (including Waiting on you, Ready for review and Run complete) with distinct theme-aware visual cues and accessible state titles. Persisted lifecycle values and actions are unchanged; Run complete explicitly points users to the separate worktree integration note. Source syntax and diff checks only; visual contrast and webview behavior remain unverified.


Kanban workspace layout slice — 2026-12-05: Kanban uses the full main webview width so its lifecycle lanes do not compete with the task editor for horizontal space. The editor remains directly below the board; Flow retains the split board/editor layout. Source syntax and diff checks only; responsive webview rendering remains unverified.


Kanban agent filter slice — 2026-12-05: the board can filter tasks by workspace-default, named workspace agent or external CLI runtime while preserving lifecycle, priority, due date, label and search filters. Agent selection persists in webview state and named views, and portable view files include the agent key without task data; older view files default to Any agent. Source syntax and diff checks only; webview and cross-workspace agent-ID behavior remain unverified.


Kanban agent grouping slice — 2026-12-05: Kanban lanes can group by lifecycle status or agent. Agent lanes include only owners with saved tasks, including workspace-default and external CLI owners; their summaries distinguish running, queued or scheduled, and attention tasks. Paused tasks count as attention. Each card continues to show its lifecycle and safe next action. Grouping persists in webview state, named views and portable view interchange; older views default to status lanes. Source syntax and diff checks only; lane layout and workload interpretation remain unverified in a live webview.


Team planning discoverability slice — 2026-12-05: an empty Kanban board offers both single-task quick creation and the team planner. Choosing Plan a team opens the existing reviewable planning flow; proposed work remains draft-only until the user adds it. A filtered no-results state continues to offer only filter reset. Source syntax and diff checks only; entry-point webview behavior remains unverified.


Team plan rationale slice — 2026-12-05: Planning proposals include a bounded, per-task rationale describing why the task is a distinct deliverable. The review UI displays it as inert text beside task assignment and prerequisite details so the human can remove unnecessary splits before adding drafts. Older/provider proposals without rationale remain compatible. Source syntax and diff checks only; planner quality and live provider output remain unqualified.


Team assignment identity slice — 2026-12-05: each plan task shows the selected workspace agent avatar and configured description beside its assignment control. Changing the assignment updates the identity and description immediately; Workspace default explains that it uses the configured default Coding Agent profile. Source syntax and diff checks only; agent description quality and live layout remain unverified.


Team plan sequencing clarity slice — 2026-12-05: plan review summarizes the number of tasks that can start independently and the dependency-stage count; each task is labeled with its derived stage. Stage membership is computed from the validated acyclic earlier-task dependency indexes. The UI states that actual parallel execution still depends on queue settings and ready worktrees. Source syntax and diff checks only; planner interpretation and live execution timing remain unqualified.


Kanban dependency navigation slice — 2026-12-05: cards show bounded links to prerequisite tasks and downstream tasks they unlock. Links open the related task editor without changing lifecycle or bypassing queue/run gates; excess relations are summarized. Existing readiness diagnostics remain authoritative. Source syntax and diff checks only; navigation behavior remains unqualified in the webview.


Kanban avatar filter shortcut slice — 2026-12-05: the task owner avatar/name control applies the Agent filter for that owner, preserves other active filters and search, and clears the named-view selection to indicate a custom view. It is keyboard accessible and does not change task assignment. Source syntax and diff checks only; webview interaction remains unqualified.


Kanban toolbar simplification slice — 2026-12-05: search, lifecycle, result count and contextual reset remain visible; priority, due date, agent, label, grouping and saved-view controls are grouped in a native collapsible More filters & views disclosure. Its summary reports the active filter/group count while closed. Control IDs and persisted semantics are unchanged. Source syntax and diff checks only; toolbar layout and disclosure behavior remain unverified in a live webview.

Keyboard shortcut discoverability slice — 2026-12-05: the Kanban search, Quick task and Switch worktree controls display their existing `/`, `N` and `Ctrl+Tab` shortcuts inline. The hints are decorative to assistive technology; the controls retain their accessible names and titles. This improves shortcut discovery without adding new key bindings. Source syntax and diff checks only; visual fit at narrow widths remains unverified.


Queue concurrency clarity slice — 2026-12-05: the maximum concurrency control is labeled for both CLI and built-in batches; the live queue status reports which parallel modes are enabled and their cap, or explicitly says tasks are sequential. The UI does not imply actual overlap where prerequisites/worktree readiness prevent it, and every task retains normal approval. Source syntax and diff checks only; live concurrency status remains unqualified.


Team-plan review gate slice — 2026-12-05: each proposed task can require an explicit human result approval before dependent tasks run. The review choice is editable in the plan preview and persists into the created task draft; the existing queue pauses at that gate until the user approves the saved result. Tasks without the option retain the default no-gate behavior. Source syntax and diff checks only; end-to-end gated team execution remains unqualified.


Team-plan dependency editing slice — 2026-12-05: each task can select or clear prerequisites among earlier plan tasks using explicit checkboxes. Stage labels and the independent-start count update immediately. The host rejects self/forward references, duplicates and malformed dependency arrays before creating drafts; edited relationships persist as task dependencies. Source syntax and diff checks only; planner interaction and execution after edits remain unqualified.


Team-plan removal slice — 2026-12-05: the human can remove unnecessary proposed tasks before saving, down to a minimum of two. Removing a task drops its dependency edges from remaining tasks and reindexes later prerequisites and display order. The host accepts a validated subset of original proposal tasks, rejects duplicate/unknown source indexes, and saves only the retained drafts. Source syntax and diff checks only; planner interaction remains unqualified.


Kanban grouping context slice — 2026-12-05: the board heading, local context note and accessible board name identify whether lanes are grouped by status or agent. Kanban filters and explanatory note are hidden in Flow mode. Source syntax and diff checks only; webview accessibility and mode switching remain unverified.


Quick task title suggestion slice — 2026-12-05: entering an outcome suggests an editable task title from its first sentence, capped to a short board-friendly length; manual title edits are preserved while the outcome changes. Saving still requires a nonempty title and outcome and creates only a draft. Source syntax and diff checks only; webview interaction remains unqualified.


Shared attention classification slice — 2026-12-05: Fleet Needs you, Kanban Needs attention filtering and agent workload counts use the same predicate: review, failed, cancelled, interrupted, paused with a pending question, pending/uncertain handoffs, or overdue unfinished tasks. Source syntax and diff checks only; webview behavior remains unqualified.


Active work affordance slice — 2026-12-05: while a queue or detached task owns execution, task-card actions that require starting or editing another task remain disabled in accordance with host execution guards. The live status now explains that those actions return when active work finishes, including detached runs outside the queue. Source syntax and diff checks only; exact webview placement and assistive-technology announcement remain unqualified.


Fleet attention reason slice — 2026-12-05: each task needing human attention shows one concise prioritized reason: answer question, review handoff/result, inspect failed/interrupted/cancelled work, or overdue. The same reason classifier drives Fleet membership, Kanban attention filtering, agent workload counts and Fleet card attention styling. Source syntax and diff checks only; ordering and next-action usability remain unqualified.


Fleet global priority selection slice — 2026-12-05: collect bounded boards across the first 50 open projects, rank all candidates by attention reason, urgency, due date and recency, then show the highest-ranked 500 and report omissions. Live Fleet updates use the same client ordering. Source syntax and diff checks only; multi-project display behavior remains unqualified.


Cross-view agent identity slice — 2026-12-05: Fleet and Kanban owner avatars now use the same stable owner key and display-name resolver. External CLI owners show the configured executable basename instead of a generic Fleet-only label; repeated tasks owned by the same party retain the same avatar color. Source syntax and diff checks only; identity consistency remains unverified in a live webview.


Agent roster slice — 2026-12-05: Kanban exposes a collapsed-by-default Agent team roster containing configured workspace identities and saved-task owners. Stable avatars, configured descriptions and running, queued/scheduled, attention and completed counts are shown; selecting an entry applies the corresponding agent filter. Counts are task-state totals, not capacity estimates, and no org hierarchy is inferred. Source syntax and diff checks only; keyboard, responsive and live webview behavior remain unqualified.


Fleet owner filter slice — 2026-12-05: Fleet can filter its displayed cross-project rows by owner identity scoped to project root, so identically named workspace agents remain distinct. Choices show the number of displayed tasks, running tasks and attention tasks; the counts do not imply capacity or include tasks omitted by the global view cap. Source syntax and diff checks only; filter interaction remains unqualified.

Fleet attention deferral slice — 2026-12-05: a human can defer an attention card for one hour from Fleet. Deferral is stored in bounded webview state keyed by workspace and task, does not alter the workspace board or agent execution state, appears in a Deferred filter and All, and expires back into Needs you automatically, or on the next Fleet render after the webview was suspended. The card offers a direct restore action. Source syntax and diff checks only; reminder timing and reload behavior remain unverified in a live webview.

Agent roster active-work slice — 2026-12-05: each roster card names up to two saved tasks currently marked running for that agent and indicates additional running tasks when present. Queued and paused tasks remain represented by their own counts and are not described as active. Task titles are rendered as text. Source syntax and diff checks only; live updates and narrow-width fit remain unqualified.

Kanban latest-attempt summary slice — 2026-12-05: task-card More details now shows the latest saved attempt status and its bounded summary for any task state. This keeps result context available after review approval or other state transitions while leaving the default card scan path compact. Summary text is inserted as inert text. Source syntax and diff checks only; usability and freshness remain unqualified.

Shared board read context slice — 2026-12-05: `task_board_read` now returns up to 20 downstream task summaries and the five latest attempt outcomes, with total and omitted counts for both. It gives collaborating agents prerequisite/dependent context and recent outcome summaries without exposing task worktree paths or raw output. All text is secret-redacted and remains untrusted context, not verification or permission. Source syntax and diff checks only; independent MCP client behavior remains unqualified.

Team plan ownership summary slice — 2026-12-05: the editable plan preview summarizes task counts by assigned workspace agent (including Workspace default) and the number of human review gates beside its existing dependency-stage summary. Assignment, prerequisite and review-gate changes refresh the summary before draft save. Counts describe proposed assignments, not capacity or actual parallel execution. Source syntax and diff checks only; planner quality and responsive layout remain unqualified.

Shared board search slice — 2026-12-05: `task_board_list` query matching now covers task title, goal, lifecycle status, owner, labels, latest message and pending/uncertain inbox sender/text. It still returns the same bounded task summaries and board revision within the authorized workspace. Source syntax and diff checks only; independent MCP search use remains unqualified.

Team plan scan layout slice — 2026-12-05: plan headline, per-agent ownership chips, human review-gate count and dependency stages are separate compact rows instead of one long sentence. A final note keeps draft-only save and parallel-run prerequisites visible. These remain draft assignments, not capacity or execution guarantees. Source syntax and diff checks only; visual fit remains unqualified.

External MCP handoff slice — 2026-12-05: `task_board_handoff` writes an attributed, secret-redacted inbox message to an eligible task on the identity-scoped workspace board. The recipient must be queued, paused built-in or failed; self-targets, stale revisions and writes during active workspace runs fail closed. Every external handoff requires a durable idempotency key; the receipt contains message and target IDs but not the message text. Human acceptance and a later explicit recipient run are required; sending never starts work. Source syntax and diff checks only; independent MCP client and recipient-flow qualification remain open.

MCP handoff recipient discovery slice — 2026-12-05: board list and task read results now include `handoffEligible` and a concise `handoffUnavailableReason`, including inbox capacity and paused external CLI restrictions; the write path reuses the same eligibility function. External board-list workspace labels resolve from the client-scoped board root, not whichever workspace the host has focused. Source syntax and diff checks only; live MCP response consistency remains unqualified.

Kanban active-filter recovery slice — 2026-12-05: the toolbar now displays each narrowing search/filter as a removable chip, preserving the other selections when cleared. Empty results name the searched text and explain that individual filters can be removed; grouping mode is shown as context without treating it as a filter. Source syntax and diff checks only; webview rendering, keyboard interaction and responsive fit remain unqualified.

Kanban accessibility semantics slice — 2026-12-05: the board is exposed as a named region containing named lane groups, and each task article is programmatically named by its visible title. This removes the prior list role mismatch and gives assistive technology a meaningful task-card name. Source syntax and diff checks only; screen-reader behavior remains untested.

Kanban keyboard lane navigation slice — 2026-12-05: the horizontally scrolling board is focusable and supports Left/Right Arrow to scroll approximately one lane, plus Home/End to reach either edge. The handler acts only while the board region itself has focus, leaving card controls and text inputs untouched. Source syntax and diff checks only; editor keyboard behavior remains unverified.

Kanban human-attention scan slice — 2026-12-05: task cards that need human action now show the same prioritized attention reason used by Fleet, including answer question, confirm uncertain delivery, review handoff/status request/result, inspect failure/interruption/cancellation, or overdue. This keeps the reason visible in the board scan path, with card body details still explaining the underlying context. Source syntax and diff checks only; visual density and consistency remain unqualified.

Delegated-role avatar slice — 2026-12-05: Kanban and Fleet cards for built-in multi-agent tasks show stable avatar initials for the configured delegated roles beside the primary task owner and any human reviewer. Empty task role selection resolves to all currently enabled workspace roles, matching task execution configuration; explicitly saved disabled or missing roles remain represented with an unavailable cue. Fleet role labels are resolved against each open project's own multi-agent configuration and included in its bounded task projection. The stack is bounded to four visible avatars with an accessible count for additional roles. Source syntax and diff checks only; role resolution against live workspace configuration and compact layout remain unqualified.

Delegation-role roster slice — 2026-12-05: the Agent team disclosure now includes a separate configured-role section with stable role avatars, enabled/disabled state and the count of saved built-in multi-agent tasks configured to use each role. Empty per-task role selection counts for all enabled roles; explicit assignments count even if the role is now disabled. The section labels these as task configuration counts and does not imply active subagent execution. Source syntax and diff checks only; live editor configuration and responsive layout remain unqualified.

Delegation-role task filter slice — 2026-12-05: each configured delegation role with saved task uses offers an exact “Show configured tasks” action. The role filter composes with existing Kanban filters, appears as a removable active-filter chip, survives webview state reloads, and is included in named and portable saved views. Portable view validation bounds the optional role key and remains backward compatible with earlier view files. Source syntax and diff checks only; filter interaction and imported-view round trips remain unqualified.

Delegation-role filter focus slice — 2026-12-05: activating a role's exact task filter announces the matching configured-task count and moves keyboard focus to the newly rendered removable role-filter chip, so the rebuilt roster does not strand focus. Source syntax and diff checks only; live assistive-technology announcement and focus behavior remain unverified.

Delegation-role search slice — 2026-12-05: Kanban search now matches configured delegated-role titles and stable role IDs in addition to the task owner, outcome and collaboration history. Its accessible description and visible label name agent roles as searchable context. Source syntax and diff checks only; live query behavior remains unverified.

Team-plan delegation slice — 2026-12-05: editable team-plan tasks can opt into configured multi-agent roles inside a collapsed per-task section, choose an explicit role subset or leave selection empty to use all enabled roles, and preview stable delegated-role avatars. The plan summary counts configured task uses per role without implying active subagents. Draft save sends the selection to the host, which revalidates every role against the current workspace's enabled role catalog before creating tasks with the normal review and run-approval gates. Source syntax and diff checks only; plan-provider response, editor interaction and end-to-end draft configuration remain unqualified.

Team-plan role refresh slice — 2026-12-05: when a new workspace state arrives while a plan is open, delegation role options refresh in place without rebuilding editable title, goal, dependency or owner fields. Previously selected roles that are now missing or disabled remain visible as removable unavailable options; the save action identifies stale selections locally and the host independently revalidates enabled role IDs. Source syntax and diff checks only; live settings-change interaction remains unqualified.

Team-plan role selection clarity slice — 2026-12-05: the role selector explains Ctrl/Command multi-selection, empty-selection all-enabled semantics, the normal run-approval gate and draft-only save. Its guidance updates after role repair, and plan-wide role counts include only roles currently enabled; stale selections remain visible on their task cards for correction. Source syntax and diff checks only; native multi-select usability remains unqualified.

Agent roster task navigation slice — 2026-12-05: the Agent team roster now renders up to three running task titles as keyboard-accessible buttons. Activating one selects the saved task, opens its details, and focuses the title for immediate inspection; additional running work is summarized by count. The action does not change task state or start work. Source syntax and diff checks only; live editor focus and narrow-panel rendering remain unqualified.

Kanban filter-control synchronization slice — 2026-12-05: rerendering after a removable active-filter chip is cleared now restores the priority and due-date selects from their actual state, so the controls cannot visually retain a stale selection while the board shows unfiltered results. Source syntax and diff checks only; browser interaction remains unqualified.

Kanban queue-wait explanation slice — 2026-12-05: disabled task-card actions now explain that an active queue is waiting for run approval or the next available task when no task is currently running, instead of incorrectly saying task work is running. When active task titles are known, the existing task-specific explanation remains. Source syntax and diff checks only; live queue-state transitions remain unqualified.

Kanban stale saved-filter slice — 2026-12-05: when a saved view references an agent identity or label absent from the current workspace and board, its filter remains active and the select labels it `Unavailable · value`. The view therefore shows no unrelated tasks and offers the existing removable filter chip, rather than silently dropping the constraint while still claiming the saved view is active. Source syntax and diff checks only; workspace-switch and saved-view interaction remain unqualified.

Kanban delegation-filter status slice — 2026-12-05: removable delegation-role filter chips now distinguish enabled roles by title from disabled or missing roles, retaining the stale role ID/title so a saved view's constraint can be understood before clearing it. Source syntax and diff checks only; live role-configuration transitions remain unqualified.

Delegated-avatar narrow-card layout slice — 2026-12-05: Kanban task owner rows and delegated-role avatar stacks now wrap when card width is constrained, preserving identity visibility without forcing the owner label and role avatars onto one overflowing line. Source syntax and diff checks only; narrow-panel rendering remains unqualified.

Kanban lane guidance slice — 2026-12-05: status lane groups now carry accessible descriptions and hover guidance explaining their lifecycle meaning, including queue and approval gates, review, and the distinction between completed runs and integrated work. Attention guidance identifies the exact status lane contents and notes that questions or handoffs can need attention elsewhere. Source syntax and diff checks only; screen-reader and tooltip behavior remain unverified.

Kanban review-evidence scan slice — 2026-12-05: review cards with saved verification checks now show the pass count, any failed count, and whether the report belongs to the latest attempt in the visible card scan path. The message says checks were reported and asks the reviewer to inspect receipts before approval; detailed evidence remains in task details. Source syntax and diff checks only; review-state rendering remains unqualified.

Kanban review-approval consequence slice — 2026-12-05: the result-approval action now explains how many dependent tasks become eligible and that approval never starts them automatically; tasks with no dependents state that explicitly. Action help is also assigned as an accessible description so the consequence is available without relying on hover. Source syntax and diff checks only; assistive-technology announcement remains unverified.

Kanban verification-state completeness slice — 2026-12-05: the visible review-card verification summary now names failed, stale, missing and unavailable checks; it no longer reports only pass/fail while hiding other non-passing states. It retains latest-attempt provenance and the reported-evidence caveat. Source syntax and diff checks only; review-state rendering remains unqualified.

Kanban filter-chip focus recovery slice — 2026-12-05: after a filter chip clears and the toolbar rerenders, keyboard focus moves to the next chip at the same position, or to task search after the final chip is removed. This preserves a continuous keyboard path through multi-filter cleanup. Source syntax and diff checks only; live focus behavior remains unverified.

Kanban contextual action-name slice — 2026-12-05: the task-card open action's accessible name now follows its visible context label (`Review handoff`, `Review status request`, or `Open task`) and identifies the task title. It no longer announces a stale generic configuration label. Source syntax and diff checks only; screen-reader output remains unverified.

Kanban recovery-summary visibility slice — 2026-12-05: failed, interrupted and cancelled cards now surface the latest attempt summary when it differs from the already-visible last message. This exposes distinct recovery context without duplicating text; attempt history and full summary stay available under More details. Source syntax and diff checks only; live card density remains unqualified.

Kanban review-gate state label slice — 2026-12-05: cards now label `Human review` only while a result is actively awaiting review, and label a not-yet-completed configured gate as `Review gate configured`. Completed and cancelled cards no longer imply that a human decision is currently pending. Source syntax and diff checks only; live lifecycle-state rendering remains unqualified.

Queue dependency readiness slice — 2026-12-05: queue readiness now distinguishes queued tasks blocked by failed prerequisites, waiting for prerequisite human review, waiting for a prerequisite answer, and waiting on other prerequisites. Each queued task falls into at most one dependency-wait category, with failed prerequisites taking precedence, so counts do not inflate across overlapping dependencies. Source syntax and diff checks only; live queue transitions remain unqualified.

Queue readiness refresh inspection — 2026-12-05: source review confirms the summary is recomputed by `renderTasks()` on full multiplexer state and task-progress messages; a task-progress update also rerenders the changed task and its direct dependents. This is source-path evidence only and does not qualify live queue transition behavior.

Task prerequisite action-label slice — 2026-12-05: task-level dependency messages now translate a prerequisite in `review` to `awaiting human review` and a paused prerequisite with a pending question to `waiting for your answer`; failed prerequisite states retain their exact state and last message. Source syntax and diff checks only; live dependency transitions remain unqualified.

Kanban review-feedback gate slice — 2026-12-05: the Request changes action now explains that the prompt records a changes-requested review decision and that the saved session continues only after normal run approval. Its guidance is available through the action's accessible description as well as hover text. Source syntax and diff checks only; VS Code prompt and approval sequence remain unqualified.

Kanban worktree-branch context slice — 2026-12-05: Kanban integration status now includes the task branch name when a worktree is ready but unintegrated or closed with the branch kept, helping reviewers identify the branch without exposing its local path. Merged state continues to show the recorded short commit. Source syntax and diff checks only; live worktree label rendering remains unqualified.

Kanban handoff decision guidance slice — 2026-12-05: pending handoff and status-request excerpts now state that acceptance is a human decision and does not start the recipient task; uncertain deliveries ask for confirmation before retry while retaining the later explicit run-approval boundary. Source syntax and diff checks only; live message-state rendering remains unqualified.

Agent roster task-count wording slice — 2026-12-05: the roster summary now says `tasks running` and `tasks need you`; its tooltip states that these are saved-task counts and do not represent active subagents or agent capacity. Source syntax and diff checks only; live roster rendering remains unqualified.

External CLI roster identity slice — 2026-12-05: CLI display names now combine the executable basename with a six-character suffix from its stable executable-identity hash. Distinct executables with the same basename remain distinguishable in roster, task ownership, filtering and avatar labels without showing their filesystem paths. The task owner row avoids redundantly prefixing the name with a second CLI label. Source syntax and diff checks only; live cross-surface naming remains unqualified.

External CLI message identity consistency — 2026-12-05: the same path-free basename and stable hash suffix is now applied to saved handoff senders, fleet inbox items and historical sender rows using the existing sender identity key. No stored message schema changed. Source syntax and diff checks only; live editor rendering remains unqualified.

Agent team workload shortcut slice — 2026-12-05: the Agent team disclosure now starts with compact Active, Needs you, Review, Drafts, Queued and Done task counts. Active counts running and paused tasks to match the board's Active filter; Queued groups queued and scheduled work, while Drafts isolates drafts. Each count filters the project board, announces the count and selected state to assistive technology, and disables empty categories. The board retains its combined Ready filter. Needs you reuses the board's human-attention classifier; the summary is explicitly labeled as task workload, not agent capacity. Source syntax and diff checks only; interactive filter, keyboard focus and compact-width rendering remain unqualified.

Draft and queued Kanban filters — 2026-12-05: the board filter adds saved-view-compatible Drafts and Queued or scheduled scopes while preserving the combined Ready scope. The Agent team workload shortcuts now map to those precise scopes. Source syntax and diff checks only; installed editor rendering remains unqualified.

Agent roster shortcut filter consistency — 2026-12-05: workload, per-agent and delegated-role shortcuts now clear conflicting search, saved view and narrowing filters before applying their target. This makes the displayed pre-filter count match the tasks revealed by the shortcut. The clearing behavior is included in button titles and accessible descriptions. Source syntax and diff checks only; live filter transitions and focus recovery remain unqualified.

Kanban lane-toggle focus continuity — 2026-12-05: collapsing or expanding a lane rerenders the board, then restores focus to that same lane's replacement toggle using a stable lane key. This preserves keyboard navigation across the DOM refresh. Source syntax and diff checks only; installed webview focus behavior remains unqualified.

Result-approval consequence consistency — 2026-12-05: both Kanban and task-list `Approve result` controls now use the same accessible description, including the number of dependent tasks that become eligible and the fact none starts automatically. Source syntax and diff checks only; installed-editor approval presentation remains unqualified.

Attention handoff plurality — 2026-12-05: the `Review handoff(s)` reason now counts only pending handoffs, excluding uncertain deliveries that have their own higher-priority confirmation action. Fleet projections derive this count by subtracting uncertain handoffs from the combined inbox total. Source syntax and diff checks only; combined inbox-state rendering remains unqualified.

Kanban collaboration and branch search — 2026-12-05: search now includes stable sender identity keys and sender task IDs for incoming collaboration messages, plus worktree branch, base branch and merge commit identifiers. The accessible search description names these fields. Source syntax and diff checks only; search-result behavior in the live webview remains unqualified.

Agent roster attention shortcut — 2026-12-05: agents with saved tasks requiring attention now expose a direct `Show N tasks needing you` control. It clears conflicting board filters, applies the agent identity and existing Needs you classifier, then focuses the active filter chip. Its count uses the same predicate as the resulting board filter. Source syntax and diff checks only; live result parity and keyboard focus remain unqualified.

Agent roster review shortcut — 2026-12-05: agents with saved tasks awaiting result approval now expose `Show N results to review`, using the exact review status filter and the shared agent-filter navigation helper. Conflicting search, status and advanced filters are cleared, and focus moves to the active filter chip. Source syntax and diff checks only; live result parity and keyboard focus remain unqualified.

Agentic party avatar distinction slice — 2026-12-05: avatar styling now adds a small blue marker to agent identities, a rounded-square treatment to delegated roles, and a reviewer marker to the human reviewer. Stable identity colors, initials, full names, titles and accessible labels remain in place, so visual distinctions supplement textual identification. Source syntax and diff checks only; visual contrast and rendering across VS Code themes remain unqualified.

Kanban prerequisite scan slice — 2026-12-05: cards now show a compact `Waiting` or `Blocked` prerequisite count in the status/priority scan row whenever linked prerequisites are unresolved. Accessible names and hover details list prerequisite task titles and saved states, distinguishing failed prerequisites, human review and answer waits. The cue is now an action that opens `More details` and focuses the first prerequisite link. It reflects the current `state.tasks` snapshot and does not change run behavior. Source syntax and diff checks only; live state refresh, focus behavior, theme contrast and narrow-card rendering remain unqualified.

Agent team disclosure persistence — 2026-12-05: the Agent team expanded/collapsed choice is restored from VS Code webview state and saved when the native disclosure toggles, alongside Kanban preferences. It defaults to collapsed for existing users with no saved choice. Source syntax and diff checks only; reload persistence in a live editor remains unqualified.

Kanban multiple-attention cue — 2026-12-05: the primary attention reason keeps the existing priority order, while cards now add a compact count for any additional distinct attention reasons and expose the full ordered list to assistive technology and hover text. Uncertain delivery is counted separately from a still-pending handoff or status request, avoiding duplicate decision cues for a single uncertain message. Fleet retains its established single primary action. Source syntax and diff checks only; combined-condition rendering and live action consistency remain unqualified.

Kanban direct diff review — 2026-12-05: task cards with a ready worktree now expose a labeled `Review diff` action that opens the existing host diff review for that task. The action appears beside `Open task` and is limited to ready worktrees; it does not merge or alter integration state. Source syntax and diff checks only; installed-editor diff presentation and review-to-merge journey remain unqualified.

Kanban completed-branch integration action — 2026-12-05: completed task cards with a ready worktree now expose `Merge branch` next to `Review diff`. The action is unavailable for running or result-review tasks and delegates to the existing host modal confirmation, clean-workspace and unchanged-base checks before merge. Source syntax and diff checks only; installed-editor confirmation and merge lifecycle remain unqualified.

Kanban diff-review busy state — 2026-12-05: `Review diff` is now disabled under the same queue/active-task condition as other task actions, and its accessible description identifies the running task or queue state that blocks it. Source syntax and diff checks only; live busy-state transitions remain unqualified.

Human-authored Kanban collaboration — 2026-12-05: every task card now offers a collapsed `Collaborate` disclosure with `Send handoff` and `Request update`. The host picker lists other currently eligible task inboxes across open projects, labels external CLIs with the same stable path-free identity suffix used elsewhere, and includes a short task-ID suffix to disambiguate same-named routes without exposing paths. It then collects a non-empty handoff note or an optional status question; after both dialogs it rechecks the active-work lock, source revision, target uniqueness and target eligibility before persisting an attributed `You` message. The recipient still must accept either message for a later explicit run; these actions never launch work. Human sender avatars render distinctly in task/Fleet history and are omitted from the agent roster. Source syntax and diff checks only; end-to-end UI, cancellation, multi-workspace routing and write-race qualification remain open.

Team map identity grouping slice — 2026-12-05: Agent team is presented as a team map grouped by observed execution identity type, with identity counts and workload retained per card. Configured delegation roles remain a separate section; no manager/reporting links are inferred. Source syntax and diff checks only; visual and keyboard behavior remain unqualified.

Team map view switch — 2026-12-05: the Agent team disclosure now switches between Task owners and Delegation roles when role configuration exists. The selected view persists across webview state restoration; the role view keeps disabled roles visible and preserves per-role filters to configured tasks. Source syntax and diff checks only; keyboard and installed-editor behavior remain unqualified.

Delegation role descriptions — 2026-12-05: role-view cards now carry an optional bounded configured description from the host catalog, rendered as text and clamped to two lines with the full description available on hover. Role state and configured task counts remain separate; no runtime activity is inferred. Source syntax and diff checks only; host catalog compatibility and visual rendering remain unqualified.

Delegation role saved-state summary — 2026-12-05: role cards now break configured tasks into draft, queued/scheduled, running, paused, review, failed/cancelled/interrupted attention, and completed counts. Counts describe saved task status, not active role workers; categories are status-based and mutually exclusive. Source syntax and diff checks only; visual role-map behavior remains unqualified.

Delegation role state-filter controls — 2026-12-05: role state summaries are interactive shortcuts for Drafts, Queued, Active, Review, Needs you and Done. Each count uses the same classifier as its Kanban filter and applies the role filter at the same time; empty categories are disabled. Needs you may overlap another lifecycle category because attention is an independent condition. Source syntax and diff checks only; filter count parity and focus behavior remain unqualified.

Team map assigned-task preview — 2026-12-05: each task-owner card now shows up to four directly openable assigned tasks, ranked with human-attention items first, then lifecycle state and recent update. Task labels include the saved state; the existing owner filter reaches the full assignment set. Preview ordering is a convenience and does not change board priority or execution order. Source syntax and diff checks only; live editor navigation remains unqualified.

Per-owner Active shortcut — 2026-12-05: owner cards now offer a one-click Active filter combining that owner identity with the board's running-or-paused lifecycle filter. The displayed count uses the same two statuses. Source syntax and diff checks only; live editor filter parity remains unqualified.

Per-owner Queued shortcut — 2026-12-05: owner cards now offer a one-click Queued filter combining that owner identity with queued and scheduled tasks. The displayed count includes both statuses, matching the Kanban classifier. Source syntax and diff checks only; live editor filter parity remains unqualified.

Per-owner Drafts and Done shortcuts — 2026-12-05: owner cards now offer board-consistent Drafts and Completed filters, alongside Active, Queued, Review and Needs you. Draft and completed counts derive from the same lifecycle states as their board filters; empty counts do not add buttons. Source syntax and diff checks only; live editor parity remains unqualified.

Owner-map filter density — 2026-12-05: Show all assigned tasks remains directly visible on each task-owner card; Needs you, Review, Active, Queued, Drafts and Completed shortcuts are grouped under a keyboard-operable “Filter by task state” disclosure to reduce card clutter. Source syntax and diff checks only; disclosure behavior and narrow-width layout remain unqualified.

Owner-map filter disclosure state — 2026-12-05: each task owner's lifecycle-filter disclosure now remembers its open state across roster rerenders and webview restoration using a bounded map keyed by stable owner identity. Source syntax and diff checks only; refresh persistence and keyboard focus remain unqualified.

Team map rerender focus continuity — 2026-12-05: roster rebuilds capture a stable owner/role/task action key and restore focus to the replacement control after refreshed data is rendered. If the task or action disappears, focus falls back to its owner card or the Team map heading. Source syntax and diff checks only; accessibility-tree and installed-webview focus behavior remain unqualified.

Team map compact layout — 2026-12-05: at webview widths of 520 CSS pixels or less, owner and role maps switch to single-column card grids, tighten card padding, and let the view controls share the available width. This is a source style adjustment only; responsive screenshots, zoom and platform layout remain unverified.

Team map answer action — 2026-12-05: paused built-in tasks with a saved session and pending question now expose an Answer button beside the owner task preview. It routes through the existing revision-checked answer command, remains disabled while the queue is active, and explains that a normal run approval still applies. Source syntax and diff checks only; end-to-end question/answer flow remains unqualified.

Team map result review action — 2026-12-05: previewed tasks awaiting review now show a bounded visual result-summary excerpt and an explicit Approve result action. The existing host approval handler remains authoritative and provides dependent-task consequences through the control description; approval is disabled during an active queue. Source syntax and diff checks only; review/approval end-to-end behavior remains unqualified.

Team map review-change action — 2026-12-05: saved built-in review sessions now also offer Request changes beside the result summary. The existing host prompts for bounded feedback and revalidates the task revision before resuming; the action is disabled during queued or active work and explains that run approval remains required. Source syntax and diff checks only; review-feedback lifecycle remains unqualified.

Review-action busy-state parity — 2026-12-05: task-list Request changes and Approve result controls now disable while any local task is active, matching the host guards and Kanban behavior. Disabled changes explain the wait; disabled approval retains both the wait reason and dependent-task consequence. Source syntax and diff checks only; command dispatch parity remains unqualified.

Task-list result summary disclosure — 2026-12-05: review-state task cards now expose the saved result summary in a collapsed, scroll-bounded Review result disclosure before the approval controls. Text is rendered as text and long summaries remain readable without forcing card height. Source syntax and diff checks only; review-state task-list rendering remains unqualified.

Kanban review-action guard parity — 2026-12-05: Kanban card actions now include the activeTaskId host guard in addition to queue and active-ID state. Disabled actions retain their action-specific consequence alongside the current busy explanation, keeping Approve result and Request changes aligned with task-list and Team map controls. Source syntax and diff checks only; command dispatch parity remains unqualified.

Review feedback disabled-state wording parity — 2026-12-05: task-list and Team map Request changes controls now retain the explanation that saved-session continuation still needs normal run approval, even when disabled by active work. This matches Kanban's action-plus-busy explanation. Source syntax and diff checks only; accessibility announcement parity remains unqualified.

Launch-window busy-state propagation — 2026-12-05: the host now sends launchingTaskId as a lightweight webview event before launch validation/approval and clears it on rejection/cancellation. On approval, it retains the launch state until activeTaskId is published, avoiding an enabled-control gap. Task-list and Kanban actions plus Team map answer/review controls use a shared taskWorkBusy predicate covering queue, launch, active task and active controllers; disabled wait text identifies the task being prepared when available. Source syntax and diff checks only; race and installed-webview behavior remain unqualified.

## Workspace overview and workflow navigation

The Agent Multiplexer exposes an **Info** tab that summarizes each open project, its task status counts, queued/running/review counts, and prepared task worktrees with their current integration status. The project selector is labeled for its role in choosing the task board and worktree base folder. The workflow canvas uses status-colored nodes, explicit per-node Edit controls, and a concise queue progression cue; task cards remain directly editable from Kanban. Bulk configuration for selected Flow nodes opens from a selection-aware toolbar action in a native dialog, keeping the canvas clear for arranging and connecting tasks. The workflow editor omits the minimap. A full-screen control moves the Multiplexer view into a maximized VS Code panel and returns it to the sidebar. Browser and host tests cover these controls; installed-editor behavior remains a release qualification item.

## Kanban task cards and conversation navigation

Each Kanban task card can collapse to its title, status and a short outcome line; compact state is saved in webview state per task. The Kanban board and its lanes provide vertical scrolling while retaining horizontal lane navigation. Task configuration is presented in a native modal dialog, opened from a task card, flow node, or the board's detailed task action. The Coding Agent conversation header provides previous/next navigation across saved Multiplexer task conversations when multiple task sessions are available, and otherwise navigates saved chat sessions. It exposes an edit-configuration action when the current conversation is linked to a Multiplexer task. The conversation dialog edits the task title, outcome, priority, agent, provider, model, mode, edit permission and command permission, then saves through the same validated task-board path without starting a run. The full task configuration dialog remains available from the board and workflow canvas.

## Task views and named chat sessions

The project selector identifies the workspace folder whose board and task worktrees are in view. Kanban, Queue, and Flow are alternate full-width views over the same project task records. Queue orders active and archived-excluded task records top to bottom and opens the standard task configuration dialog for edits. Flow visualizes prerequisite edges; Kanban groups by task lifecycle or owner. Typed input and output schemas are collapsed by default in task configuration.

The Multiplexer header can start a fresh RabbitHole session and manage saved sessions. Session management supports switching, deleting saved sessions, and assigning a name and description. Session labels and descriptions are workspace-scoped editor state; deleting a session removes its saved runtime session. `MULTIPLEXER.md` and `MULTIPLEXER.drawio.svg` document the fleet, project, task, worktree, and task-view relationships.

## Team planning and global task settings

Plan a Team can select a machine-global reusable built-in task template and apply its full supported task configuration to every proposed draft. The review cards expose agent assignment, multi-agent role selection, human review gates, task text, and dependencies; the remaining template configuration is summarized as inherited defaults and is applied when drafts are saved. The planner also displays the machine-global queue concurrency settings (parallel built-in tasks, parallel CLI tasks, and CLI slot limit). Queue settings remain global execution behavior and are honored by the normal queue runner. A missing or deleted template blocks planning rather than silently using stale settings.

## Paused question permission changes and answers

When a paused Multiplexer task is resumed, the host applies the task’s currently saved edit and command permissions to the saved runtime session before continuing. Saved plan-mode sessions remain read-only. This keeps task configuration authoritative after a user changes permissions while answering a question. Paused task cards expose a direct configuration action; the answer prompt also opens task configuration and offers editable suggested answers from the machine-scoped `codingagent.multiplexerAnswerPresets` setting. Suggested answers prefill the response and never submit it until the user accepts it.


Flow bulk task configuration dialog slice — 2026-12-06: removed the selected-task configuration form from the Flow canvas and moved it into a native dialog opened by a selection-aware “Configure selected” toolbar action. Bulk task, agent/model, skills, tool allowlist, permission, verification, and typed-port apply paths remain unchanged. Production webview coverage verifies the form is absent from the canvas, selection opens the dialog, existing apply actions still dispatch, the dialog closes, and the 390px layout passes.


## Fleet, attention inbox, and board visibility

The Multiplexer top-level tabs separate the project **Board**, the cross-project **Fleet**, and the cross-project **Attention needed** inbox. Fleet aggregates task activity from all open project folders. Attention needed includes every task whose current state asks for a user answer, result review, inbox decision, failure/interruption/cancellation inspection, or overdue-date decision; deferring an item in the Fleet filter does not hide it from this inbox. The host retains all attention tasks ahead of the ordinary Fleet task cap and scans every open project board. Board/Kanban remains scoped to the selected project and all its non-archived tasks; lane content uses page scrolling rather than short nested lane scroll areas. Active search/filter state is made visible through shown/total counts and a clear-filters action. Browser coverage exercises independent tab visibility, an attention result larger than 100 cards, deferred attention visibility, all six board lanes, and the 390px layout. The host test includes more than 500 attention tasks spread across more than 50 open project boards.
