# automatextiX

An n8n-inspired visual workflow builder that runs locally in your browser. Build a flow from configurable nodes, connect ports, run it manually and inspect the JSON data at every step. No build or account is required for local JSON workflows. AI calls use your configured relay; optional command steps use the local suite server.

Open `webapps/automatextiX/index.html` directly, or serve the repository with `python3 -m http.server 8000` and open `/webapps/automatextiX/`. For all call types, use `python3 server/server.py`; static hosting does not provide command execution or an AI relay.

## Build a workflow

The included [customer-follow-up example](example-workflow.json) branches two items by amount, creates different welcome messages, merges the branches and logs the result. It makes no network requests.

1. Add a step from the left library, the **+ Step** toolbar action or the searchable palette (Ctrl/Command+Shift+P). Search matches step names and descriptions; use arrow keys and Enter to choose. New steps appear at the canvas center, open their configuration inspector, and stay subject to the 50-step limit and unique manual trigger. Click a node to configure its name and settings in the inspector. Click **Save step** to commit configuration changes; unsaved form edits are not executed. Invalid JSON or configurations leave the saved step intact.
2. Activate **Connect**. Click an output and then an input port (or the reverse). Keyboard users can Tab to a node or port and press Enter/Space to select it or connect the focused port; focused nodes, ports and edges have a visible outline. Ports clear automatically after a connection. Conditions have separate true and false outputs. Connections may fan out to multiple steps. Select an edge to add an optional JSON field mapping; typed item expressions shape that branch’s items, while blank mappings pass data through. Click an edge to remove it through the inspector.
3. Drag a node to position it; canvas redraws during movement are coalesced to animation frames and the final pointer position is saved on release. Shift-click or Shift+Enter to multi-select steps; drag the selection or use arrow keys to move the group. **Select all**, **Clear selection**, **Align left**, **Align top** and **Duplicate selection** help arrange related steps and reuse configured branches. Duplicating copies selected task configuration and only the connections whose endpoints are both selected; it assigns new IDs and is one Undo/Redo edit. The unique manual trigger cannot be duplicated, and the 50-step/100-connection limits still apply. Group moves and alignment are single Undo/Redo edits. Drag the background to pan, use the wheel or buttons to zoom, and Fit to frame the flow. The interactive overview minimap shows nodes, connections and the current viewport; click or drag it to navigate, or focus it and use arrow keys (Home fits the flow). **Clean up** arranges the acyclic graph from left to right without node overlap. Curved edges are visual connections; crossing-free routing is not guaranteed.
4. **Run workflow** takes a snapshot of the saved flow and executes its manual trigger. The Run button and workflow controls lock before asynchronous preflight and stay locked until setup is canceled, fails or the run finishes/stops. A run-wide five-minute deadline bounds the total time across nodes and cancels supported active operations; callers embedding the engine can set a bounded 100 ms–one-hour budget. Select a node or execution entry to inspect its input, output, timing, status and messages. Execution logs are foldable and the panel can be resized vertically. Download run saves the complete report as JSON.
5. Use Undo/redo for edits, additions, deletions, movement and imports. Ctrl/Command Z and Ctrl/Command Shift Z work outside form fields. Node deletion also removes its connections. New workflows and successful imports can be undone.

Workflows autosave locally. History and execution results last for the current page session. Export important workflows because clearing browser storage removes the saved flow. JSON export/import preserves node positions, connections and configurations. Download schema exports the [agent-readable workflow schema](workflow.schema.json), including configuration field types, defaults, enums and numeric/string bounds. Runtime validation also checks JSON data, references, limits and graph cycles. Failed imports leave the current workflow intact. If a saved workflow cannot be restored, automatextiX offers a raw-data recovery export and preserves a recovery copy before replacing the local slot. If storage cannot hold a duplicate, export the raw data first; the app then allows you to save a repaired workflow. Other failed storage writes are shown as **Not saved locally**; export the in-memory workflow before closing the page.

Agent-only workflow designs can also move between this canvas, the Coding Agent
workflow designer and the VS Code Agent Multiplexer using the version 1 JSON
format. The Coding Agent import/export bridge supports Agent task nodes only.
The multiplexer imports Agent nodes and an optional manual trigger as read-only
drafts, preserving Agent-to-Agent prerequisites; trigger payloads, field
mappings, relay model profiles and planning/tool-call limits need configuration
again. The multiplexer import retains compatible runtime tool IDs, exact
codeiX skill ID and content-hash pins, and the Agent timeout. Imported
codeiX pins remain separate from workspace skills and fail before inference if
the destination catalog cannot resolve the same revision. Prompt-relevant
default codeiX skills continue to load independently. Tool IDs are checked
against the destination runtime. Imports stay drafts with edit and command
permissions off, regardless of the source flags. Neither import path starts
execution.

### Configured agent tasks

An **AI chat call** can be configured per task with an agent name and role,
agent instructions, skill guidance, and an optional relay provider profile. The
model profile field offers IDs reported by the configured relay's `/api/health`
endpoint; selecting one pins its current profile revision. A blank profile ID
uses the relay's active profile. If the pinned profile changes, the relay rejects
the call so the task does not silently switch models. Provider credentials stay
on the relay and are never copied into workflow JSON.

Agent instructions and additional skill guidance are passed as model context. Built-in personas remain available when no saved agent profiles exist; a removed saved profile still fails before session creation. Use **Choose revision-pinned skills** to select up to 20 catalog skills. The app
stores each selected skill ID and content hash, resolves that exact revision from
the local suite catalog at run time, and fails before inference if it has changed
or is unavailable. Imported workflow and skill content is still untrusted data.
These instructions and selected skills do not provide tools or permissions. Configure actual
tools as connected workflow steps: HTTP/Web, virtual-disk read/write/list, or an
explicitly authorized allowlisted command. The AI step cannot invoke those tools
on its own. Imported workflow and skill content remains data; only an explicit
Run action starts the graph. Existing version 1 workflows use defaults for the
new AI task fields.

On a narrow screen, the inspector opens over the graph when you select a node. Use **Close inspector** or Escape to hide it. Escape also exits Connect mode and clears pending ports.

## Nodes and data

Each step consumes an array of JSON objects. A step runs once when all its predecessor steps have been considered. It receives the concatenated active items from its incoming connections; a branch with no items is skipped. Each outgoing connection receives a copy of the corresponding output array. Multiple routes can therefore produce duplicate items when later merged.

- **Manual trigger:** starts with a JSON object or array of objects. There is at most one manual trigger. Empty work-in-progress flows may be saved, but execution requires a trigger.
- **Set fields:** supplies a JSON object whose values can contain item expressions. Keep input fields merges these top-level fields into each item; disable it to replace the item's contents. Dotted JSON keys remain literal keys, not nested assignments.
- **Condition:** reads a dotted item path and routes each item to true or false. Equality compares JSON values; numeric comparisons require numbers. Contains supports strings and arrays. Exists checks for a non-null, defined value. Comparison values are JSON: use `100`, `true` or `"VIP"` as appropriate.
- **Merge:** concatenates active incoming items; it does not join objects by a key or combine matching records. Connections can optionally map each item into a new JSON object using typed `{{ item.path }}` values; blank mapping passes items through. Branch connections map independent copies.
- **HTTP request:** sends one browser request per item. Configure HTTP method, URL, JSON headers/body, timeout and bounded concurrency (1–8). Concurrency defaults to 1; when raised, results retain input order and already-started requests settle before a failed step ends the run. Results preserve input fields and add `response: {status, data}`; data is parsed as JSON when possible, otherwise text. GET omits the body; other methods send JSON. Non-2xx responses stop the run. Cookies are omitted and redirects are rejected. There are no automatic retries.
- **Delay:** pauses the current sequential run for up to 30 seconds, then forwards the items.
- **Output / log:** renders a message per item and forwards unchanged data.

Templates use `{{ item.name }}`, `{{ item.customer.email }}` or `{{ item }}`. An exact expression preserves its JSON type, so `{"amount":"{{ item.amount }}"}` keeps a numeric amount. Embedded expressions become text, such as `"Hello {{ item.name }}"`. Paths can include array indices (`item.users.0.name`). Missing paths fail with an explanation. JavaScript, arbitrary expressions and prototype access are not evaluated.

## HTTP, execution and limits

HTTP steps make real requests only when you explicitly run the flow. Browser CORS and mixed-content rules apply; an API must allow this app's origin. Serving the app is usually easier than opening it directly with the `null` file origin. There is no CORS-bypassing proxy or credential vault. Headers and other configuration fields are stored locally and included in exports; manage their contents accordingly. Before a run containing AI, Agent, HTTP or Web nodes, the app summarizes their relay/API destinations and asks you to confirm sending task prompts, item data, pinned skill content and configured request headers. URL templates may resolve differently for each input item. Review saved headers because they may contain secrets; the prompt does not reveal their values.

Stop cancels the active request or delay and prevents further steps. For command steps it also sends a local cancellation request; the command runner enforces its own timeout if the browser disappears. Already-completed external actions cannot be undone. A failed step stops the run; completed step logs remain available. The UI watchdog stops a run after five minutes. Requests time out individually (100–30,000 ms). Workflow nodes execute in dependency order. HTTP/Web item requests can opt into bounded concurrency; other node types and workflow branches remain sequential, so a delay or slow request can hold up later nodes.

Limits: 50 nodes, 100 edges, 200 items per step, 500 KB per step's input/output array, 2 MB per serialized run receipt (the active step input/output is omitted on overflow), 500 KB per HTTP response, 100 external calls per run across HTTP, Web, AI and Command steps plus Agent session setup, pinned-skill reads, model calls and tools. Costly nodes preflight their minimum call count before making requests; Agent tasks also validate all rendered prompts before starting sessions. Trigger JSON text and imported workflow files are limited to 500 KB and 1 MB respectively. Cycles and self-connections are rejected. This is not an n8n workflow-file importer and does not provide a background scheduler, public webhooks, persistent run history, an unrestricted shell node, hosted execution, credential management or exactly-once delivery. Workflows run only while this page is open.

## Verification

Run `node webapps/automatextiX/engine-test.cjs` to check execution, branching, merge, templates, cycle detection, cancellation and mocked HTTP behavior. Serve the repository on port 8000, then run `node webapps/automatextiX/browser-test.cjs` with Playwright and Chromium (`CHROMIUM_PATH` may select the browser executable).

The browser test exercises the default flow, configuration, skipped branches, history, persistence, graphical port connections, cleanup, cancellation, imports/exports and schema download. It does not contact a third-party API; HTTP request behavior is tested with controlled responses, including bounded concurrency, stable result order and fail-fast scheduling.

For workflow JSON qualification, serve the repository and run
`BASE_URL=http://127.0.0.1:8031 node webapps/automatextiX/format-browser-test.cjs`.
It imports a sample graph, edits a trigger through the inspector, exports JSON,
and reopens it to verify node IDs, connections and edited configuration. Import
validates and saves a draft; it never runs the workflow.


## Tool-specific AI chat

Discuss workflow structure, debug the selected step using run details, repair data mappings or design new branches. Proposed workflow replacements are validated for configuration, references and cycles and require review. Chat never starts a workflow; apply edits only after stopping an active run.

See the [shared AI chat guide](../../shared-ai/README.md) for relay setup, context selection, attachments, review, Undo, request/schema downloads and troubleshooting.

## AI, command and web call steps

Each call processes incoming items sequentially. AI steps can use multiple conversation rounds per item; other calls make one request per item. Every new call step has **Result field** and **Keep input fields** settings. The default preserves the input and adds a result under `ai`, `command` or `web`; an existing field with that name is replaced. Choose another simple field name to retain multiple call results. Disable Keep input fields to output only the result field. Outputs are normal workflow items that can feed Set, Condition, another call or Output / log.

| Step | Templated input | Default output field |
| --- | --- | --- |
| **AI chat call** | System message and prompt, e.g. `Summarize {{ item.description }}` | `item.ai.text`: raw answer; `item.ai.data`: parsed JSON when possible, otherwise the answer text |
| **Command line** | JSON argument array and standard input, e.g. `["process.py", "{{ item.ai.text }}"]`; stdin `{{ item }}` | `item.command.stdout`, `.stderr`, `.exitCode`, `.timedOut`, `.cancelled`, `.truncated` |
| **Web call** | URL, JSON headers and JSON body; exact item expressions preserve values such as numbers and nested objects | `item.web.status` and `item.web.data` (JSON when possible, otherwise text) |

The existing **HTTP request** remains compatible and continues to write `item.response`. Web calls use the same browser HTTP transport and CORS rules, with a configurable result field. They do not crawl or render websites, bypass CORS, or execute returned page scripts. Request method/body, timeout, concurrency and result-order behavior match HTTP request steps.

Configure the AI relay in **AI chat → Relay**. AI call steps use its current URL and the provider configured on that relay. This is a plain chat-completion call using the step's messages; it does not invoke the workflow-editing assistant or automatically modify the flow. JSON answers, including a single JSON code fence, are parsed into `.data`. Use `.text` when you need the original response. Provider credentials remain on the relay.

### Enable local commands

Command execution is **disabled by default**. Start the suite with each trusted executable explicitly allowed:

```sh
python3 server/server.py --allow-workflow-command python3 --workflow-cwd /path/to/trusted/workspace
```

Repeat `--allow-workflow-command` for additional executables. The default working directory is the repository root. The executable in a command step is literal and must match an allowed name/path. Arguments are a JSON array of strings and are templated individually; an exact numeric/object template is converted to a string/JSON argument. Do not enter `python3 script.py` in Executable: use Executable `python3` and Arguments `["script.py"]`. `&&`, pipes, redirection and command substitution are literal arguments, since the server never invokes a shell.

Each Command line node selects **Host permissions** or **Pinned Docker sandbox**. Host mode runs with the server account’s permissions. To enable Docker mode, add `--workflow-docker-image registry.example/build@sha256:<64-hex-digest>` (or `--agent-docker-image`) to the server command. The digest-pinned image must already exist locally; it is never pulled. Docker mode has no network, drops capabilities, uses a non-root identity, read-only container root, resource limits and a read-write mount of the configured workspace. Keep provider credentials and other secrets outside that workspace; the mount is not a secret scrubber. Both modes require the executable allowlist and per-run confirmation, and both pass arguments without a shell. The confirmation labels the selected execution mode and image. Imported workflows do not run automatically.

Command endpoints require the local suite origin (`localhost`, `127.0.0.1` or IPv6 loopback), a same-origin request and the suite request header. AI relay CORS permissions do not grant access to command execution. Serve automatextiX from this same local server; a separately configured remote AI relay does not become its command server.

Host commands run without a shell and inherit the server environment. Docker commands receive the explicitly supplied stdin but do not inherit host environment variables. Both have a 100–30,000 ms timeout, at most 100 arguments, 64 KB each for the combined argument bytes and stdin, and 64 KB each for stdout/stderr. The server allows two simultaneous command jobs. Stop requests cancellation; timeout, cancellation or output overflow stops the run. On POSIX the runner kills the command's process group; Windows cancellation targets the launched process. Completed external effects cannot be undone. Nonzero exit codes stop the run by default and retain captured output in the failed step report; disable **Stop on nonzero exit code** to route that result onward deliberately.

### Example data chain

1. Trigger: `{"description":"A short product idea","name":"Alex"}`.
2. AI chat call: prompt `Write a one-sentence summary: {{ item.description }}`.
3. Command line: Executable `python3`, Arguments `["process.py", "{{ item.ai.text }}"]`, stdin `{{ item }}`. Place your trusted `process.py` in the configured workspace.
4. Web call: POST to your API with body `{"name":"{{ item.name }}","processed":"{{ item.command.stdout }}"}`.
5. Output / log: `Saved: {{ item.web.data.id }}`.

All inputs, resolved call results and status/timing remain visible in the execution report and its JSON download. Configuration and schemas can be exported normally, including to the shared virtual disk. Keep credentials out of workflow headers, arguments, prompts and inputs if you do not want them stored in workflow exports or run logs.

Additional verification:

```sh
node webapps/automatextiX/contract-test.cjs
node webapps/automatextiX/ai-rounds-test.cjs
node webapps/automatextiX/task-configuration-test.cjs
node webapps/automatextiX/agent-task-test.cjs
node webapps/automatextiX/agent-task-runtime-test.cjs
node webapps/automatextiX/performance-test.cjs
node webapps/automatextiX/call-steps-test.cjs
node webapps/automatextiX/workspace-files-test.cjs
python3 -m unittest server.workflow_commands_test server.integration_test
node webapps/automatextiX/call-steps-browser-test.cjs
```

The browser test starts a temporary local server with an explicit Python allowlist, runs a controlled fixture script, mocks AI/web responses, and verifies the complete AI → command → web chain, consent, cancellation, persistence, logs and origin/allowlist rejection. It does not call a live AI provider or third-party website.

## Use files from the shared workspace

The **List workspace files**, **Read workspace file** and **Write workspace file** steps work directly with the suite's shared **Virtual disk**. They run in the browser and need neither a command allowlist nor a filesystem permission prompt. Files written by a workflow are immediately available to the other suite apps on this same origin and browser profile.

| Step | Configuration | Output (default result field) |
| --- | --- | --- |
| **List workspace files** | Folder (empty = disk root), include subfolders, optional suffix such as `.md` | One item per matching file, with `item.file.path`, `.name`, `.type`, `.size`, `.modified`, `.revision` and `.app` |
| **Read workspace file** | Templated path and encoding: `text`, `json`, `base64` | File metadata plus `item.file.content` and `.encoding` |
| **Write workspace file** | Templated destination/content, encoding, optional MIME type, replacement setting and optional expected revision | Saved-file metadata in `item.savedFile`, including its new `.revision` |

Each step supports a configurable **Result field** and **Keep input fields**, just like call steps. The existing-path dropdown copies a disk file/folder path into the inspector; click **Save step** to commit it. Templates such as `{{ item.file.path }}` let a listed file flow directly into a read step.

- **Text** reads strict UTF-8. A text write stores a string as-is, or serializes an exact object/array expression as formatted JSON text.
- **JSON** reads parsed JSON into `.content`. A write accepts an exact expression such as `{{ item.ai.data }}` or a JSON template such as `{"answer":"{{ item.ai.text }}"}`. Exact expressions inside that JSON retain their data types. Malformed JSON fails before any file is written.
- **Base64** carries binary content as standard padded base64, without a data-URL prefix. A read → base64 write round trip preserves the bytes. Use a MIME template such as `{{ item.file.type }}` to retain the original type.

The optional MIME type accepts templates. When empty it defaults to `text/plain`, `application/json` or `application/octet-stream` according to the chosen write encoding. Parent folders are created automatically. Relative paths use `/`; absolute paths, `..`, backslashes and empty segments are rejected.

### Read, adapt and write back

For a new output file, connect:

1. Trigger with `{"path":"notes/source.md"}`.
2. Read workspace file: Path `{{ item.path }}`, encoding `text`.
3. AI chat call: Prompt `Improve this Markdown: {{ item.file.content }}`.
4. Write workspace file: Path `notes/revised.md`, Content `{{ item.ai.text }}`, encoding `text`, MIME `text/markdown`.

To replace the source deliberately, use destination `{{ item.file.path }}`, enable **Allow replacement of an existing file**, and set **Expected revision** to `{{ item.file.revision }}`. The write fails if another app/tab changed or removed that file after it was read. With replacement disabled, an existing file is left intact. Leaving Expected revision empty permits an explicitly enabled replacement without a revision check.

For command processing, pass `{{ item.file.content }}` as command stdin or an argument, then save `{{ item.command.stdout }}`. A virtual path is **not an OS filesystem path** and is not mounted into the command server. Web calls can send file contents in their JSON body and save `{{ item.web.data }}` as JSON. Normal provider/network/command setup still applies to those steps.

A ready-to-import, offline example is [workspace-file-roundtrip.json](examples/workspace-file-roundtrip.json). Upload [workspace-input.json](examples/workspace-input.json) to the virtual disk root, import the workflow and run it. It reads the JSON, adds a `processed` flag and saves `results/workspace-output.json`, without AI or network calls. Remove/rename that output before rerunning, or explicitly enable replacement.

### File limits and run behavior

Workflow reads/writes support **300,000 bytes per file** so file content can fit in JSON items. The virtual disk's larger general file limit remains unchanged. The existing **500 KB total item-array limit per step** and **200 items per step** still apply: large folder batches or retaining both source content and a large AI answer can exceed these limits. Adjust the suffix/folder filter and Keep input fields settings as needed. Binary file content must use base64; no Office/document parsing is performed by the file steps themselves.

File contents become part of run inputs/outputs and downloaded reports. Passing them to AI or Web nodes sends them to the service configured for that node. Disk-only operations make no external calls.

Writes commit **per file**, not as a transaction over the whole run. A later failure or Stop does not undo files already saved; completed write receipts remain in the failed/canceled step report and the run-level `sideEffects` ledger summarizes committed writes and durable Agent sessions. Stop aborts a pending disk transaction when it has not committed. Workflow Undo changes the workflow definition, not the files it has already written. Download important backups through the virtual disk UI.

Verification: `node webapps/automatextiX/workspace-files-test.cjs` and `node webapps/automatextiX/workspace-files-browser-test.cjs` (suite served on port 8000). Tests cover JSON/binary content, real disk → mocked AI → disk, opening the generated file in textiX, recursive enumeration, path/size guards, create-only and stale-revision protection, partial write receipts and cancellation.

## Multi-round AI conversations

An **AI chat call** can now run a bounded conversation per incoming item:

- **Conversation rounds:** 1–10. Existing workflows without this setting use one round.
- **Prompt:** the first user message.
- **Follow-up prompt:** used for subsequent rounds, with all earlier user/assistant messages in the request. It supports ordinary item templates, `{{ item.iteration.round }}`, `{{ item.iteration.total }}`, `{{ item.iteration.previousText }}` and the latest result such as `{{ item.ai.text }}`. `item.iteration` exists while evaluating prompts/stop values, rather than becoming a downstream item field.
- **Previous history:** `[]` starts fresh. Use an exact template such as `{{ item.ai.history }}` to continue another AI step's conversation. Literal history is a JSON array of alternating `{ "role": "user" | "assistant", "content": "…" }` messages, ending with an assistant reply; system instructions are supplied separately by the current step.
- **Finish early:** optionally enter a result path such as `data.done` and a JSON comparison value such as `true`. The engine checks each reply's parsed result and stops when they match. A missing path does not match. This checks supplied JSON data, not independent proof that an answer is correct; the model must be prompted to return the expected field.

The final result keeps **`.text` and `.data`** and adds **`.roundsCompleted`**, **`.history`** and **`.historyDropped`** under the configured result field (`ai` by default). Downstream steps receive the final reply, not one output item per round. Run logs expose round progress and completed replies. If a later round fails or is canceled, the last completed reply stays in the step report, while dependent steps do not run.

Each input item gets a separate conversation. Runs start fresh unless history is explicitly supplied. To continue across separate runs, save `{{ item.ai.history }}` as JSON with a Write workspace file step, then read it in another run and set Previous history to `{{ item.file.content }}`. The workflow-editing sidebar chat is separate from these execution conversations.

History retains up to **80 user/assistant messages** (40 complete turns). When a new round would exceed that count, the oldest complete turns are removed; `.historyDropped` reports the number removed by this step. Seeded history is limited to 400 KB; a complete round request is limited to 500 KB, and the usual 500 KB step-output limit still applies to replies plus returned history. Prefer focused prompts over including the entire item/history twice. Every round counts toward the **100 external-call run limit**. The timeout is **per round**; the UI's five-minute total run timeout remains in force. Stop cancels the active request and prevents later rounds. Commands and web calls are not automatically repeated by an AI round; the workflow graph remains acyclic.

Example: import [iterative-ai-chat.json](examples/iterative-ai-chat.json), configure your AI relay, then Run workflow. It drafts and refines a plan for up to three rounds, optionally finishes early on `data.done: true`, and saves the final reply/history to `results/iterative-plan.json`. Each round makes a real provider request when run. The output file is create-only by default.

Additional checks: `node webapps/automatextiX/ai-rounds-test.cjs` and `node webapps/automatextiX/ai-rounds-browser-test.cjs` (server on port 8000). These verify history delivery, item isolation, follow-up templates, bounded rounds, early completion, cross-node continuation, cancellation, run limits, inspector persistence and compatibility with older single-round workflows using mocked AI responses.

## Workspace extensions

Open **Workspace** beside the virtual disk controls, or press **Ctrl+K / Cmd+K**, for searchable commands, content search and reviewed bulk replacement, named recovery points, portable workspace backups, three tool-specific AI workflow drafts, document validation/insights, and coding-agent handoff ZIPs. Restores preserve a recovery point first and reject stale or invalid changes. Files can move through either local or virtual disk.

See the [workspace tools guide](../../shared-suite/WORKSPACE.md) for this app’s native backup behavior, raw source/formula search, inspection measurements and interoperability limits. Workflow drafts never send an AI request automatically.

## Paged AI steps

AI workflow calls use the shared [paging transport](../../shared-ai/PAGING.md) in the browser. Source conversations can be read in pages and long responses are reassembled before typed results pass downstream. The AI-call transport's former 500 KB request/response guard is removed; workflow item, history, file and web-response limits still apply to their own data types. AI timeouts apply per provider call during paging, allowing batch pauses and longer overall operations. Configure **AI paging** in the suite toolbar; no incomplete output is passed to the next step.

## Tool-specific productivity actions

Open **Workspace → Tool actions** for reviewed editing helpers, JSON/Markdown/CSV inventories and a tool-specific AI review draft. Changes use native validation and save recovery before application. See the [action catalog and interchange guide](../../shared-suite/WORKSPACE.md#tool-actions-and-portable-inventories) for this app’s operations and limits.

Additional **Workspace → Tool actions** capability: Arrange acyclic workflows from left to right by their dependencies without executing steps. Review the native change preview before applying; a recovery point is saved automatically.

**Productivity extension:** Insert configurable pacing delays after HTTP/web steps without changing data mappings. Use **Workspace → Tool actions** to review and apply native changes.

**Reusable variants:** Copy non-trigger workflow steps as an inactive branch that requires explicit trigger connection. Available through **Workspace → Tool actions**, with native validation, preview and recovery.

## Project ZIP

Use **Project ZIP** in the header, or **Workspace → Recovery → Import / export project ZIP**, to save and restore the complete native project. Choose Computer or Virtual disk. Imports validate and stage a review; applying preserves the previous project in Recovery. Embedded assets are included, while separate app/relay settings and external workspace files are excluded. See the [shared ZIP guide](../../shared-suite/PROJECT-ZIP.md).

## Bounded Coding Agent tasks

The visual canvas also includes an **Agent task** node. It runs the shared Coding Agent loop through the local server, creates a durable session per input item, and lets you choose the runtime tools exposed by `/api/agent/health`. Configure a saved agent persona, relay model profile and optional revision pin, up to 20 revision-pinned catalog skills, planning-step/tool-call/time limits, and separate edit and command permissions. The Run action confirms when either write permission is enabled. The live tool list shows the server-advertised permission categories. The adapter checks the selected tool allowlist and fails closed when permission metadata is missing; the server enforces the session permissions. A waiting, incomplete or failed session stops downstream steps and records its session ID in the run receipt. Timeout and Stop send a bounded cancellation request; if the runtime does not acknowledge it, the receipt says the session state is unconfirmed and retains its ID for inspection. This workflow path requires the local coding-agent runtime and relay; it does not qualify live provider behavior.

Agent prompts, skills and workspace observations may contain private data. Remote relays must use HTTPS; HTTP is accepted only for localhost. The adapter rejects remote cleartext HTTP and relay URLs containing credentials or non-root paths before creating a durable session. Pinned skills are resolved before starting that session. Timeout, user cancellation and later task failures send a cancel request that pauses only sessions still running; canceling a completed session cannot demote its saved completion receipt. Cleanup has a 2.5-second limit so an unavailable runtime cannot hang the workflow UI.

Agent task coverage: `node webapps/automatextiX/agent-task-test.cjs` and `node webapps/automatextiX/agent-task-runtime-test.cjs` exercise graph gating and a mocked shared-loop/model/tool cycle. The browser configuration coverage is in `node webapps/automatextiX/task-configuration-browser-test.cjs` with a served suite page and Playwright/Chromium. `node webapps/automatextiX/agent-task-integration-browser-test.cjs` starts an isolated local server/runtime, mocks only `/api/chat`, and verifies an actual file read and durable-session completion.
