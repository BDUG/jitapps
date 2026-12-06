# Agent Multiplexer UX and capability roadmap

## Product aim

Make the VS Code Agent Multiplexer the clearest local-first place to direct a
human and a changing group of coding agents across projects. A user should be
able to answer three questions at a glance:

1. What needs my attention now?
2. Which agent owns each piece of work, and what is it doing?
3. What is the safest useful next action?

“World-leading” is a product direction, not a qualification claim. The active
implementation ledger in
[`AGENT-MULTIPLEXER-EDITOR-TRAILS-SPEC.md`](AGENT-MULTIPLEXER-EDITOR-TRAILS-SPEC.md)
remains authoritative for code and verification evidence. This roadmap records
the intended experience, missing capabilities and acceptance gates.

## Product principles

- **One inbox before many controls.** Put questions, result reviews, uncertain
  handoffs, failed runs, overdue work and interrupted tasks in a prioritized
  human attention view. Explain why an item is here and give it an immediate,
  safe next action.
- **Identity follows the work.** Give humans, named agents, workspace-default
  agents and external CLI agents stable names, avatars and role descriptions in
  the roster, board, handoffs, activity and review surfaces. Show relationships
  only when the configured role data supports them.
- **A board is a view of execution.** Keep lifecycle state tied to the saved
  execution model. Make queue, run, answer, review, retry, resume and integration
  actions explicit; do not make a visual card movement imply work has started.
- **Make collaboration inspectable.** Keep task goals, dependencies, handoff
  sender/recipient, result, verification and worktree changes together. Label
  agent output as untrusted input and preserve its provenance.
- **Progressive disclosure.** Keep capture and common next actions visible;
  put filters, saved views, policy and execution detail behind clear, searchable
  controls. Preserve keyboard access, narrow-window layouts and theme contrast.
- **Local-first and permission-aware.** Keep the workspace board portable and
  usable without an account. Do not silently run an agent, grant a tool, merge a
  branch, send data to a service or widen a process boundary.

## Reference-derived capability map

References inform interaction patterns; they are not claims of feature parity
or requests to copy another product's architecture.

| Reference | Useful pattern | Multiplexer direction |
| --- | --- | --- |
| Linear | Saved, shareable views; flexible grouping and display options | Keep fast filters and named views, then improve view naming, discoverability, and consistency across Fleet and Kanban. [Custom views](https://linear.app/docs/custom-views), [board layout](https://linear.app/docs/board-layout) |
| ClickUp | Cross-project task views, assignee workload, subgrouping | Grow Fleet into an actionable cross-project inbox and make agent workload/capacity legible without adding empty lanes or noisy dashboards. [Product features](https://clickup.com/features), [Board view](https://help.clickup.com/hc/en-us/articles/40674788220311-Set-up-a-Kanban-board-for-task-tracking) |
| Vibe Kanban | Parallel coding work in isolated Git worktrees, followed by review and integration | Tighten the card-to-worktree-to-diff review journey while keeping explicit approval and truthful integration status. [Getting started](https://github.com/BloopAI/vibe-kanban/blob/main/docs/getting-started.mdx) |
| Paperclip | Persistent agent identity, role hierarchy, task ownership, governance | Make agent identity consistent and add a compact roster/relationship view only where role configuration exists; expose usage and policy without implying verified provider cost. [Agent guide](https://github.com/paperclipai/paperclip-docs/blob/main/docs/guides/org/agents.md), [org structure](https://github.com/paperclipai/paperclip-docs/blob/main/docs/guides/org/org-structure.md) |
| HyperTask | Agents can work with the same board through MCP and leave visible, attributed changes | Design a scoped, auditable tool surface for external MCP agents to read and propose/update task work without bypassing workspace permissions or human approval. HyperTask's comparison is published by HyperTask, so use it as a workflow reference rather than an independent ranking. [Comparison](https://hypertask.ai/blog/best-kanban-tool-for-mcp/) |

## Delivery plan

### P0 — Make the current experience trustworthy

**Already implemented in source; not yet qualified end to end:** local Kanban
and Flow views; single-task capture and editable outcome-derived title; agent
avatars; status and agent grouping; filters and saved views; Fleet attention;
task handoffs; review gates; queue status; worktree inspection and integration
actions. The implementation ledger lists each slice and its evidence boundary.

**Complete before calling the interface release-ready:**

- Exercise the shipped `multiplexer-view.cjs` markup and production client script
  in a real browser harness; replace stale fixture markup rather than testing a
  shadow UI.
- Cover the complete first-use path: open empty board, create a quick draft,
  create a team plan, edit assignments/dependencies, queue, approve, run, answer
  a question, review a result, and inspect integration status.
- Cover saved-view reload, filters, agent grouping/workload totals, handoff
  attribution, collapsed lanes, keyboard-only operation, and narrow layouts.
- Run the existing host/model tests and installed VS Code editor check before
  reporting qualification. A syntax check is not browser or runtime evidence.

**Acceptance:** no webview startup errors; no task starts from opening or
planning; each displayed action corresponds to an enabled host command; state,
identity, counts and labels agree between Fleet and the project board; major
flows work with keyboard and at narrow widths.

### P1 — Make the human attention inbox the front door

- Rank questions and uncertain handoffs first, then result reviews, interrupted
  or failed work, overdue work, and ordinary activity; show a concise reason and
  next action for every row. Fleet labels the attention reason, globally ranks bounded project-board
  candidates before applying its display cap, and can filter shown work by
  project-scoped agent identity. When a task has several attention reasons, the
  card shows the primary next action and lists the other reasons too. Attention cards explain the next action; Fleet and
  Kanban disabled actions identify the running task or explain that work is active,
  including through accessible control descriptions. Fresh Fleet sessions open
  on Needs you; saved filter choices remain intact. When there are no attention
  items, a focused Show all tasks action opens the complete project workload.
  Live qualification remains open.
- Add cross-project Fleet search for task titles, outcomes, projects, owners, roles, labels, issue keys, attention text and recent collaboration messages. Preserve the query across webview reloads, show the filtered result count and an actionable no-match state, and keep status counts independent of the search and agent filter. A one-click Clear Fleet filters action resets status, agent and search together.
- Add up to 12 named Fleet views that save the current status filter, agent and search. Provide one-click chips with live result counts, explicit update/delete actions, webview persistence and JSON import/export without task data or filesystem paths, with secret-like text redacted. Map imported agent filters by project and display name; skip ambiguous identities.
- Add one-click filters for **Needs you**, **Review**, **Running**, **Ready**,
  **Drafts**, **Queued**, and **Overdue**, with counts and clear empty states.
  Ready remains the combined draft, queued and scheduled view; Queued groups
  queued and scheduled tasks. Drafts and Queued are now separate Fleet chips,
  included in persisted and importable named views, with independent counts and
  status-specific empty states. The default Fleet filter row keeps All, Needs
  you, Review, Running and Ready visible; Drafts, Queued, Overdue, Due soon and
  Deferred are grouped under a count-aware More filters disclosure. Its open
  state persists, and selecting a secondary filter opens the group and names
  the active filter in its summary. Keep Fleet scope and
  scan-limit omissions visible.
- Preserve the Fleet filters and opened task across webview reloads; provide a
  direct return action that restores focus to the highlighted Fleet card. The
  Fleet scroll position is now saved with a bounded value and restored after
  render. Attention items can be deferred locally for one hour, remain available
  in All and Deferred, and return to Needs you after expiry; task lifecycle is
  unchanged. Empty states now distinguish caught-up filters, agent-filter mismatch,
  an empty workspace and unreadable boards.
- Make queue ownership explicit: explain disabled actions at the point of use
  and identify which active task/queue must finish before the action returns.
  The queue controls now show the queued total and a visible live status summary
  of tasks clear of known queue blockers, waiting on prerequisites, missing a
  ready worktree, or needing setup (including setup again after teardown). The
  same summary is available through the control label, and it states that each
  run still needs approval; active queues explain that they are awaiting
  approval or the next available task. Disabled Kanban actions use that same
  waiting explanation when a queue is active with no task currently running.
  Queue readiness separates dependent tasks waiting for human review, a human
  answer, failed prerequisites, or other prerequisites; each task is counted in
  one dependency category. Individual task dependency messages also spell out
  when a prerequisite is awaiting human review or an answer.
  The host uses the same structured-input
  validation as task launch to identify queued tasks whose completed prerequisite
  outputs do not satisfy their declared input schema.

**Acceptance:** a user can resolve or deliberately defer every attention item
without searching the board; a task cannot disappear from attention until its
underlying question, review, handoff, failure, interruption or due-date condition
is actually resolved.

### P2 — Make the agent team legible

- Provide a compact roster with stable avatar, display name, configured role,
  execution type, current task count and live state. Name the active task beside
  each running agent and link each agent to its assigned tasks and recent handoffs.
  The compact state now includes Drafts and Complete counts, so owners with saved
  work but no running or waiting task are not presented as unassigned.
  Owner cards now preview up to four directly openable assigned tasks, ranked
  with human-attention items first, then lifecycle state and recent update.
  Waiting-for-answer rows offer Answer; review rows expose the saved result summary,
  Request changes for built-in sessions, and Approve result. A state-filter
  disclosure and per-owner filter shortcuts reach the complete task set.
  Paused, failed and interrupted built-in sessions also offer an explicit model
  recovery suggestion. The proposed follow-up remains editable and is sent only
  after user acceptance and the normal run approval; suggestion generation has
  no tools and does not resume a task by itself.
  Focus stays on workload filters and per-agent controls when live updates
  rebuild their lists; outgoing routes use stable message IDs and open the
  recipient task focused on its Kanban card or Flow node.
  The roster header explicitly labels running and attention totals as task
  counts, not active subagent counts or agent capacity.
- Distinguish workspace-default, named built-in and external CLI identities;
  never infer a reporting hierarchy from names. Show configured hierarchy only
  if it exists in the source configuration. External CLI display names add a
  six-character stable identity suffix to the executable basename so same-named tools
  remain distinguishable without revealing paths.
- Summarize provider-reported model calls, tokens and elapsed time by task owner when usage data exists. Label unreported or unavailable values explicitly and never turn task counts or token counts into cost or capacity estimates.
- Add workload views that distinguish running, queued/scheduled, paused for a
  human, review and finished work. Do not describe task counts as capacity
  unless estimates and a capacity model are present.
- Keep team planning reviewable and editable: rationale, ownership, stages,
  dependencies, human review gates and draft-only save are visible before any
  run. The planner can load a user-selected Markdown or text specification into
  its editable goal field; the selected content is bounded to 20,000 characters
  and still requires explicit planning and review before draft tasks are saved.
  In task editing and team-plan review, replace the Ctrl/Command-dependent
  multi-select with descriptive role checkboxes; leaving all unchecked
  continues to mean all enabled roles, and stale selected roles remain removable.

**Acceptance:** every task and handoff has an unambiguous owner/sender/recipient;
the roster shows configured descriptions and saved-task counts without implying
capacity or inventing a reporting hierarchy; editing an assignment updates
identity and workload immediately; proposed team
plans cannot launch work before explicit review, draft save and run approval.

### P3 — Give agents a shared, governed board interface

- Define a versioned task tool contract for list/search/read, draft creation,
  bounded task updates, comments/handoffs and status requests. The first native
  slice now provides receipt-backed `task_board_list`, `task_board_read` and
  conflict-checked `task_board_draft` and proposer-scoped `task_board_update`
  for the current workspace, plus attributed `task_board_comment` discussion
  entries. Comments are secret-redacted, revision-checked, idempotent for external
  MCP clients, stored separately from the acceptance-based inbox, visible in the
  task discussion and board reads, and do not start a task or inject content into
  a run. Board list summaries expose the latest comment's attributed preview and
  total, and tool guidance prompts agents to inspect the discussion before
  acting. List search covers title, goal, status, owner, labels, latest message,
  comments and pending handoff text. Board reads include bounded downstream
  task links and the five latest attempt outcomes, with explicit counts when
  results are truncated so agents can plan without mistaking partial history for a complete one.
  List and read responses identify handoff-eligible recipients and explain blocked
  recipients such as full inboxes or paused external CLI tasks; the MCP workspace
  label now follows the identity-scoped board. Plan-mode tasks stay read-only; drafts remain
  human-reviewable. `request_task_status` now creates an attributed inbox request for a
  queued, paused or failed task; explicit human acceptance and a later explicit run
  are required. Fleet and Kanban distinguish status-request attention from handoffs.
  The agent roster now separates running, queued/scheduled, paused-for-human, other
  paused, review, attention and completed counts. The header now keeps common task,
  team, review, navigation and chat actions visible while grouping interchange and
  evidence actions under a keyboard-accessible More tools disclosure. The board
  host now accepts an external agent identity for draft creation and proposer-scoped
  updates. A local `stdio` MCP adapter now provisions named identities with
  separate private credentials, scopes each credential to one open filesystem
  workspace, and exposes board list/read/draft/update plus attributed task handoffs through
  the VS Code host. Handoffs target eligible tasks on the same board, remain
  pending until human acceptance, and require a durable idempotency key. Configure and revoke commands are available. The MCP client never reads
  or writes the board file directly. External draft writes recheck board
  revision inside the serialized write queue; stale competing edits fail
  visibly and refresh the board.
  Task review now exposes saved verification check statuses,
  reasons, capture times and receipt IDs, linked to run-attempt IDs so reports from
  earlier attempts are labeled as older; freshness caveats remain explicit. Task
  details also retain the 20 most recent attempt outcomes and captured model/agent
  and worktree-base metadata, including interruption, detached-CLI reconciliation,
  and human approval/change-request decisions linked to the reviewed attempt. Task
  details and Kanban cards distinguish unintegrated, merged-with-commit, and closed
  with-branch-kept states from agent completion and human approval. The visual-flow
  export describes itself as task-design-only and the export notice enumerates the
  run, review, evidence, inbox, session and integration state it excludes.
  Kanban keeps the owner, lifecycle, outcome, attention and integration state in
  the card scan path, with attempt history, verification detail and dependency links
  in an accessible collapsed disclosure. Each historical attempt now shows its
  agent avatar and resolved display name, with explicit unavailable and external
  CLI identities when a named built-in profile cannot be resolved.
  Fleet now shows attributed handoff and status-request excerpts with accept-for-next-run
  and dismiss actions that write to the correct workspace board without starting work;
  the highest-priority inbox excerpt stays visible while additional messages are grouped
  under a keyboard-accessible disclosure. Fleet attention sorting prioritizes agent
  questions, uncertain handoffs, status requests, handoffs, result reviews, failures
  and overdue tasks in that order. Fleet cards also distinguish worktrees ready to
  integrate, merged (with a short commit when present), and closed with the branch
  kept, matching the project board without exposing local worktree paths.
- The board exposes `/` to focus task search, `N` to open Quick task, and Escape
  to close the quick-task panel; shortcuts avoid text-entry fields and preserve
  the existing Ctrl+Tab worktree/project switch.
- Active Kanban search and narrowing filters are shown as individually removable
  chips, with empty-result copy that includes the search query. This makes it
  possible to recover a crowded filter stack one choice at a time; clearing
  priority or due-date chips also synchronizes the visible selects with results.
  Clearing a chip returns keyboard focus to the next remaining chip or to search
  when the last filter is removed.
  Saved agent and label filters whose values disappear are retained as
  `Unavailable · ID/label` and yield an explicit empty result instead of silently
  broadening the view. Delegation-role filter chips name the role when enabled
  and identify it as disabled or unavailable when its configuration is stale.
  The browser and narrow-panel presentation still need qualification.
- Kanban now exposes a named board region, named lane groups and task cards
  named by their visible titles. Screen-reader behavior still needs direct
  qualification.
- Status lanes expose concise descriptions for draft, queued/scheduled, running,
  review, completed and attention states. The descriptions preserve the queue
  start and approval gates and distinguish a completed run from integration;
  direct assistive-technology behavior remains unverified.
- The horizontally scrolling board is focusable; Left/Right Arrow moves one
  lane and Home/End reaches either edge when the board region itself has focus.
  The first task card is the only additional Tab stop. Up/Down moves within its
  lane, Left/Right moves to the nearest task in an adjacent non-empty lane, and
  Enter opens the focused task without starting work. This keyboard path still
  needs direct editor verification.
- Cards needing human action display the same prioritized attention reason as
  Fleet, making the required next decision visible in the project board scan.
  Visual density and live consistency still need verification.
- Pending Kanban handoffs and status requests identify the human decision and
  state that acceptance does not start the recipient task. Uncertain delivery
  asks the user to confirm before retrying and preserves the later run-approval
  gate.
- Review cards with verification reports show a compact pass/fail count and
  whether it belongs to the latest attempt before the reviewer opens the card;
  detailed receipts remain in task details. Report status is labeled as reported,
  not treated as independent proof. Stale, missing and unavailable checks are
  named in the visible summary instead of being omitted from the pass/fail count.
- Failed, interrupted and cancelled cards surface a distinct latest-attempt
  summary when it adds information beyond the last-message field; the full
  attempt history remains in the collapsed details.
- The Kanban result-approval action states how many dependent tasks become
  eligible and makes clear that approval does not start them; the same guidance
  is exposed to assistive technology.
- The review feedback action explains that feedback is recorded as a
  changes-requested decision and that continuing the saved session still waits
  for normal run approval.
- Contextual card-opening actions use accessible names that match their visible
  labels, including handoff and status-request review.
- Worktree integration labels include the branch name for ready and closed
  worktrees and the recorded short commit for merged work, without exposing local
  paths.
- Cards distinguish an active human result review from a configured review gate
  on work that has not completed; completed and cancelled tasks no longer imply
  that a reviewer is currently waiting.
- Built-in multi-agent Kanban and Fleet cards show stable avatars for configured
  delegated roles as well as the primary owner and human reviewer; Fleet resolves
  role names against each project's own configuration, and disabled saved roles
  remain visible as unavailable. The Kanban owner row and role stack can wrap in
  narrow cards so the identity labels do not force horizontal overflow. This
  source behavior still needs live configuration and responsive-layout
  qualification.
- The Agent team disclosure has a separate delegation-role roster with stable
  avatars, enabled state and task-configuration counts; it explicitly avoids
  presenting these counts as active subagent execution.
- Each role can open an exact saved-task filter. It composes with other board
  filters, appears as a removable chip, persists across webview reloads, and is
  supported by named and portable saved views.
- Applying that role filter announces the task count and focuses its clear chip,
  preserving a direct keyboard path after the roster rerenders.
- Board search also matches delegated-role names and IDs, with the search
  affordance documenting that scope.
- Flow multi-selection now has a **Queue selected drafts** action. It accepts
  only active draft tasks, validates the selected IDs and task dataflow, and
  saves the whole selection in one board update. Queueing starts no agent;
  starting the queue and approving each run remain separate human actions.
  The action disables during active task, setup, planning, fan-out or canvas-save
  work, matching the host guard. It still needs installed-editor and shared-store
  conflict qualification.
- Team-plan task cards can opt into delegation, choose explicit roles or all
  enabled roles, and preview role avatars before draft save. Host validation
  rechecks the workspace role catalog; plans still save drafts only.
- If workspace role settings change while a plan is open, role choices refresh
  in place without discarding other plan edits; stale selected roles remain
  visible and must be removed or replaced before saving.
- Delegation controls explain multi-select keys, empty-selection behavior, and
  run approval. Plan-wide role counts omit disabled roles.
- Keep the native agent tool catalog and external MCP adapter on the same
  validated host methods and workspace board. Task handoffs now use attributed
  inbox messages, eligible recipients, durable idempotency and human acceptance.
- Task comments retain author identity and timestamps, are append-only (there are
  no edit or delete operations), and are retained without automatic pruning up
  to the 20-comment limit. At the limit, new comments are rejected. The Kanban
  discussion shows the latest five by default and exposes older comments through
  an explicit history disclosure; board reads provide the recent five.
- Bind every write to an agent identity and task/session; emit an auditable
  receipt; use idempotency keys for retries; return conflict information when a
  task changed since it was read.
- Allow safe reads and draft proposals within scope. Require explicit human
  approval for queue/run, permission changes, worktree setup, merge/adoption,
  external data transfer and destructive actions. External tools must not write
  the board file directly or bypass host validation.
- Document transport, authentication, workspace selection, tool schemas,
  failure recovery and supported clients. Keep the extension fully usable with
  MCP disconnected.

**Acceptance:** independently qualify a supported MCP client reading a board,
submitting a draft and leaving a pending handoff; verify unauthorized, stale
and malformed writes fail closed; verify same-key/same-payload retries return
the same durable receipt while key reuse with another payload is rejected;
verify a handoff requires human acceptance and no tool call starts an agent or
bypasses existing run approval. Source implements the local adapter,
returns attributed receipts, persists an append-only per-identity journal, and
requires idempotency keys for external writes. Uncertain outcomes fail closed
and require board inspection. The local stdio adapter now supports handshake-era clients through `2025-11-25` and the stateless `2026-07-28` era using `server/discover`, per-request protocol metadata, typed results and server identity metadata. Independent-client, security and cross-platform qualification remain open.

### P4 — Improve execution review and operational confidence

- Keep each attempt's task, session, worktree, branch/base commit, verification
  receipts, bounded output and review decision linked in one timeline. Kanban
  now surfaces the latest bounded attempt summary in its collapsed details, even
  after the task leaves the review state. Run history now shows each attempt’s
  saved session reference and elapsed time, opens a saved attempt session for
  inspection without resuming work, and links an attempt to its retained
  verification receipt when the receipt identifies that attempt.
- Make diff review and integration state easy to understand; distinguish agent
  completion, review approval, merge, close-without-merge and unknown state.
- Add usage/cost budgets only when providers return trustworthy pricing/usage
  metadata. Keep reported tokens, estimated cost and hard enforced limits
  distinct; never call missing estimates zero.
- Measure first-task time, attention-resolution time, task recovery after reload,
  and cross-project board latency on representative small and large workspaces.

**Acceptance:** task history reconstructs what ran, under which permissions,
what changed, what checks reported, who approved it and whether its branch was
integrated; unsupported or missing evidence is shown as unknown.

## Current status and next work

- **Source implemented:** many P0 capabilities are present, including local
  Kanban/Flow, avatars, workload summaries, attention filters, team planning,
  handoffs, saved views, worktrees, review and queue controls.
  Team-plan previews show a stage strip with ready-together work separated from
  tasks that wait for prerequisites, label each editable task with its stage, and
  show task ownership by stable agent ID with avatar chips and human review gate
  counts. Unavailable saved owners stay visible until the user chooses a valid
  replacement or the workspace default.
  These summaries update when assignments, prerequisites or review choices change.
  Missing task titles or instructions are flagged inline and focused before the
  draft save is submitted; saving announces that drafts are being added and no
  agent starts.
- **Implemented in source; still unqualified:** Quick task opens on the outcome field, suggests a title as the user writes, validates required fields in outcome-first order, and keeps owner, saved-template and provider choices collapsed as optional setup; saving still creates only an editable draft. Closing returns focus to the opener, saving or choosing a template moves focus to the task title, and reopening an already visible quick-task form preserves its contents. Saved task templates are available from the quick-task panel as editable drafts; configured external CLI executables receive distinct ownership/filter/avatar identities across Kanban, handoffs and Fleet; agent-proposed tasks retain proposer attribution and support conflict-checked edits while still drafts; receipt-backed shared-board read/draft/update tools are available to opted-in built-in tasks; consistent attention
  classification and reason labels, reduced agent-lane noise, outcome-derived
  task titles, clearer busy-state explanation, consistent Fleet/Kanban owner
  names/avatar keys, and a collapsed Agent team roster with task-state counts,
  per-agent incoming handoff/status-request counts, outgoing lifecycle totals and the three most recent sender-task → recipient-task message routes. Outgoing history is aggregated across open project boards by the recorded sender workspace identity plus agent key, including messages persisted on a different recipient board; same-named agents in separate projects stay distinct and project display-name changes do not discard history. Routes name the destination project when it differs from the current workspace. New messages retain a bounded project display name without exposing filesystem paths. Workspace-default identity labels are consistent across Kanban, Fleet and message attribution; team-plan and task-editor assignment controls preserve unavailable saved agent IDs instead of silently assigning the workspace default.
  Recent sent-message routes now display stable avatars for both sender and
  recipient, with accessible labels naming both identities, task titles,
  message type and delivery state. Human-authored routes also create a
  dedicated “You” roster identity with the human avatar, rather than hiding the
  human participant from the team map. Each route now includes a two-line,
  secret-redacted message preview so the user can recognize the request before
  opening its recipient task, plus a relative send time and an accessible full
  timestamp.
  Inbox records retain bounded sender display names and stable identity keys so
  cross-project avatars do not fall back to a generic CLI identity.
  Kanban and task-detail inbox attribution now also shows the sender project
  when it differs from the current project, avoiding ambiguous repeated task
  titles while keeping filesystem paths private.
  The Agent team disclosure is a team map grouped by observed execution type,
  with a switch between task-owner identities and configured delegation roles;
  role assignments remain distinct from runtime owners, and no reporting
  hierarchy is inferred. Role cards offer board-consistent state filters while
  retaining the role scope. Owner cards expose up to four directly openable
  assigned tasks, ranked by human attention and lifecycle state, plus a filter
  for the complete assignment set; state-specific shortcuts are grouped under
  a disclosure to keep each card compact.
  Fleet gives uncertain handoff and status-request delivery its own attention
  reason and explains that an accepted message may already have reached the agent;
  confirming retries it on the next explicit run without starting the task now.
  Fleet and the project
  inbox use matching retry confirmation language, including the normal run-approval
  requirement.
  Fleet inbox decisions now report the host's saved, cancelled or failed outcome
  in an inline live status, and re-enable the card actions after cancellation or
  errors so the user can make a new decision.
  Failed and interrupted Fleet cards now make recovery guidance session-aware:
  built-in tasks with a saved session point to resuming after run approval, while
  other failed or interrupted tasks point to a fresh queued retry after inspection.
  Kanban labels the fresh-retry action "Queue fresh retry" and explains that a
  separate queue start and the normal run approval are still required.
  Suggested next-step drafts now retain their source task and agent attribution,
  remain dependent on that source task, and use a word-safe title while preserving
  the complete suggestion as the task goal. Kanban and Fleet keep the saved
  proposer name and stable avatar after task reassignment or source removal,
  identify the item as a follow-up, and show the queue-review reminder only while
  it remains a draft.
  Fleet's scope summary now expands to name unreadable project boards and up to
  ten projects beyond the 50-board scan cap, and explains that task omissions
  are lower-ranked entries beyond the 500-task display cap.
  Agent messaging catalogs identify each eligible task by owner, state and project,
  omit cross-project duplicate IDs that cannot be safely resolved, and exclude
  paused external CLIs that cannot accept another run.
  Fleet also preserves bounded scroll position across webview reloads and gives
  distinct state-specific caught-up, filter-mismatch, empty-workspace and
  unavailable-board messages; changing its status or agent filter starts at the
  top of the results.
  Kanban's collapsed advanced-filter control now identifies the active
  saved view or agent grouping, and its result count announces shown versus
  total tasks to assistive technology. Primary status filter options also show
  live counts so users can see the contents of a view before selecting it.
  The saved-view selector now shows each view's count against current tasks,
  explains how to save the current combination, and has an explicit empty-state
  label when no views have been saved. Saved views also appear as one-click
  chips above the board, with active state and focus preserved through rerender.
  Selecting a view fills its name into the editor; the action says Save or Update
  according to whether that name already exists, making replacement explicit.
  The board template also has a single
  launch-status notice element, so its live status is not duplicated in the DOM.
  Kanban search now covers follow-up source tasks, stable proposer and owner
  identities, worktree branch/base/merge identifiers, and collaboration message
  participants, project names, kinds, statuses, stable agent keys, sender task
  IDs and text; its accessible description exposes that search scope.
  The agent roster now labels workspace default, built-in Coding Agent,
  external CLI, unavailable saved identity and historical sender separately;
  each label is included in its accessible name and styled beneath the avatar.
  Agent task filtering is now a separate explicit action, and each recent
  outgoing handoff/status-request route opens its recipient task in the named
  open project while retaining a Fleet return target.
  Kanban search, Fleet search, Quick task and Switch worktree show their `/`,
  `F`, `N` and `Ctrl+Tab` shortcuts beside the controls, so common keyboard
  paths are discoverable without opening help or relying on hover tooltips.
  The Run task button exposes the platform-specific Ctrl/Command+Enter shortcut;
  it invokes the usual run-approval flow and ignores text-entry focus. The task
  approval boundary is unchanged.
  The task editor keeps title, outcome, assignment and core planning fields
  visible while Skills and context, Permissions and orchestration, typed data
  schemas and trackiX issue metadata sit in focused disclosures. Optional
  sections start collapsed and reopen automatically for tasks already using
  those settings. Worktree setup/teardown also use a configured-task-aware
  disclosure. The
  external CLI configuration panel appears only for that executor and opens on
  selection, keeping process details out of the default built-in task flow.
  Fleet's primary action now follows the top-ranked attention reason (including
  a distinct interrupted-run inspection action), and question cards use one
  direct answer action instead of duplicate open/answer buttons. Agent roster
  cards show a compact task-derived state beside each stable avatar, with
  accessible full state and workload counts; the cue does not imply provider
  health or estimated capacity.
  Every Fleet task navigation, including direct question-answer actions, now
  stores a project-scoped return target. Returning restores the exact card when
  visible, or clears conflicting filters to reveal and focus it; unavailable
  targets receive explicit status feedback.
  Cards whose attention comes from an inbox message label their primary action
  Review message, Review request or Review handoff, matching the highest-ranked
  reason. Opening it focuses the task card with its attributed inbox excerpt and
  accept/dismiss controls; decision controls remain directly available on Fleet.
  The Fleet overdue action opens the owning task and focuses its due-date field
  so the advertised next step is immediately editable.
  Fleet's Review result action opens and focuses a Kanban disclosure containing
  the saved result summary; the summary is collapsed by default to keep ordinary
  cards compact, and a missing summary prompts the user to inspect run receipts.
  In Flow it stays in the dependency view and focuses that view's matching saved
  result disclosure instead of switching layouts.
  Kanban review cards now use one clearly labeled Review result editor action;
  the former Open task and Review buttons duplicated the same editor route.
  Approve result, Request changes and Review diff remain separate decisions or
  inspection actions.
  Fleet cards also provide a direct Open discussion action. It switches to the
  task's project, opens its Kanban discussion and focuses the composer; if the
  user is in Flow or active Kanban filters hide that task, Fleet navigation
  switches to Kanban and clears narrowing filters only as needed to reveal and
  focus the discussion.
  Kanban's Collaborate menu also has an Add comment shortcut that opens the
  card discussion and focuses its composer, with clear feedback when task work
  temporarily prevents posting.
  After a comment saves and the board refreshes, the discussion reopens and
  keyboard focus returns to its composer so the user can continue the thread.
  The composer shows live UTF-8 byte use and prevents oversized comments; host
  writes reject content beyond the 2000-byte limit instead of silently cutting
  it off. Ctrl+Enter (or Command+Enter on macOS) submits while Enter keeps its
  usual newline behavior; the comment shortcut is isolated from the task-run
  shortcut, which also ignores text-editing controls. External MCP validation
  applies the same byte limit.
  Kanban cards with discussion activity show a comment-count badge beside
  status and priority; activating it opens the thread and focuses the composer.
  After a Fleet inbox decision refreshes the list, keyboard focus stays on the
  task card when it remains visible, or moves to the result announcement when
  the task leaves the current filter. Failed inbox decisions focus the error
  announcement; rejected comments return focus to the composer for correction.
  Fleet navigation across projects is gated during active work, including
  detached and parallel runs, environment setup, launch preparation, team
  planning and pending canvas saves, while opening tasks and discussions in the
  already loaded project remains available. Fleet navigation and the project
  picker use the same host-published busy state and explain the active blocker.
  The host guard covers parallel built-in/CLI runs, setup/teardown, queue work,
  fan-out and pending canvas saves; selecting the active project does not reload
  its board.
  Question-answer, inbox decisions and task-changing actions remain gated.
  Same-project Fleet and outgoing-route navigation reuses the loaded board
  instead of forcing a reload; selecting the current project does not trigger an
  unnecessary reload.
  Kanban relation links and Agent team task previews now bring the destination
  into view and focus its card or Flow node; Kanban filters clear only when they
  would otherwise hide the selected destination.
  Returning to a Fleet task now clears status, agent, search and saved-view
  narrowing when needed to reveal the target, then focuses it.
- **Implemented in source; still unqualified:** Fleet now searches task title, outcome, project, owner, role, labels, issue key, attention text and recent collaboration messages. Its query persists across webview reloads, search and agent filters show a result count and empty state, filter counts remain independent of query narrowing, Clear Fleet filters resets status, agent and search together, and F focuses Fleet search while / focuses Kanban search.
- **Implemented in source; still unqualified:** Fleet saves up to 12 named filter/agent/search views in webview state, displays one-click view chips with live matching counts, supports explicit update/delete actions, and imports/exports portable JSON definitions without task data or filesystem paths, with secret-like text redacted. Agent filters map by project and display name; unmatched identities are reported and skipped.
- **Implemented in source; still unqualified:** Agent roster cards aggregate provider-reported model calls, tokens and tracked time across saved tasks. Missing values stay unavailable; the summary does not estimate cost or capacity.
- **Partially qualified:** `node codingagentlib/vscode/test/multiplexer-browser.cjs`
  now loads the exact `MultiplexerViewProvider.html()` output with the production
  multiplexer client and stylesheet. Chromium covers task editing, Fleet attention
  navigation, Flow operations, 390 px layout and a quick-task save with filters
  active and the Backlog lane collapsed; the new draft is revealed, the lane is
  expanded and keyboard focus lands on its card. The harness adapts only VS Code's
  resource URLs and CSP wrapper for standalone Chromium. This is webview evidence,
  not installed-editor qualification.
- **Not yet qualified:** complete first-use and multi-agent journeys, interactive
  installed-editor behavior for the updated UI, direct assistive-technology
  review, cross-platform layout, and large-board performance in a live editor.
  Installed-editor testing exposed and fixed a local-board revision bug that
  rejected every edited snapshot as stale. The quick task and task settings now
  persist in the installed package, with no inference during draft creation.
  The run later stalled during the separate Build verification flow; full
  installed lifecycle qualification remains open.
- **Not yet implemented as a complete product capability:** hierarchy-aware
  org view (the current configuration has no reporting relationships); fully
  qualified external MCP support across independent clients and
  modern protocol versions; provider-backed enforced spend budgets.

Quick-task save returns keyboard focus to the created draft on the current Kanban board or Flow canvas. If Kanban filters hide the new draft, it clears the narrowing; if its lane is collapsed, it expands that lane before focusing the card.

Next execution priority is P0 browser/installed-editor qualification, followed by
P1 attention-inbox completion and P3 independent MCP client/security
qualification. A dual-era local stdio MCP adapter is implemented in source; modern stateless support still needs independent client, security and cross-platform qualification.

Installed task worker routing update: built-in task after-step change capture now uses the task-scoped worker passed through `Controller` lifecycle context. The prior base-worker lookup could not find task-session changes and halted progress after a successful edit. The 50-test multiplexer view suite and syntax checks pass. Temporary VSIX runs remain inconsistent: one reached edit but did not advance to verification, and another failed at editor debug startup. Installed end-to-end task completion remains open.

## Kanban collaboration scanability and first-use guidance — 2026-12-05

The Kanban ownership strip now sits directly below each card title, with stable-ID avatars for the task owner and selected delegated roles. Human review gates show a distinct human avatar and a short review label. The strip has an accessible party summary and remains filterable by owner. Draft-only and empty boards show a short “Save a draft → Queue it → Approve the run” guide; it disappears when work leaves draft state and returns if the board returns to drafts. This keeps the explicit run-approval boundary visible without repeating onboarding during active work.

Observed verification: `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed against production provider markup and assets, including avatar presence, accessible party attribution, card placement, draft-only guide visibility and dismissal for queued work, the existing quick-task/navigation/Flow journeys, and the 390 px layout. `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 50 tests; JavaScript syntax checks and `git diff --check` passed. A temporary VSIX containing its declared production dependencies passed all 14 installed-host checks on Linux x64 / VS Code 1.147.0, including queueing a saved Kanban draft without inference, explicit Plan/Build approvals, verified edits, Stop cancellation, restart/resume, ZIP export, dirty-buffer handling, and browser navigation after modal approval. Artifact: `/tmp/rabbithole-kanban-qual6-yavuER/rabbithole.vsix`, SHA-256 `dd27c6f8cc7b1058898eefb0634e6d5e56864f58151e0c25243d98521d4d2185`; report: `/tmp/rabbithole-kanban-report6.json`. The fixture uses a deterministic provider; live-model quality, screen-reader review, Windows/macOS, and large-board live-editor performance remain open.

## Product benchmark requirements — reviewed 2026-12-05

The goal is a focused local-first collaboration surface, not a clone of each benchmark. Keep the existing saved board and explicit run-approval contract.

- **Human and agent authorship (Hypertask):** Every task change, comment, handoff, run attempt and result should preserve a stable party identity; MCP clients should be able to read tasks and post bounded progress/results with that identity. Draft creation and task writes must stay distinct from starting execution. Current board comments, handoffs, task authorship, and `Needs you` Fleet cover much of this; cross-client MCP semantics and receipts remain unqualified. Reference: [Hypertask's MCP comparison](https://hypertask.ai/blog/best-kanban-tool-for-mcp/) and [MCP guide](https://help.hypertask.ai/help/docs-mcp-overview).
- **Low-noise triage and navigation (Linear):** Keep an attention-first inbox, saved views, keyboard-first movement, clear lifecycle/status groupings, and quick access to assigned/review work. Current Fleet and Kanban support these patterns; installed-editor keyboard and assistive-technology qualification remain open. Reference: [Linear Inbox](https://linear.app/docs/inbox), [Triage](https://linear.app/docs/triage), and [display options](https://linear.app/docs/display-options).
- **Plan, execute, review (Vibe Kanban):** Keep decomposition, isolated worktrees, parallel runs, live progress, and inspectable diffs in one path. Current team planner, Flow, worktrees, queue, and hunk review cover the foundation. The benchmark site currently states Vibe Kanban is sunsetting and community maintained; use its durable workflow ideas as evidence, not as a dependency or active product roadmap. Reference: [Vibe Kanban](https://www.vibekanban.com/).
- **Shared context (ClickUp):** Make task context, conversation, assignment, dependencies, templates, and team activity discoverable from the task. Avoid adding unrelated business-suite surfaces that dilute the code-agent workflow. Current task discussions, contracts, templates and dependency graph cover part of this; a concise activity stream and better cross-task context remain opportunities. Reference: [ClickUp](https://clickup.com/).
- **Agent team operations (Paperclip):** Keep roles, assignments, goals, task relationships and human oversight understandable as a team grows. Current role roster, team planner, ownership, prerequisites and review gates cover the working model. Reporting hierarchy, per-agent budgets and reusable agent templates are explicit gaps; budgets must report unavailable data honestly and require a durable provider/accounting source before enforcement. Reference: [Paperclip](https://paperclip.ing/).

**Near-term order:** stabilize and qualify installed task execution first; improve the human attention/review loop and actor attribution next; add a compact task activity view with comments, run attempts, verification, result and integration state; then consider hierarchy and budgets only after their data contracts exist. Keep first-use creation to outcome → draft → queue → approve, with advanced orchestration progressively disclosed.
