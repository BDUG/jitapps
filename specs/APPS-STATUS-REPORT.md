# RabbitHole VS Code UI usability update — 2026-11-29

The top bar now has a `+` button for starting a fresh session. Fresh sessions
default to enabled Edits and Commands controls; users can turn either off before
starting work. Restored sessions display their saved permissions and keep those
controls read-only for the session. Starting fresh closes auxiliary drawers.
Plan mode remains read-only.

Observed verification:

- `npm test --prefix codingagentlib/vscode`: 295 passed, 0 failed.
- `node --test codingagentlib/vscode/test/panel.test.cjs`: 29 passed, 0 failed.
- `git diff --check` for the changed feature files: passed.

The panel now shows a task-focused welcome card with four draft-only starter prompts,
keeps edit/command/multi-agent controls visible, and groups secondary actions under
an accessible menu. The composer uses clearer task wording and a labeled Send button.
Small widths switch permission controls to a full-width row, use single-column prompt
buttons and tighten composer spacing. The welcome card disappears with chat history
and returns when a session resets.

Observed verification:

- Rendered the panel at 360 px with Chromium; no horizontal overflow. The rendered preview showed welcome guidance and controls; no screenshot artifact is retained.
- `cd codingagentlib/vscode && npm test`: 277 passed, 0 failed.
- `python3 codingagentlib/scripts/check_docs_index.py`: 430 files indexed,
  matching the current source tree, 0 broken relative links.
- `node --check` for panel and extension JavaScript; focused `git diff --check`: passed.
- An installed VSIX was installed into a disposable VS Code profile, but the existing
  extension-host harness failed before UI interaction because it asserts command names
  (`attachSelection`) absent from the registered extension. No installed-editor UI
  workflow is claimed as verified.

# All-provider browser response recovery — 2026-11-29

Slow web-provider turns now report elapsed time and generation state in the panel.
After the configured timeout, the UI says the request remains active and will not be
resent; the extension continues collecting the same response until it completes or
the user cancels. This adds progress feedback without changing timeout settings.

Observed verification for slow-response handling:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs codingagentlib/vscode/test/panel.test.cjs`: 100 passed, 0 failed.
- Actual VS Code 1.147.0 editor-host run: **passed** across all ten providers and two-turn native runs; 40 submissions, 20 recovery selections and no prompt resubmissions. Slow-response progress UI was exercised by the deterministic panel/browser tests.
- `npm test --prefix codingagentlib/vscode`: **297 passed, 0 failed**.

Automatic detection now also checks new visible Answer, Code and Conversation blocks
below the submitted prompt when provider markup lacks assistant-role markers. It only
returns a candidate after strict validation against the current session, step and
response protocol. Unmatched content still opens recovery. The editor-host fixture now
uses a response above the submitted prompt to exercise a genuine recovery case.

Observed verification for this change:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs codingagentlib/vscode/test/web-response-picker.test.cjs`: 79 passed, 0 failed.
- `node --check codingagentlib/vscode/src/web-response.cjs` and `node --check codingagentlib/vscode/test/web-response-editor-host.cjs`: passed.
- Actual VS Code 1.147.0 editor-host run: **passed** across all ten providers and two turns; 40 submissions, 40 preview views for recovery selections, 20 manual selections, and zero previews for automatic replies. Recovery was exercised only for responses above the submitted prompt.

All ten registered web-provider choices now use reply snapshots that track changed
assistant nodes and retain streaming nodes after their streaming attribute is
removed. Visible assistant content is read through open shadow DOM; unchanged,
hidden, user and echoed-prompt content cannot automatically finish a new turn.
Known official Copilot/Kimi alternate origins are explicitly allowed.

VS Code supplies browser-content recovery when no usable answer is identified:
code/answer blocks, browser text selection, conversation/main/page text, full
read-only previews, explicit Use, refresh and continued automatic waiting. The
`codingagent.takeWebResponse` command can open recovery for a submitted request.
Automatic completion, Stop, page closure and disposal cancel pending selection;
late or non-snapshot selections cannot complete another request. The automatic
deadline leaves the page open for interactive recovery without resubmission. The
suite Node bridge, which has no interactive callback, retains its bounded timeout.

Observed verification after the fixes:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs codingagentlib/vscode/test/web-response-picker.test.cjs codingagentlib/vscode/test/extension.test.cjs`: **68 passed, 0 failed**.
- `npm test --prefix codingagentlib/vscode`: **265 passed, 0 failed**.
- `node scripts/verify-suite.cjs`: **166 checks, 0 failures**. Earlier failures in
  inventory signatures and two timing-dependent assertions were corrected before
  this clean run.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **51 tests, OK**.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: **1 + 6 passed, 0 failed**.
- `env -u SNAP -u SNAP_REVISION VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs CODINGAGENT_HOST_TEST_TIMEOUT_MS=90000 node codingagentlib/vscode/scripts/test-editor-host.cjs`: **passed** in VS Code **1.147.0**.
  The extension's own browser transport/selection callback and read-only preview
  provider handled automatic and unknown-layout recovery modes for ChatGPT,
  Gemini, Claude, Copilot, Grok, Meta, Mistral, DeepSeek, Kimi and Qwen: **40
  submissions, 20 previews, 20 selections**. Each two-turn native run recorded a
  successful `list_files` receipt and completed.
- `node scripts/verify-configmanager.cjs`: inventory **183 sources** and **29
  tests, OK** after reviewing the manifest, ephemeral previews and disposable
  editor-host fixture. No new persisted setting, secret namespace or archive path.
- `python3 codingagentlib/scripts/check_docs_index.py`: **430 files indexed,
  matching inventory count, 0 broken relative links**.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: exit **0**.
- `./node_modules/.bin/vsce ls` in `codingagentlib/vscode`: exit **0**; includes
  `src/web-browser.cjs`, `src/web-response.cjs`, `src/web-response-picker.cjs`
  and `src/extension.cjs` in the package file list.
- Installed runtime/modules and README under
  `/home/dirk/.vscode/extensions/bdug.rabbithole-0.30.0` match the tested sources;
  its command manifest was updated while preserving VS Code installation metadata.
  Original files were backed up under `/tmp/rabbithole-web-response-backup-pby9sfte`.
  **Developer: Reload Window** is required to load the update.

Qualification: browser and actual editor-host tests use local provider pages and
real Chromium/QuickPick/native execution. They do not prove signed-in inference or
current production DOM compatibility for every live provider/account. No live
account credentials were exported and no provider prompt was retried by recovery.

# Web-provider reply collection fix — 2026-11-29

ChatGPT assistant-turn containers now supply answer text without heading/toolbar
labels. Detached consent-frame locators no longer abort a request while its
provider page remains open. Submission remains single-shot.

Observed verification:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs`: 36 passed, 0 failed,
  including assistant-turn JSON extraction and detached consent-frame regression.
- `node scripts/verify-suite.cjs`: 165 checks, 0 failures.

# Web-provider result capture and browser recovery — 2026-11-29

The VS Code web-provider transport reports the response scan count in the panel
once per second. If the provider tab or browser closes after submission, the
extension reports each recovery attempt, reopens the provider conversation up to
three times, and continues checking it without resending the prompt. The response
picker is reopened after page recovery when review mode is enabled. If sign-in is
needed in a newly opened browser window, the status continues to show that the
existing request remains under review. Automatic collection also accepts a fresh,
schema-valid answer from a provider-origin frame when it has no copy of the user
prompt. Frame content joins the pre-submit baseline; unchanged responses and
cross-origin frames remain excluded.

Observed verification (local fixture pages; no provider sign-in):

- `node --test --test-name-pattern='closing the request page recovers|closed provider page|closed browser window|status reports response scan' codingagentlib/vscode/test/web-browser.test.cjs codingagentlib/vscode/test/panel.test.cjs`: 4 passed, 0 failed.
- `node scripts/verify-web-provider-browser.cjs`: passed through the real Python/Node bridge with local provider fixtures, two automatic browser turns and run completion.
- `node --check` for `codingagentlib/vscode/src/web-browser.cjs` and `codingagentlib/vscode/media/panel.js`: passed.
- A response-review race was fixed: the picker now waits until the Send/Enter interaction finishes before it reads result candidates. The single-shot submission state is still set before interaction, so an ambiguous close never resends the prompt.
- Focused provider-frame capture/privacy, stale-frame content, and reordered-answer cases: 4 passed, 0 failed.
- `npm test --prefix codingagentlib/vscode`: 317 passed, 0 failed.
- `env -u SNAP -u SNAP_REVISION VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs CODINGAGENT_HOST_TEST_TIMEOUT_MS=90000 node codingagentlib/vscode/scripts/test-editor-host.cjs`: passed in VS Code 1.147.0 using local fixture pages; two submissions, one reviewed response, zero text-editor previews.
- `python3 codingagentlib/scripts/check_docs_index.py`: 433 existing nonignored SDK files indexed, inventory matched, 0 broken links.
- `./node_modules/.bin/vsce ls` in `codingagentlib/vscode`: exit 0; the package file list includes `media/panel.js`, `src/web-browser.cjs` and `src/web-response.cjs`. Installed transport, DOM reader, panel and README match the verified sources (`cmp`, exit 0).
- Required Python SDK/server unittest command: 51 tests, OK.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: 7 passed across the two targets.
- Installed transport at `/home/dirk/.vscode/extensions/bdug.rabbithole-0.30.0/src/web-browser.cjs`
  matches the source (`cmp`, exit 0). A VS Code window reload is required.

Browser checks use local fixtures; live ChatGPT and the user's running editor
handoff were not verified.

# Web-provider all-visible-element response scan — 2026-11-30

When provider-specific selectors, assistant-turn extraction and prompt-relative
checks do not find the response, automatic capture now scans every visible
element in the provider page and same-origin provider frames, including open
shadow roots. It accepts only a complete response for the active session and
step, rejects objects already present in the pre-submit scan, and ranks
below-prompt results over above-prompt matches. The scan excludes hidden nodes,
user-message containers and editable inputs. Collection stays bounded by text,
candidate and aggregate-size limits.

Observed verification (local provider fixtures; no provider sign-in):

- `node --check` for `codingagentlib/vscode/src/web-response.cjs` and `codingagentlib/vscode/src/web-browser.cjs`: passed.
- Focused scanner, stale-response, frame, and ranking checks: 5 passed, 0 failed.
- `npm test --prefix codingagentlib/vscode`: 319 passed, 0 failed.
- `env -u SNAP -u SNAP_REVISION VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs CODINGAGENT_HOST_TEST_TIMEOUT_MS=90000 node codingagentlib/vscode/scripts/test-editor-host.cjs`: passed in VS Code 1.147.0; two fixture submissions, one picker use, zero response editor opens, and no sign-in.
- The editor-host fixture covers host flow and preview suppression; all-visible DOM capture is covered by local browser fixtures, not live provider websites.

# Login-only window before first web-provider request — 2026-11-29

Each new chat session/provider context opens a login-only page and waits for the
user to close it before entering or sending the pending prompt in a fresh page.
Cookies remain in that temporary context; later turns skip the login window.
Login remains bounded by the request timeout and Stop cancels without submission.

Observed verification:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs`: 33 passed, 0 failed,
  including empty login composer, retained cookies, later-turn reuse and login cancellation.
- `node scripts/verify-web-provider-browser.cjs`: exit 0; local suite UI → Python
  HTTP → Node bridge → Chromium fixtures completed two model turns.
- `node scripts/verify-suite.cjs`: 165 checks, 0 failures.
- `python3 codingagentlib/scripts/check_docs_index.py`: 426 indexed files, 0 broken relative links.
- Python SDK/server repository gate: 51 tests in 48.144s, OK.
- Rust repository gate (`core`, `beyond_react`): 7 passed, 0 failed.
- Focused `git diff --check`: exit 0.

These are local fixture results; live provider authentication was not exercised.

# Automatic web-provider browser lifecycle — 2026-11-29

Removed the extension host's sign-in choice and continuation pages. Requests open
provider pages directly, submit when an editable prompt is available, read the
finished reply, and close the request page on success, failure or cancellation.
Temporary chat/provider contexts retain cookies between turns. A disconnected
browser is relaunched automatically. Provider-required login and challenges remain
external prerequisites; this does not establish unattended access to every site.

Observed verification:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs`: 6 passed, 0 failed;
  local Chromium fixtures require no chooser-click helper and verify cookie
  retention, page closure, browser relaunch, cancellation and timeout behavior.
- Combined web-browser, web-models and extension tests: 14 passed, 0 failed.
- `node scripts/verify-suite.cjs`: 162 checks, 0 failures.
- Python SDK/server repository gate: 51 tests, OK.
- Rust repository gate (`core`, `beyond_react`): 7 passed, 0 failed.
- `python3 codingagentlib/scripts/check_docs_index.py`: 425 files, 0 broken links.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: exit 0.

Live provider sites and an installed VS Code session were not exercised.

# Concise suite coding-agent protocol guide — 2026-11-29

Added `codingagentlib/SUITEAGENT.md`: request/reply fields, execution loop,
observations, task dependencies, permissions, revision guards, failure recovery,
completion evidence and protocol distinctions. Linked it from the SDK HOWTO,
source index and coding-agent book. Runtime behavior is unchanged.

Observed documentation verification:

- Executed all four JSON examples against a real Python `Agent` in a temporary
  workspace; normalized identity, observation fields/hash and terminal result match.
- Executed the exact embedded Python example without a live model: completed.
- Checked guide/book relative links: all resolve.
- `python3 codingagentlib/scripts/check_docs_index.py`: 425 indexed files,
  matching inventory count, 0 broken relative links.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: exit 0.

No live-model, browser-rendering or additional runtime regression result is claimed
for this documentation-only change.

# Automatic random web-provider selection — 2026-11-29

When multiple `codingagent.webProvider` entries are enabled, RabbitHole chooses
one uniformly at random at each run/resume without opening a provider picker.
Duplicate IDs do not add weight. The selected provider stays active for that run.
A single provider is used directly; an empty list keeps the configured API/relay
transport. Explicit purpose overrides remain independent. The existing list schema
and configuration archive representation are unchanged.

Observed verification:

- `node --test codingagentlib/vscode/test/web-models.test.cjs codingagentlib/vscode/test/extension.test.cjs`:
  8 passed, 0 failed; deterministic random samples cover selection boundaries,
  duplicate IDs, empty/single/legacy lists and invalid samples.
- `python3 codingagentlib/scripts/check_docs_index.py`: 424 indexed files,
  matching inventory count, 0 broken relative links.
- `./configmanager.sh refresh-inventory`: 181 sources reviewed/checked.
- `node scripts/verify-suite.cjs --report /tmp/random-web-suite-report.json`: 162 checks, 0 failures.
- `cd codingagentlib/vscode && npm test`: 200 passed, 0 failed.
- `node scripts/verify-configmanager.cjs`: 29 tests passed.
- Contract generation check and focused `git diff --check`: exit 0.
- VSIX packaging: 233 files, 5.3 MB; inspected the archive to confirm the random
  selector and run wiring are included in `/tmp/rabbithole-web-browser.vsix`.

# Automatic VS Code web-provider execution — 2026-11-29

RabbitHole now uses a visible Playwright-controlled Chrome/Edge/Chromium browser
for web model turns: submit the full request, wait for a new assistant response,
and pass it through the existing agent parser and permission checks. Sign-in and
site challenges stay with the user. Per-provider browser contexts are temporary;
no profile, cookie export, setting or SecretStorage namespace is added. The suite
app's standalone browser dialog remains manual. Provider DOM adapters have not
been qualified against signed-in live accounts.

Observed verification:

- `node scripts/verify-suite.cjs --report /tmp/web-provider-suite-report-final.json`: 162 checks, 0 failures.
- `cd codingagentlib/vscode && npm test`: 200 tests passed, 0 failed (final run).
- Browser-fixture tests: 5 passed, including submission, completed reply capture,
  cancellation, missing-browser setup and timeout without request retry.
- Repository Python SDK/server gate: 51 tests passed.
- Repository Rust core/beyond_react gate: 7 tests passed.
- `node scripts/verify-configmanager.cjs`: 29 tests passed.
- `./configmanager.sh check-inventory`: 181 sources checked.
- `python3 codingagentlib/scripts/check_docs_index.py`: 424 files indexed,
  matching inventory count, 0 broken relative links.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: exit 0.
- `cd codingagentlib/vscode && npx vsce package --out /tmp/rabbithole-web-browser.vsix`:
  packaged 233 files, 5.3 MB, including the browser transport and runtime dependencies.

The first suite run found stale configuration signatures after the provider
changes; these were reviewed and refreshed. Browser fixtures also exposed a
stream-completion race; the transport now rechecks reply text after inspecting
streaming controls. Final browser and extension tests above include that fix.
No installed-editor or live-provider browser execution is claimed.

# TLAL OS Suite · Apps, Server & SDKs Status Report

## Multiple enabled VS Code web providers — 2026-11-29

`codingagent.webProvider` is now an array of unique predefined provider IDs.
Settings supports adding multiple entries; primary Configure Model Provider uses
checkboxes. Each run/resume chooses one enabled provider when multiple are
available; a single entry needs no picker, and an empty list uses the underlying
provider settings. Legacy strings remain readable. Cancellation stops preparation;
requests are not broadcast. Role-specific overrides remain independent.
Relay launchers reset the selection to an empty list. Existing manifest-driven
configuration export/restore preserves arrays; reviewed the changed persistence
owners before refreshing the inventory.

Observed verification:

- Focused web-provider/configuration tests: 13 passed.
- `node scripts/verify-suite.cjs`: 162 checks, 0 failures.
- `npm test` in `codingagentlib/vscode`: 195 tests passed. After the primary wizard gained its dedicated multi-provider entry, `node --test codingagentlib/vscode/test/extension.test.cjs` additionally passed its host test, including saving two checked providers.
- `PYTHONPATH=scripts python3 -m unittest scripts.test_localrelayinference scripts.test_configrabbithole`: 20 tests passed.
- `./configmanager.sh check-inventory`: 181 sources checked.
- Linux x64 VSIX packaging and installation succeeded; installed-package assertions verified the array schema, ten predefined IDs and chooser helper. Running editor reload, visual Settings interaction and live provider exchanges were not observed.

## Removed VS Code Model Hosting view — 2026-11-29

Removed the Model Hosting activity-bar container, webview, command, activation
hooks, server-URL setting, UI assets and dedicated UI tests. The suite server's
`/relay/` hosting page and server model lifecycle/routing remain available.
Provider setup and the web-provider dropdown remain in RabbitHole. Relay launchers
now clear `webProvider` instead of writing the removed server-URL setting.
Reviewed removed persistence owners and launcher writes before refreshing the
configuration inventory; existing server archive paths remain covered.

Observed verification:

- `npm test` in `codingagentlib/vscode`: 194 tests passed.
- `node scripts/verify-suite.cjs`: 162 checks, 0 failures.
- `PYTHONPATH=scripts python3 -m unittest scripts.test_localrelayinference scripts.test_configrabbithole`: 20 tests passed. An earlier invocation without the required scripts import path failed to import the configuration test module.
- `./configmanager.sh check-inventory`: 181 sources checked.
- `npm run package -- --target linux-x64`: succeeded, 56-file VSIX. Initial packaging overlapped native tests and hit ETXTBSY; packaging succeeded after they finished.
- VSIX installation reported success; installed-package assertions confirmed the hosting view, command and module are absent. Reloading the running editor and visual inspection were not performed.
- `git diff --check`: passed.

## VS Code predefined web-provider Settings dropdown — 2026-11-29

Added machine-scoped `codingagent.webProvider`, with Disabled and the ten existing
web-chat providers. A selected provider resolves the primary transport, URL,
model ID and text input without separate Settings edits. Disabled uses the
underlying provider fields; the primary setup wizard synchronizes the selector.
Role-specific settings and manual request/reply import remain available.
The manifest-discovered configuration archive bridge covers this setting; its
capture/restore regression uses disposable editor state. Reviewed the two changed
persistence sources before refreshing their inventory signatures.

Observed verification:

- `node --test codingagentlib/vscode/test/configmanager.test.cjs codingagentlib/vscode/test/web-models.test.cjs`: 12 tests passed.
- `node scripts/verify-configmanager.cjs`: 29 tests passed; inventory checked 183 sources.
- `npm test` in `codingagentlib/vscode`: 200 tests passed.
- `node scripts/verify-suite.cjs`: 162 checks, 0 failures after inventory refresh; initial run had only the unrefreshed inventory failure.
- Required Python SDK/server unittest command: 51 tests passed.
- Required Rust core/beyond_react gate: 7 tests passed.
- `npm run package -- --target linux-x64` in `codingagentlib/vscode`: succeeded, 59-file VSIX.
- `code --install-extension .../rabbithole-linux-x64-0.30.0.vsix --force`: reported successful installation. VS Code reload and visual Settings interaction were not observed; live provider exchanges were not tested.

## Interactive context, output and thread selection — 2026-11-29

Startup now prompts for total context, output tokens and CPU threads, in order.
Each explicit CLI value skips its corresponding prompt. Enter/EOF and
noninteractive startup retain bounded CPU defaults (256 total, 64 output,
4 threads). Output is bounded by selected context and the model maximum;
threads accept 1..128. Invalid interactive values retry before settings change.
Existing catalogue fields, the child RAYON_NUM_THREADS environment and the private
launch report carry the choices; existing archive coverage was reviewed and its
source signature refreshed.

Observed: `python3 -m unittest scripts.test_localrelayinference server.model_hosting_test`: **22 tests, OK**.
The interactive test uses a synthetic native host and temporary HOME/configuration,
verifies selected input/output limits in the report and confirms the child host
received the selected thread count. Other checks cover invalid output/thread
entries, explicit CLI prompt bypass and EOF defaults. No real model benchmark
was repeated for this prompt-only extension.
`node scripts/verify-suite.cjs`: **162 checks, 0 failures**, including configuration
inventory verification. `git diff --check`: passed.

## CPU latency startup preset — 2026-11-29

Changed launcher Enter/EOF/noninteractive suggestions to 256 total context tokens
(192 input + 64 output), 4 Rayon threads and a 120-second request timeout. The
262144-token model maximum and explicit input/context/output/thread/timeout
overrides remain available. Explicit larger output without context reserves 192
input tokens and grows the suggestion. Console/docs offer 128 total / 32 output /
60-second timeout as a smaller starting point. These are small-prompt presets:
oversized editor/tool envelopes are rejected, never silently truncated. Request
timeout is not a successful completion guarantee. Existing running services were
not reconfigured or restarted. Reviewed/refreshed the configuration inventory;
existing catalogue/report/editor persistence mappings cover the changed defaults.

Live provider measurements on this machine: Intel Core Ultra 9 185H, 22 logical
CPUs, about 30 GiB RAM (14 GiB available before benchmarking). Used the pinned
Lighter source revision 713be12816b52ee65d399148151d6a7d8ede8d94 and
LiquidAI/LFM3-1.7B revision 1da06bec6a819da10b54c67e5c90972b46d81871, CPU,
4 Rayon threads, cached weights, isolated owned host and temporary configuration.
An existing independent model process was active during measurement; this is
interactive-machine evidence, not an idle-machine benchmark. HTTP requests went
directly to the protected provider with deterministic sampling and a counting
prompt, not through the editor. Loading took 4.76 seconds; requests completed:

- 30 prompt + 32 completion tokens: **27.39 seconds**.
- 126 prompt + 32 completion tokens: **59.68 seconds**.
- 192 prompt + 64 completion tokens (the suggested 256-token workload):
  **103.17 seconds**, in a second isolated host; cached loading took 5.01 seconds.

All three responses reached their requested output limit (`finish_reason: length`).
These measurements support a conservative starting point, not a promise for
other prompts, concurrency, thermal conditions or full editor turns.

Observed regression check: `python3 -m unittest scripts.test_localrelayinference server.model_hosting_test`: **19 tests, OK**.
`node scripts/verify-suite.cjs`: **162 checks, 0 failures**, including configuration
inventory verification. `git diff --check`: passed.

## Local inference startup context and model logs — 2026-11-29

Interactive startup displays the pinned 262144-token input-plus-output maximum
and accepts a custom total context. Enter/EOF keeps the maximum; explicit
`--context-tokens` or `--max-input-tokens` skips the prompt. Noninteractive runs
retain the maximum by default. Chosen input/output limits use existing catalogue
fields and the private launch report. Configuration coverage was reviewed and
source fingerprints refreshed; no new persistence path or credential was added.

Startup announces download/cache preparation, loading and readiness, and forwards
bounded native startup logs with hosted/Hugging Face tokens redacted and control
characters removed from console output. Download percentages/separate phases
depend on native host output; the launcher does not infer them from readiness.

Observed: `python3 -m unittest scripts.test_localrelayinference server.model_hosting_test`
ran **19 tests, OK**, using a synthetic host. Tests cover context defaults, invalid
interactive values, a custom total context recorded as input/output limits, and
startup log forwarding/redaction. No real model download or inference was run.
`node scripts/verify-suite.cjs`: **162 checks, 0 failures**, including configuration
inventory verification. `git diff --check`: passed.

## Local inference console status — 2026-11-29

The local launcher forwards relay inference summaries to its terminal. Each chat
prints a request ID, byte/message counts, waiting status every 15 seconds, and
completion/failure with elapsed time. Prompt contents and credentials are omitted;
waiting is provider-request status, not measured token progress. Configuration
owners and persistence coverage are unchanged; reviewed and refreshed the two
source signatures in the configuration inventory.

Observed checks:

- `python3 -m unittest scripts.test_localrelayinference`: **10 tests, OK**, including console success/failure assertions with a synthetic model host.
- `python3 -m unittest server.relay_errors_test`: **2 tests, OK**.
- `node scripts/verify-configmanager.cjs`: **182 sources checked; 23 tests, OK**.

- `node scripts/verify-suite.cjs`: **162 checks, 0 failures** after inventory review/refresh.
- `git diff --check`: passed.

No real LFM3 inference was run for this logging change.

## RabbitHole local model context rejection — 2026-11-28

Reproduced the saved greeting session in a disposable workspace without submitting
any tool action. Its model envelope contained 5209 system-message characters and
45775 user-message characters. The live relay returned HTTP 502 wrapping upstream
HTTP 400; opt-in provider diagnostics identified `prompt is empty after tokenization
or exceeds max_input_tokens`. The active host limit was 8192 tokens.

Raised the launcher default and current owned model input limit to 261632 (the
pinned model’s 262144-token window minus 512 output tokens), restarted
the model through Model Hosting and verified the effective editor routing revision
through the private configure bridge. Existing configuration owners, archive paths
and schemas remain unchanged; reviewed and refreshed the inventory fingerprint.
RabbitHole now classifies wrapped upstream HTTP statuses, skips retries for HTTP
400, and includes HTTP status in sanitized recovery titles. Packaged and installed
`/tmp/rabbithole-context-fix.vsix`; installed provider files match source.

Observed checks:

- Extension unit gate: **198 tests passed**, including **9 provider tests**.
- `python3 -m unittest scripts.test_localrelayinference`: **9 tests, OK**.
- `node scripts/verify-suite.cjs`: **162 checks, 0 failures**.
- Repository Python SDK/server gate: **51 tests, OK**.
- Rust core/beyond_react gate: **1 + 6 tests passed**.
- `node scripts/verify-configmanager.cjs`: **182 sources checked; 22 tests, OK**.
- Configuration inventory check, generated-contract check and `git diff --check`: passed.

The larger live editor-envelope inference check exceeded its 240-second client
budget after the 32768-token host accepted it for processing. No action was
submitted. This does not establish full editor task success or full-window
memory/latency qualification. The later maximum-context change uses the pinned
model config (`max_position_embeddings: 262144`) and Lighter’s combined prompt
plus output capacity check. The launcher computes input capacity from the output
reservation and rejects explicit totals above the model window.

Final context-bound checks: `python3 -m unittest scripts.test_localrelayinference
server.model_hosting_test server.model_routing_test`: **21 tests, OK**.
Final configuration verification: **182 sources checked; 23 tests, OK**.
Restarted the owned launcher with the maximum context reservation; live startup
inference returned nonempty text and the effective editor routing revision matched.

## Local relay connection safeguards — 2026-11-28

Launcher now verifies `/api/chat` before adapting editor settings, restores prior
routes on failed inference preflight, and requires `--no-vscode` with `--once`
to avoid saving an endpoint that immediately stops. Persistence review: existing
report/config paths and backup coverage remain sufficient; source fingerprint refreshed.

Observed checks:

- `python3 -m unittest scripts.test_localrelayinference`: **9 tests, OK**.
- `node scripts/verify-configmanager.cjs`: **182 sources checked; 22 tests, OK**.
- `python3 -m unittest server.model_hosting_test server.model_routing_test`: **10 tests, OK**.
- `git diff --check`: passed.

These checks use synthetic model hosts. The reported immediate failure in the
user's running RabbitHole instance and real LFM3 inference were not reproduced.

## Local relay and LFM3 launcher — 2026-11-28

Implemented executable `localrelayinference.sh`, the Python launcher and
[the complete operator guide with six actual VS Code screenshots](../LOCALRELAYINFERENCE.md).
It asks about backup, then asks for the ZIP filename after yes; requested backups
run through `configmanager.sh` before settings change. It starts an owned loopback
relay and pinned native CPU LFM3, activates Default/text routes after readiness,
verifies 14 effective RabbitHole settings, preserves keys/tool permissions and
stops owned processes on interruption/failure. The configure bridge avoids
SecretStorage export when no backup was requested. Optional headless mode is explicit.
The private launch report is included in configuration backup discovery, including
custom provider paths. Reviewed persistence owners; maintained inventory now
contains **182 source/declaration fingerprints**.

| Executed check | Directly observed result |
| --- | --- |
| `node scripts/verify-suite.cjs --report /tmp/localrelay-suite-report.json` | **162 checks, 0 failures**; includes configuration inventory/archive/launcher checks |
| Required Python SDK/server/desktop unittest command from `AGENTS.md` | **51 tests, OK** |
| Required Rust `core` / `beyond_react` gate | **7 passed, 0 failed** |
| `node --test codingagentlib/vscode/test/*.test.cjs` | **195 passed, 0 failed**, including configure-without-secret-access coverage |
| `node scripts/verify-configmanager.cjs` | **182 fingerprints; 20 tests, OK** (13 archive + 7 launcher); filenames/prompts, backup-before-change, route/settings merge, occupied port, failed-load route retention and owned cleanup |
| `python3 -m unittest scripts.test_localrelayinference server.model_hosting_test server.model_routing_test` | **17 tests, OK**; synthetic health hosts, no inference claim |
| `python3 -m unittest server.model_hosting_test` after timeout assertions | **5 tests, OK**, includes timeout argv/default and rejected bounds |
| Actual VS Code development-extension fixture with `localrelay-editor-host.cjs`, Playwright CDP and supplied pinned native binary | **7 checks passed** in VS Code **1.147.0**: interactive named backup, pre-change ZIP, real relay/LFM3 inference, effective settings, unchanged permissions, owned shutdown, actual renderer screenshot line coverage |
| Packaged `/tmp/rabbithole-localrelay-linux-x64.vsix`, installed into disposable editor profile; same fixture without screenshot capture | **6 checks passed**, actual response `Two plus two is **4**.`; installed VSIX files loaded through editor test-host entry point |
| SDK docs index, generated contracts, shell syntax, whitespace check and maintenance skill validator | **427 indexed SDK files, 0 broken relative links**; other checks passed |

VSIX SHA-256: `33f2b9c63d077f039dfceff8432d3bf1a47b359ca3e0790aa1aee3c3ab0f2b2c`.
Actual model revision: `1da06bec6a819da10b54c67e5c90972b46d81871`;
Lighter source: `713be12816b52ee65d399148151d6a7d8ede8d94`.
The screenshot fixture used disposable settings/keys and reused public cached
weights, with **128 input / 32 output tokens**. It explicitly omitted browser
backup; browser backup evidence is recorded separately below. Six screenshots
cover all 50 registered editor parameter names and the relay/model/launcher
configuration. Full names/line coverage are in the adjacent `evidence.json`.
No real user profile was changed by qualification. This is short-prompt CPU
inference evidence, not coding quality, GPU qualification or production throughput.
The automatic fresh-cache clone/build path was not rerun in this launcher check;
the supplied binary was built from the pinned source in the earlier hosting work.


## Configuration manager and maintenance gate — 2026-11-28

Implemented root `configmanager.sh` with `collect`/`backup`, `restore`, `inspect`,
`list`, dry run, explicit overwrite and custom scope mappings. One versioned ZIP
contains file configuration, SQLite configuration libraries, environment API keys,
HF saved login tokens, optional browser origin snapshots and RabbitHole portable
SecretStorage/settings/state. Plain ZIP is not encryption; archives and temporary
credential files use private POSIX permissions and archive creation is refused
inside served repository/workspace roots. Test runs used fixture keys only.

The browser exchange preserves typed IndexedDB and localStorage, supports a
stopped relay by temporarily serving only trusted helper assets on the original
origin, and rejects foreign callback origins/capabilities. Restore uses store
transactions/schema upgrades instead of uncancelable queued database deletion.
The editor exchange uses the actual SecretStorage API, not encrypted database
copying, and covers global/workspace/folder settings plus mementos. Existing
workspace paths inside state remain literal; inspect/review them when relocating.

[The maintenance skill](../.agents/skills/configmanager-maintenance/SKILL.md) is
required by `AGENTS.md`. The normal suite gate now runs the configuration inventory
and archive regression tests. Changed/new persistence owners and editor manifest
changes require coverage review before the fingerprint baseline is refreshed.
Current maintained fingerprint count: **180 sources/declarations**.

| Executed check | Directly observed result |
| --- | --- |
| `node scripts/verify-configmanager.cjs` | Inventory current; **13 Python tests, OK**: file/key relocation, env quoting/rebackup, SQLite/WAL, custom/relative paths, saved HF credentials excluding weights, symlink authorization/refusal, scope/traversal/tamper denial, rollback, executable modes and unreviewed-source gate denial |
| `node --test codingagentlib/vscode/test/*.test.cjs` | **194 passed, 0 failed**, including **4** configuration exchange unit checks |
| `NODE_PATH=/tmp/suitedb-browser/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node scripts/verify-configmanager-browser.cjs` | **13 checks passed** in actual isolated Chrome with shell ZIP collect/restore, stopped-relay origin helper, callback denial, localStorage API-key fixture, IDB schema/indexes, typed arrays/File/Date/Map/BigInt/special numbers, private archive/no key logs and blocked-upgrade deferred-deletion regression |
| Actual VS Code editor host | VS Code **1.147.0 Linux x64**, **7 checks passed**: real URI bridge, shell ZIP roundtrip, SecretStorage portability, old origin key discovery, global settings, workspace memento and no key logs |
| Installed final VSIX, same editor fixture | Same **7 checks passed** using exact installed extension files in a disposable profile; no real user settings or keys were exported/restored |
| Packaged extension | `/tmp/rabbithole-configmanager-linux-x64.vsix`, **59 files / 1.24 MB**, SHA-256 `0c79acfb25f499e5f9cab664e27e174250c259a1a69a74b1eb6df18d284c0bd1`; packaged module/entry point/manifest bytes matched current source |
| `node scripts/verify-suite.cjs --report /tmp/configmanager-suite.json` | **162 checks, 0 failures** |
| Required Python/server unittest command in AGENTS.md | **51 tests, OK** |
| Required portable Rust core/beyond-ReAct command in AGENTS.md | **7 passed** |
| SDK docs index and generated contracts | **426** nonignored SDK files indexed, **0** broken README links; contracts check exit 0 |
| Skill validator, Bash/JS syntax and whitespace | Skill valid; `bash -n`, relevant `node --check` and `git diff --check` exit 0 |

The editor test uses `env -u SNAP -u SNAP_REVISION`, an isolated user-data profile
and synthetic credentials. Initial editor fixture errors were corrected to use a
registered setting and avoid writing absent folder-scoped values without a
resource; the passing real and installed editor checks supersede those attempts.
Browser testing caught and fixed reused-tab fragment navigation and deferred IDB
deletion hazards. No imports execute archived scripts, `.env`, skills or workflows.

Coverage and operator commands are in [CONFIGMANAGER.md](../docs/CONFIGMANAGER.md).
Unrequested browser origins/active editor SecretStorage are explicitly reported
as not captured. Cold platform WebView files are covered by file/SQLite tests,
not by a new native Tauri GUI qualification. Cross-application restore is not a
power-loss-atomic distributed transaction; retain the ZIP and retry failed
surfaces. No live user archive, configuration mutation, new commit or push was
performed during this implementation.

## Optional Lighter hosting completed — 2026-11-28

The requested server hosting, dedicated VS Code model view, independent
text/image/audio/video/file selections and local/remote Default fallback are
implemented and qualified below. Saving never starts inference. Local process
launch requires an explicit trusted executable; stale routes, incompatible inputs
and conflicting mixed-input overrides fail clearly. Saved provider profiles can
use remote APIs or already running local compatible services; selectors identify
loopback endpoints. Managed Lighter inference is CPU text-only.

[Lighter PR #16](https://github.com/BDUG/Lighter/pull/16) is **merged**. Reviewed head
`713be12816b52ee65d399148151d6a7d8ede8d94` and upstream merge
`2e022250e35e616c96648e07e959409121ed4873` have the same verified source tree
`b2c4558992f0d3bac9eb86e3f1738f860db532ad`. The extension adds the actual native
LFM3 convolution/attention decoder, pinned Hub revisions and explicit LFM3 text
formatting. Pretrained weights and build caches were not included in the PR.

| Requirement / executed check | Directly observed evidence |
| --- | --- |
| Optional server hosting and lifecycle | `model_hosting.py`, protected management API and CLI flags; deterministic disabled/save/start/ready/failure/deadline/stop/restart/redaction tests passed |
| Default plus independent input routes | Route/HTTP tests cover local and remote fallback, each media override through a saved local endpoint, inheritance, explicit profile precedence, conflicting inputs and revision denial |
| Actual LFM3 checkpoint | `LiquidAI/LFM3-1.7B`, revision `1da06bec6a819da10b54c67e5c90972b46d81871`; actual BF16 safetensors loaded without remote Python/Jinja execution |
| Real protected suite HTTP inference | `python3 scripts/verify-lighter-hosting.py --lighter-executable /tmp/lighter-hosting-source/target/release/lighter-serve --report /tmp/model-hosting-real-relay.json`: **10 checks passed**; text-part request inherited local Default and returned `Two plus two is **4**.`; final inference call **10.277 s**, 20 prompt/8 completion tokens |
| Lighter numerical/native/server gate | `cargo test --locked --no-default-features --features server -- --test-threads=1`: **89 passed, 1 ignored** (existing public-Hub metadata network test); NumPy logits within `2e-5`, including convolution/full/sliding attention and cache transitions |
| Expanded required Python/server + hosting/media/handoff/database verification | **107 test executions, OK**; final invocation included `codingagentlib.test_memory_manager` twice (two repeated executions). Earlier unique-module invocation passed **105 tests** |
| Final focused hosting/HTTP/routing/media refresh | `python3 -m unittest server.model_hosting_test server.model_hosting_api_test server.model_routing_test server.multimodal_test`: **19 tests, OK** |
| Suite JS gate after shared app health change | `node scripts/verify-suite.cjs --report /tmp/model-hosting-final-suite.json`: **161 checks, 0 failures** |
| Full extension Node gate | `node --test codingagentlib/vscode/test/*.test.cjs`: **190 passed, 0 failed**, including late-start route application denial |
| Required Rust portable core/beyond-ReAct gate | **7 passed**; native handoff gate separately **3 passed**, including video capability |
| Dedicated view in actual Chrome | `scripts/verify-model-hosting-view.cjs`: **9 checks passed**; six selectors, independent local/remote choices, capability filter, retained drafts, no implicit launch, lifecycle controls, inert names/logs and reset; 360-pixel theme preview inspected |
| Relay management and app browser check | `scripts/verify-model-hosting-ui.cjs`: passed explicit save/start/stop, route editing, inert logs, draft preservation, API errors and route-aware app health. Local route settings no longer produce a false missing-remote-key diagnosis |
| Installed final VSIX in actual VS Code | VS Code **1.147.0 Linux x64**, **5 checks passed**: dedicated view registration, actual webview message, protected management HTTP, pinned agent settings and video capability. Synthetic management fixture; actual inference is independently verified above |
| Native worker/package | Rebuilt release worker; `/tmp/rabbithole-model-hosting-linux-x64.vsix`, **58 files / 1.24 MB**, SHA-256 `5be91081d4c321c7e5eb2c6511193914c06e2b42f2a3c539bf5c4ec25ba92516` |
| Documentation/contracts | **423** nonignored SDK files indexed, **0** broken README links; generated contracts check and focused whitespace check passed |

The actual editor-host command used `env -u SNAP -u SNAP_REVISION` and the final
VSIX in a disposable profile; normal user profiles and watcher limits were not
changed. The editor fixture was corrected to re-read VS Code configuration after
updates because configuration objects are snapshots. Earlier failed attempts
remain historical evidence, superseded by the final passing installed-artifact run.

Real inference ran on Linux x64, Intel Core Ultra 9 185H, with
`RAYON_NUM_THREADS=4`. The final release binary SHA-256 is
`34e9b820b49ce2663ba70598fe206f8c669cf2a5aa1bb3edd038122cc29ba4df`.
The NumPy fixture is a small locally generated F32 checkpoint, while the real
requests use downloaded pinned LFM3 weights. These establish execution and
integration, not broad model quality, maximum-context performance, GPU support or
local multimodal LFM3 inference. Use a capable separately hosted local service or
remote profile for non-text inputs. The server README includes the exact upstream
build commit, editor workflow and opt-in real inference command.

## SuiteDB local deployment qualification — 2026-11-28

User-confirmed scope: **local desktop/server first; HTTP JSON and MCP**. This
adds database qualification to the ongoing optional model-hosting work. Shared
remote deployment/issuer acceptance is a separate optional profile.

Closed a startup safety gap: `Database` and operator open now validate existing
table columns, primary keys and foreign keys before accepting a store. Only an
empty version-zero file is initialized; unrelated/incomplete/non-cascading files
are rejected. Initialization is atomic. Four new regressions cover unchanged
unrelated files, malformed keys, valid reopen, concurrent initialization and
rollback of a deliberately failed schema initialization.
The real editor-host fixture now checks actual loopback vector/graph operations.

| Executed check | Directly observed result |
| --- | --- |
| `python3 -m unittest codingagentlib.test_database server.database_api_test codingagentlib.test_database_asgi codingagentlib.test_database_oauth` | **31 tests, OK** |
| Required Python/server unittest command from AGENTS.md | **51 tests, OK** |
| `node scripts/verify-suite.cjs --report /tmp/suitedb-local-suite.json` | **161 checks, 0 failures**, including JS database contracts |
| `node --test codingagentlib/vscode/test/*.test.cjs` | **189 passed, 0 failed** |
| `node --test codingagentlib/vscode/test/database.test.cjs` | **2 passed**: actual native-worker HTTP vector/graph permissions and maximum-size search result |
| Required portable Rust core/beyond-ReAct gate | **7 passed** |
| `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --lib database` | **2 passed** |
| `NODE_PATH=/tmp/suitedb-browser/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node scripts/verify-database-browser.cjs --report /tmp/suitedb-local-browser.json` | **25 registered apps passed, 0 failed**; actual client/API vector, graph, edge and revision operations |
| `NODE_PATH=/tmp/suitedb-mcp-peer/node_modules node scripts/verify-database-mcp.cjs` | Official client **2.4.0**, protocol **2026-07-28**; stdio/HTTP discovery, typed list, vector/graph/edges, tool errors, write denial and metadata passed |
| `python3 scripts/verify-database-deployment.py` | **19 TLS/security checks passed** against disposable local ASGI/introspection peers |
| Real VS Code 1.147.0 Linux x64 database host | **8 checks passed**: activation, discovery, write permission, query mutation denial, actual HTTP vector ranking, traversal, edge properties and removal |
| Installed preview VSIX, same editor-host fixture | **8 checks passed** using exact installed files through the editor test-host entry point; artifact `/tmp/codingagent-model-hosting-preview-linux-x64.vsix`, SHA-256 `483807a372bc052c4227d7f918050a100db3b5ab20fba8e6d24ec44fe529acd7` |
| Optional SDK source packages in `/tmp/suitedb-local-sdk-packages` | Isolated Python imports, vector/graph/restore/schema-rejection checks passed; isolated JS package exports and scoped transport passed |

The initial editor attempt failed before activation with inherited Snap updater
inotify ENOSPC. Re-running with `env -u SNAP -u SNAP_REVISION` succeeded for both
checkout and installed artifact; no system limits or user editor were changed.

`python3 scripts/benchmark-database.py --documents 10000 --dimensions 128 --searches 20`
observed: ingest **8.327 s**; exact-search mean **547.007 ms**, p95 **760.954 ms**,
maximum **769.372 ms**; 100 writes/8 writers **1.349 s**; 10,000 edges **5.841 s**;
backup/reopen/integrity/query check **0.906 s**, retaining 10,100 documents and
10,000 edges. This is one local sample under concurrent verification load, not an
SLO. Exact cosine search and graph traversal remain bounded; the profile is a
single-node store on a private local filesystem. App-native storage is unchanged.

The installed artifact is a preview containing other ongoing work; the database
checks do not qualify model hosting or every extension workflow. Local database
setup/operations are documented in `codingagentlib/DATABASE.md`.

## Lighter LFM3 decoder implementation checkpoint — 2026-11-28

The isolated upstream branch `/tmp/lighter-hosting-source` now contains a new
`lib/native_lfm3.rs` CPU decoder and `lighter-serve` architecture dispatch. It
implements gated depthwise convolution, gated GQA, per-layer default/partial RoPE,
sliding/full attention, sandwich norms, tied embeddings, checked tensor shapes
and per-sequence prefix/cache state. Shared internal tensor helpers were exposed
within the crate; existing public Llama interfaces remain separate.

Observed: native/server library and host binary `cargo check` passed. A focused
partial-RoPE test passed, retaining unrotated tail dimensions. Earlier revision
CLI and LFM3 text-template tests also passed. These checks do **not** establish
numerical equivalence, correct full checkpoint execution, useful inference or
release readiness. A complete numerical fixture, actual pinned-weight inference,
full upstream regressions and a reviewable PR remain required. No upstream PR has
been published and no LFM3 model weights have been downloaded in this checkpoint.


## Optional model hosting checkpoint — 2026-11-28

Current goal: optional Lighter hosting, dedicated editor model selection, independent
input overrides and a local/remote default fallback. Implementation remains in
progress; the subsequent user request also adds local database qualification.

Implemented: disabled-by-default trusted executable configuration; pinned HF model
metadata inspection; explicit process start/readiness/stop/restart with bounded
redacted logs; private persistent catalogue/routes; localhost management HTTP;
default and actual-input selection with conflict/capability rejection; explicit
profile precedence and stale routing-revision checks. Dedicated VS Code sidebar
and relay settings support selection; applying routes to an idle agent preserves
explicit purpose overrides. Video stays distinct from generic files.

| Executed check | Directly observed result |
| --- | --- |
| Expanded required Python/server gate | 125 tests, OK before the final handoff-only video change |
| Focused hosting/HTTP/media plus Python handoff refresh | 24 tests, OK after video capability change |
| Full extension Node gate with rebuilt native worker | 189 passed, 0 failed |
| `node scripts/verify-suite.cjs --report /tmp/model-hosting-current-suite.json` | 161 checks, 0 failures |
| Rust portable core/beyond-ReAct | 7 passed |
| Rust native handoff | 3 passed, including explicit video capability |
| Real Chrome dedicated-view assets | 7 checks passed: CSP script execution, default plus five selectors, draft retention, no save-triggered start, controls, inert names/logs, server reset |
| Real VS Code view test | Unavailable: editor main process exited before extension activation with inotify ENOSPC; not a passing editor check |
| HF metadata inspection | `LiquidAI/LFM3-1.7B` resolved revision `1da06bec6a819da10b54c67e5c90972b46d81871`; no weights downloaded |
| Isolated Lighter checkout | Branch `codex/lfm3-local-hosting` in `/tmp/lighter-hosting-source`, based on `59998944438739ca6757e006ce49888fa08c8d21`; revision CLI test and LFM3 non-thinking text-template test each passed |
| Preview VSIX | `/tmp/codingagent-model-hosting-preview-linux-x64.vsix`, 58 files/1.24 MB; inference not qualified |
| SDK documentation/packages | 423 files indexed, 0 broken README links; generated contracts check and isolated controller package import passed |

Still required: actual native LFM3 hybrid convolution/attention decoder, numerical
and real-model inference checks, tested upstream PR, compatible local launcher
qualification, complete model-selection workflow/editor verification and final
packaging/documentation audit. Current Lighter native host is text-only; other
local input architectures are not claimed. Synthetic process/upstream fixtures
prove lifecycle/routing boundaries only, not model inference or quality.


## Manual web model providers — 2026-11-28

The coding-agent app selector and VS Code provider picker include all ten requested
web-chat destinations by default. Each turn requires reviewing/copying a request
and importing the provider reply. This is an interactive, API-key-free bridge;
autonomous consumer-site operation and live provider accounts were not qualified.
The app still requires its workspace runtime. Normal response identity/schema,
permissions and action checks remain in the agent loop.

| Executed check | Directly observed result |
| --- | --- |
| `node scripts/verify-suite.cjs` | 161 checks, 0 failures |
| `node --test codingagentlib/vscode/test/*.test.cjs` | 183 passed, 0 failed, including 5 web-model regressions |
| Required Python SDK/server unittest gate from AGENTS.md | 51 passed |
| `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react` | 1 core + 6 beyond-ReAct tests passed |
| `NODE_PATH=/tmp/tlal-web-model-browser/node_modules node scripts/verify-web-models-browser.cjs` | codeiX and graphiX: ten providers, default API option, accepted manual reply, cancellation, saved selection, zero provider HTTP calls and zero browser page errors |
| `python3 codingagentlib/scripts/check_docs_index.py` | 418 files indexed, 0 broken relative links |
| `python3 codingagentlib/scripts/generate_contracts.py --check` | Exit 0 |

Browser verification used temporary `playwright-core` and `/usr/bin/google-chrome`.
No installed-editor web flow, new VSIX package, or live external provider session
was tested. Existing unrelated checkout work was preserved.


## Native database response capacity — 2026-11-28

CG-13 reproduced a valid search being rejected by the native client's 32 MiB
response cap. The native cap is now 64 MiB, covering the documented maximum
100-hit/4096-dimensional/256 KiB-properties result while remaining bounded.
Requests/storage/model-context limits were not increased.

| Executed check | Directly observed result |
| --- | --- |
| New native Worker/service regression before fix | Failed with `Database response exceeds 32 MiB` on a valid result |
| Focused native Worker/service checks after fix | 2 passed; full result retained without truncation |
| Full extension Node gate with rebuilt release worker | **178 passed**, including 100 hits, 4096-dimensional vectors and exact 256 KiB encoded properties per document |
| `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --lib database` | **2 passed**, including rejection above 64 MiB before JSON parsing |
| Rust portable core/beyond-ReAct/judge gate | **14 passed** |
| `node scripts/verify-suite.cjs --report /tmp/database-cap-suite.json` | **161 checks, 0 failures** |
| Updated VSIX | `/tmp/codingagent-database-cap-linux-x64.vsix`, 54 files/1.23 MB; SHA-256 `9b044a689e6feaff4fc1b68e0c9c9deb679680fb01c783e36dde0e7122d50673` |
| Package boundary | Packaged worker and Controller bytes exactly matched the tested release build |
| SDK docs/contracts | 416 files indexed, 0 broken README links; generated contracts check passed |

The oversized-peer fixture initially closed with an unread request and produced
a TCP reset; it now drains the request before streaming its oversized response.
Python runtime/storage sources were unchanged in this pass; their prior 95-test
result remains historical evidence, not a newly executed Python run.


## Resumed graph API implementation — 2026-11-28

CG-12 supplies previously missing relationship inspection/removal: `edges` returns
properties with exact source/target/label filters, bounded keyset cursors and
stable tuple ordering; `unlink` removes one edge without deleting nodes, including
inside atomic batches. Python/native tools, JS methods/types, MCP and ASGI grants
are wired. Edge writes reject document `expectedRevision` instead of implying CAS.
Production deployment qualification remains pending; the resumed source audit made
additional implementation progress independently of that missing target.

| Executed check | Directly observed result |
| --- | --- |
| Full prior Python gate with graph tests | **95 tests, OK**; cursor ordering/properties, invalid bounds, unlink idempotency/rollback, Python tool and ASGI permission ceilings |
| `node scripts/verify-suite.cjs --report /tmp/graph-crud-suite.json` | **161 checks, 0 failures** |
| Extension Node gate using rebuilt release worker | **177 passed**, including actual HTTP edge-property reads, denied read-only removal and authorized unlink |
| Chrome `verify-database-browser.cjs` | **25 apps passed**, 0 failed, including edge properties and removal |
| Official MCP client 2.4.0 peer, protocol 2026-07-28 | **11 checks passed** over stdio/HTTP, now including relationship queries |
| TLS fixture / independent OAuthLib 3.2.2 peer | **19 / 10 checks passed**, now including edge queries/removal |
| Rust portable core/beyond-ReAct/judge / native/provider checks | **14 / 24 tests passed** |
| Isolated optional SDK packages | Python graph storage/query/unlink and JS graph method exports passed outside checkout |
| Updated VSIX | `/tmp/codingagent-graph-crud-linux-x64.vsix`, 54 files/1.23 MB; SHA-256 `38a4539c9075e3b1ae06fccdfcd1cb41c276c16f1fe3d6c6ebfef47c5c3833bb` |
| Installed updated VSIX host | VS Code 1.147.0 passed database discovery (including edges/unlink schemas), edit-permission and query-mutation denial; exact artifact files loaded through disposable test-host entry point |
| SDK index/contracts | 416 indexed files, 0 broken README links; generated contracts check passed |

Pages are live transactions, not a snapshot across cursor requests. Edge CAS is
not implemented or claimed; document revision guards do not apply to edges.


## Acceptance audit refresh — 2026-11-28

[The completion audit](CODING-AGENT-COMPLETION-AUDIT.md) maps the user's original
coding-agent goal and added database scope to current evidence. Production
qualification remains pending the intended public resource/issuer and workload.

| Executed check | Directly observed result |
| --- | --- |
| Full prior Python gate plus current database/OAuth/ASGI checks | **94 tests, OK**, including silent/inert stdio notifications |
| `NODE_PATH=/tmp/suitedb-mcp-peer/node_modules node scripts/verify-database-mcp.cjs` | Official `@modelcontextprotocol/client` **2.4.0**, protocol **2026-07-28**, 10 checks passed over actual stdio/HTTP |
| Installed VSIX group host | VS Code 1.147.0 passed activation, concurrent role callbacks, configured routing, native child receipts, permissions and stable parent notifications |
| Installed VSIX database host | Same artifact passed discovery, edit-permission and query-mutation denial using installed modules |
| Artifact identity | SHA-256 `1a08ac79a0d9afe3d082b00add6b90f533f41c0206edc03c82e15f6578f3a585`; temporary installation loaded via editor test-host development entry point |
| Python wheel build/install and isolated `python3 -S` execution | Vector storage, integrity and deployment imports passed outside checkout; wheel SHA-256 `8eca41b768bb1485c543dd03155795d17190a98cccbed324787f392d8d82efa8` |
| Rust portable core/beyond-ReAct/judge refresh | **14 tests passed** |

The notification regression's first run caught a misplaced test block; it was
corrected and the full Python rerun passed. The installed-artifact runner uses
`CODINGAGENT_VSCODE_CLI` to avoid an existing `VSCODE_CLI` environment variable.
No normal user editor profile was modified.


## Current implementation audit — 2026-11-27

The ledger now records eleven confirmed coding-agent integration gaps, with
CG-11 fixing editor judge configuration and the judge/provider instruction shape.
The database production-support audit also added a configured ASGI factory and
independent OAuthLib interoperability checks. Historical results below retain
their original dates/counts; they are not substitutes for this refresh.

| Executed check | Directly observed result |
| --- | --- |
| Required Python/server gate plus feature/database/ASGI/OAuth checks | 93 tests, OK |
| `node scripts/verify-suite.cjs --report /tmp/suitedb-final-audit-suite.json` | 161 checks, 0 failures |
| `node --test codingagentlib/vscode/test/extension.test.cjs` | Passed actual settings-reader/native-worker judge call, rejection and explicit-off workflow; deterministic provider, simulated VS Code API |
| `python3 scripts/verify-database-deployment.py --oauthlib` | OAuthLib 3.2.2 independently handled client-credentials issuance, TLS introspection and revocation; configured host factory, database vectors/graphs and permission denial passed (8 checks) |
| `python3 scripts/verify-database-deployment.py` | 17 TLS/security fixture checks passed |
| `python3 scripts/benchmark-database.py --documents 10000 --dimensions 128 --searches 20` | 10,000 documents ingested 5.708 s; exact search mean 387.240 ms/p95 449.800 ms/max 493.415 ms; 100 writes/8 writers 1.362 s; 10,000 graph edges 4.012 s; backup/reopen/integrity/query check 0.497 s |
| Extension full regression | 177 tests passed, 0 failures after CG-11 settings/request fix |
| Updated VSIX | `/tmp/codingagent-suitedb-judge-linux-x64.vsix`, 54 files/1.23 MB; packaged settings and instruction adaptation verified; SHA-256 `1a08ac79a0d9afe3d082b00add6b90f533f41c0206edc03c82e15f6578f3a585` |
| Optional memory package | Isolated `python3 -S` host-factory import passed |
| SDK index/contracts | 416 SDK files indexed, 0 broken README links; generated contracts check passed |

The independent peer uses OAuthLib's real protocol engine with in-memory test
persistence/validator hooks. It does not establish operation against a public
identity provider. The benchmark is one sample, not a latency SLO. Operator
checks now reject unrelated SQLite sources, and removed live stores cannot be
silently recreated by connection attempts.


## OAuth introspection refresh — 2026-11-27

Added the RFC 7662 `IntrospectionVerifier`: verified HTTPS POST, client-secret
Basic authentication, no redirects/proxy inheritance/cache, bounded JSON, strict
issuer/audience/expiry/active checks and host scope-to-namespace mapping.

| Executed check | Directly observed result |
| --- | --- |
| `python3 -m unittest codingagentlib.test_database_oauth codingagentlib.test_database_asgi` | 7 tests passed |
| Full prior Python gate with `codingagentlib.test_database_oauth` added | 91 tests, OK |
| `python3 scripts/verify-database-deployment.py` | 17 checks passed: verified TLS ASGI/database and actual RFC 7662 fixture flow, client authentication, audience/issuer/expiry/revocation denial, redirect denial, invalid client and untrusted certificate denial |
| Optional memory package builder and isolated `python3 -S` import | OAuth adapter imports outside checkout with no third-party dependencies |
| SDK source index | 415 files indexed, 0 broken README links |

The TLS issuer is a disposable protocol fixture, not a configured external
identity provider. External issuer/ingress operation and deployment-specific
load/SLO qualification remain open. The first expanded TLS-script run caught a
missing repository import path; the direct documented command now passes.


## Authenticated database boundary — 2026-11-27

Added optional `DatabaseASGI` with a host OAuth verifier, configured HTTPS resource
metadata, exact namespace grants, all-member batch authorization, read-only MCP,
request admission/body/time limits and cancellation-safe transaction accounting.
No listener is started implicitly; local apps and native worker keep their existing
loopback transport. Actual external OAuth/ingress deployment remains unqualified.

| Executed check | Directly observed result |
| --- | --- |
| `python3 -m unittest codingagentlib.test_database_asgi` | 5 tests passed: fail-closed auth, transport/origin, read/write namespace isolation, atomic denial, MCP denial, limits/timeouts and cancelled transaction slot retention |
| Full required Python/server gate plus database/feature/ASGI checks | 89 tests, OK; same prior full command with `codingagentlib.test_database_asgi` added |
| `python3 scripts/verify-database-deployment.py` | 8 TLS/ASGI smoke checks passed under installed Uvicorn 0.49.0: verified certificate, authentication, metadata, vectors, graphs, read-only and namespace denial; disposable local test identities |
| `python3 codingagentlib/scripts/package_sdk.py --out /tmp/suitedb-asgi-packages` | Built; isolated optional memory package imported ASGI/principal types using `python3 -S` |
| SDK index/contracts | 413 existing files indexed, 0 broken links; generated contracts check passed |


## Release package refresh — 2026-11-27

- VSIX: `/tmp/agent-groups-suitedb-linux-x64.vsix`, 54 files, 1.23 MB;
  SHA-256 `895b4a5949a2b8dfceb6c01b5dee3f47a1d65bf549f49256ed8c7aff9499fdb9`.
- Extracted controller and role-model imports passed from `/tmp`; canonical judge
  helper bytes matched. The extracted worker passed 10 database/group checks.
- Added real loopback HTTP provider test: two configured role models, distinct
  native child sessions and peak two active requests. No paid/live model claim.
- Full extension rerun with extracted release worker: **177 tests passed**.
- CG-10 functional acceptance is verified. Shared-server database production
  qualification remains open; local checks do not establish remote authorization,
  transport deployment or distributed availability.


## Role-group verification refresh — 2026-11-27

The earlier CG-10 open finding now has a host scheduler, isolated role callbacks,
fresh native sessions and authoritative child receipt reconciliation. Release
packaging and remaining acceptance audit are still open.

| Executed check | Observed result |
| --- | --- |
| `node codingagentlib/vscode/scripts/build-native.cjs` | Linux x64 release worker rebuilt and bundled |
| `node --test codingagentlib/vscode/test/agent-group.test.cjs` | 9 tests passed |
| All extension `test/*.test.cjs` with `GROUP_TEST_WORKER` pointing at bundled release worker | 176 tests passed, 0 failed |
| `agent-group-editor-host.cjs` through real editor runner | VS Code 1.147.0 passed concurrent role callbacks, configured routing, native child receipts, permission ceilings and stable root notifications |
| Rust `--test native --test providers` | 24 tests passed |

The initial full Node run found a DOM fixture missing `createTextNode`; the
fixture now supplies that standard browser API and the full rerun passed.


## SuiteDB refresh — 2026-11-27

Added private operator integrity/backup commands and fixed updates of existing
edges at namespace capacity. Backup tests reopen the snapshot and check vector
ranking and graph traversal. Qualification remains for trusted local deployments;
remote tenant authorization, distributed availability and ANN scale are open.

| Executed check | Observed result |
| --- | --- |
| `python3 -m unittest codingagentlib.test_database server.database_api_test` | 16 tests, OK |
| Required Python/server gate plus `test_feature_gaps`, `test_production_features`, `test_database`, `server.database_api_test` (same full command below) | 84 tests, OK |
| `node scripts/verify-suite.cjs --report /tmp/suitedb-refresh-suite.json` | 161 checks, 0 failures |
| `node codingagentlib/javascript/database-test.cjs` | transport/browser exports and wiring for 25 registered apps passed |
| `node --test codingagentlib/vscode/test/database.test.cjs` | 1 native HTTP integration test passed |
| Portable Rust `--test core --test beyond_react`, no default features | 7 tests passed |
| Rust `--lib database` | 1 database test passed |
| `scripts/verify-database-browser.cjs`, Chrome, disposable relay | 25 apps passed, 0 failed; client loading and HTTP vector/graph/revision operations |
| `database-editor-host.cjs` via actual editor-host runner | VS Code 1.147.0 activation, native discovery and permission checks passed |
| `python3 scripts/benchmark-database.py` | 1000 × 128-dimensional documents; ingest 0.524 s, 20 searches mean 35.420 ms/max 37.592 ms; 100 writes/8 writers 1.856 s; one local sample |
| SDK index/contracts | 410 files indexed, 0 broken links; generated contracts check passed |


**Coding-agent feature assessment: 2026-11-27 — implementation in progress.**
[The assessment ledger](CODING-AGENT-GAPS.md) records nine confirmed integration
and review gaps in the original pass. Later sections above record implemented
CG-10 bounded role groups and CG-11 editor judge settings. The broader goal remains active.

Implemented: Node LocalRuntime judge forwarding; standalone/VSIX judge dependency
packaging; typed native/MCP discovery; explicit Python tool-review policies and
VS Code non-terminal denial enforcement; host-configured Docker execution with
bounded capture/cancellation/cleanup; Rust portable result judging; persistent
explicit decision vetoes; and full-input judge cache/evidence validation. Reviewer
errors now fail closed by default. See [API/setup/host differences](../codingagentlib/FEATURES.md).
Existing checkout changes were retained; this is working-tree evidence.

## Current feature-gap verification

| Area | Executed command | Directly observed result |
| --- | --- | --- |
| Suite gate | `node scripts/verify-suite.cjs --report /tmp/agent-gaps-suite.json` | **161 checks, 0 failures**; includes actual LocalRuntime judge repair and judge evidence/cache regressions |
| Required Python/server gate plus feature/database checks | Exact command below | **82 tests, OK**, including fresh per-action batched gate coverage |
| Rust portable/core/judge | `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react --test result_judge` | **14 tests passed**: 6 core, 1 beyond-ReAct, 7 result-judge |
| Rust coding/provider regressions | `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --test native --test providers` | **24 tests passed**: 22 native, 2 provider |
| Extension Node checks | `node --test codingagentlib/vscode/test/*.test.cjs` | **167 tests passed**, 0 failures |
| Actual editor host | `CODINGAGENT_HOST_TEST_MODULE=feature-gaps-editor-host.cjs VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code node codingagentlib/vscode/scripts/test-editor-host.cjs` | Passed on **VS Code 1.147.0/Linux x64**: typed discovery, non-terminal host denial, repeated gate veto and no resulting native file write |
| Actual browser | `NODE_PATH=/tmp/suitedb-browser/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node scripts/verify-agent-review-browser.cjs` | **3 review workflows passed**, Chrome **151.0.7922.108**: missing-helper fail-closed, repeated decision veto and independent completion repair |
| Live opt-in sandbox | `python3 scripts/verify-agent-sandbox.py --image tlal-extension-sandbox@sha256:8dc5129dd71f20392ead4cb2d477471071d66239a00e923a577aefaaa4a28d1f` | **5 cases passed**: isolation, output limit, timeout, cancellation, cleanup; no image pull/build |
| Standalone SDK source packages | `python3 codingagentlib/scripts/package_sdk.py --out /tmp/agent-gap-packages-final` | Completed. JavaScript extensions judge callback and UI-binding imports passed with declared core peer provided locally |
| Python wheel | `python3 -m pip wheel --no-deps --no-build-isolation ./codingagentlib --wheel-dir /tmp/agent-gap-wheels-final-2` and local `pip install --no-deps --target /tmp/agent-gap-installed-final-2 ...` | Built/installed; `python3 -S` from `/tmp` with only staged paths executed a two-review repair run through the optional coding package and public policy API |
| VSIX | `npm --prefix codingagentlib/vscode run package -- --target linux-x64 --out /tmp/agent-feature-gaps-linux-x64.vsix` | Built **51-file/1.19 MB** package. Extracted controller imports from `/tmp` without checkout dependencies; bundled judge matches canonical source bytes |
| Book/docs/contracts | Executed newly authored handbook approval example; `python3 codingagentlib/scripts/check_docs_index.py`; `python3 codingagentlib/scripts/generate_contracts.py --check`; `git diff --check` | Example passed; **405 SDK files indexed**, 0 broken README links; contract/whitespace checks passed |

Exact Python command:

```sh
python3 -m unittest codingagentlib.test_feature_gaps codingagentlib.test_production_features codingagentlib.test_database server.database_api_test codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py
```

The first real-editor check failed because the new generic file denial was sent
to the terminal-only review RPC (`Missing fingerprint`). This exposed a genuine
integration mismatch; it was corrected to use the host denial audit event and the
same real-editor check then passed. Checks were not weakened.

These results do not prove live-model effectiveness, installed-user-profile VSIX
workflows, full UI/format fidelity, cross-platform behavior or complete release
qualification. Python 3.10 fallback parsing was forced in tests on the current
Python interpreter, not run on a separate 3.10 installation. Sandbox evidence is
one existing Linux image/daemon with a disposable authorized workspace; host
SIGKILL/daemon-loss cleanup and complete RQ-5 remain unqualified. The image is
never inferred from imported workflow/config data. Full workspace secret scrubbing
is a host responsibility. Earlier dated entries below retain their original scope.

---


**SuiteDB assessment: 2026-11-26.** The working tree now has a suite-owned
SQLite-backed document/vector/property-graph service, transactional batches,
revision conflicts, WAL/FULL durability, private backups, exact cosine search and
bounded graph traversal. All **25 currently registered apps** load its browser
client. Python, JavaScript/TypeScript and Rust SDKs expose clients; Python and
native Rust coding runtimes expose workspace-scoped query/write tools. Writes
require edit permission. Browser and VS Code Plan mode allow database queries
while excluding writes. The VS Code bundled release worker was rebuilt.

HTTP JSON uses the existing trusted localhost origin plus a custom request
header, loopback peer checks, 1 MiB bodies, body timeouts and eight database
request slots. `/api/database/mcp` adds a read-only stateless MCP **2026-07-28**
endpoint; explicit stdio hosting can opt into writes. Existing coding-agent MCP
routes retain their separate legacy version contract. See
[DATABASE-SPEC.md](DATABASE-SPEC.md) and [setup/operations](../codingagentlib/DATABASE.md).

## SuiteDB verification (2026-11-26)

| Area | Executed command | Directly observed result |
| --- | --- | --- |
| Suite gate | `node scripts/verify-suite.cjs --report /tmp/suitedb-suite-report.json` | **159 checks, 0 failures**, including database browser/Node exports and entry wiring for 25 registered apps |
| Python SDK/server required gate plus database tests | Exact command below | **65 tests, OK** |
| Focused storage/HTTP/MCP/runtime checks | `python3 -m unittest codingagentlib.test_database server.database_api_test` | **14 tests, OK**: reopen, crash recovery, backup/restore, permissions, namespace isolation, vector validation, revisions/ABA, concurrent updates, atomic rollback, graph cycles/cascade, HTTP origin/private files, MCP headers/read-only/stdin |
| Rust portable SDK gate | `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react` | **7 tests passed** (6 core, 1 beyond_react) |
| Rust database client | `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --lib database --test native` | **1 database test passed**; the filter selected 0 native integration tests in this invocation |
| Rust native regression | `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --test native` | **22 tests passed**, unfiltered |
| VS Code Node unit tests | `node --test codingagentlib/vscode/test/*.test.cjs` | **164 tests passed**, 0 failures |
| Packaged native worker against real HTTP database | `SUITEDB_TEST_WORKER=/tmp/suitedb-packaged-worker node --test codingagentlib/vscode/test/database.test.cjs` | **1 integration test passed**: discovery, write denial, vector ranking, graph traversal and query-mutation denial |
| Actual VS Code database host | `CODINGAGENT_HOST_TEST_MODULE=database-editor-host.cjs VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code node codingagentlib/vscode/scripts/test-editor-host.cjs` | Passed inside **VS Code 1.147.0, Linux x64**: extension activation, native database discovery, edit permission and query-mutation denial |
| Actual Chrome across live app registry | `NODE_PATH=/tmp/suitedb-browser/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node scripts/verify-database-browser.cjs --report /tmp/suitedb-browser-report.json` | **25 apps passed, 0 failed**: loaded client, HTTP document/vector/graph operations and revision conflict; disposable relay and data |
| SDK packaging | `python3 codingagentlib/scripts/package_sdk.py --out /tmp/suitedb-packages-final` | Completed; isolated `codingagentmemory` document/vector roundtrip and MCP import passed; `agent-memory` JavaScript client export/transport passed |
| VSIX | `npm --prefix codingagentlib/vscode run package -- --target linux-x64 --out /tmp/suitedb-rabbithole-linux-x64.vsix` | Built **50-file, 1.18 MB** VSIX; extracted worker matched the rebuilt release binary byte-for-byte and passed the HTTP integration test |
| Source/docs/contracts | `python3 codingagentlib/scripts/check_docs_index.py`; `python3 codingagentlib/scripts/generate_contracts.py --check`; `git diff --check` | **398 SDK files indexed**, 0 broken README links; generated contracts and whitespace checks passed |
| Local sample load | `python3 scripts/benchmark-database.py` | 1000 documents × 128 dimensions ingested in **0.337 s**; 20 exact searches averaged **55.260 ms**, maximum **73.622 ms**; 100 writes from 8 concurrent writers committed in **1.350 s** |

Exact Python gate:

```sh
python3 -m unittest codingagentlib.test_database server.database_api_test codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py
```

An additional one-off `jsonschema.Draft202012Validator` check validated generated
`DiscoverResult`, `ListToolsResult` and `CallToolResult` against the official
MCP 2026-07-28 JSON schema downloaded to `/tmp/suitedb-mcp-schema.json`; all three
matched. This is schema evidence, not independent external client interoperability.
The benchmark is one local sample, not a capacity or latency guarantee. Playwright
was initially absent; `playwright-core` was installed only under
`/tmp/suitedb-browser` for the actual Chrome check.

The broader pre-existing editor-host command
`VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code node codingagentlib/vscode/scripts/test-editor-host.cjs`
failed at its old attachment-command registration assertion before database
checks. It was not weakened; the dedicated database host test above passed.
No full browser visual/native-format fidelity, installed-user-profile VSIX run,
live model, remote multi-user authorization, distributed availability,
PostgreSQL/Bolt/Cypher/SPARQL compatibility, ANN scale or independent MCP client
interoperability is established. The qualified deployment boundary is the bounded
trusted localhost suite; remote deployment needs its own authentication, namespace
authorization, TLS and operational qualification. Existing app document formats
and older memory stores were not automatically migrated.

---


**Previous assessment: 2026-11-21.** Evidence below was collected from the working
tree based on `ebca7f2`, including uncommitted SDK and extension changes. Historical
entries further down retain their original scope and are not current gate totals.

The library and extension are suitable for controlled integration and supervised
pilots. All 24 apps passed the shared inventory/capability browser workflow;
selected native editing, recovery and format paths also passed. These checks do
not establish full feature parity, complete format fidelity or live-model quality.

## Previous verification (2026-11-21)

| Area | Executed command | Observed result |
| --- | --- | --- |
| Suite units/integration | `node scripts/verify-suite.cjs --report /tmp/improve-suite-report.json` | **156 checks, 0 failures**, now including JavaScript protocols and evaluation fixture checks |
| Python SDK/server/packaging | Exact module list below | **88 tests run, OK (3 skipped)**; skips require a reviewed Docker/browser sandbox image |
| Rust full crate | `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml` | **61 tests passed**, 0 failures |
| Rust portable core | `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react` | **5 tests passed**, 0 failures |
| Extension release worker and tests | `npm --prefix codingagentlib/vscode run verify` | **161 tests passed**, 0 failures; rebuilt release worker. Repeated `npm test` after packaging-tool updates also passed |
| Actual VS Code host | `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code npm --prefix codingagentlib/vscode run test:editor-host` | Passed on **VS Code 1.147.0, Linux x64**: activation/commands, actual editor diagnostics/selections, attachment commands, production controller/native verification and ZIP export |
| Extension panel browser | `CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/conflict-browser.cjs` | Passed inert rendering, recovery drafts, output navigation, Plan/Build drafting and stale verification checks |
| App browser readiness | `CHROMIUM_PATH=/usr/bin/google-chrome node scripts/verify-app-readiness.cjs --report /tmp/improve-app-readiness-final.json` | **8 workflows passed, 0 failures**; includes shared coverage across **all 24 apps** |
| VSIX package | `npm --prefix codingagentlib/vscode run package -- --target linux-x64` | Built **rabbithole-linux-x64-0.30.0.vsix**, 40 archive entries; verified native platform marker, worker, generated helpers and new host modules; no test/node_modules payload |
| Packaging-tool dependencies | `npm --prefix codingagentlib/vscode audit --json` | **0 vulnerabilities reported** after updating VSCE/compatible transitive dependencies and its scoped minimatch override |
| SDK documentation | `python3 codingagentlib/scripts/check_docs_index.py` | **358 existing nonignored SDK files indexed**, matching the stated inventory; 0 broken relative links |
| Generated contracts | `python3 codingagentlib/scripts/generate_contracts.py --check` | Passed |

Browser commands above resolved Playwright through
`NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules`.
The app runner owns its disposable relay configuration/workspace. It ran
`inventory-fields`, `inventory`, `capabilities`, `recovery`, and the CNCF, SVG,
rich-text and spreadsheet browser tests. Coverage includes native reviewed edits
and recovery, CNCF SVG/YAML/JSON export and actual re-import, SVG sanitization and
SVG/PNG downloads, rich-text import/export, spreadsheet XLSX round-trip and atomic
invalid-import rejection. It is not an exhaustive format compatibility matrix.

Exact Python gate:

```sh
python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers codingagentlib.test_react_protocols codingagentlib.test_runtime_tools codingagentlib.test_sdk_packages codingagentlib.test_extension_pack codingagentlib.test_docs_index server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py
```

## Fixes and improved evidence

- Composer file mentions retain `#page=N` through resolution and native session
  transport. Invalid/unavailable pages no longer silently select another page.
- Combined text-reference previews now debit every preview from their shared
  48,000-character budget and preserve Unicode pairs. Media remains separately
  bounded; omitted text is identified explicitly.
- The default suite gate now runs `javascript/protocols-test.cjs` and the new
  evaluation fixture checker. The documentation checker enforces its actual index
  section and inventory count, rather than accepting a later stray link.
- The evaluation suite now contains five tasks, including two-module CSV/Decimal
  aggregation and large-source paginated catalog search. Reference repairs and
  negative partial repairs validate the held-out checkers. Real relay/runtime
  replay passes the multi-file and paged-source cases, independent review and
  handoff cases; the deliberate test-tampering case is correctly rejected.
  **These are deterministic replay results, not model success rates.**
- Failed evaluation runs now fetch the available final native audit after
  cancellation. A simulated provider outage after two actual tool calls verifies
  that executed work is retained in failure metrics instead of reporting zero.
- The CNCF browser test now follows the actual automatic export-dialog close and
  exercises the import paths it previously only mentioned in a comment.
- The extension README reflects RabbitHole package naming and native multimodal
  input support. Duplicate status entries were removed; older evidence is retained
  below as historical.

Remaining qualification: live external provider trials, third-party MCP/A2A
interoperability, Windows/macOS runtime/editor-host checks, installed-VSIX UI and
approval-dialog automation, and Docker sandbox acceptance were not performed in
this run. Registry/Marketplace publication is not established. The actual editor
host check uses the development extension and deterministic callbacks; its scope
must not be expanded into a claim of complete end-to-end editor/provider coverage.

## Historical evidence (not current gate totals)

**Date:** 2026-11-18  
**Verification Scope:** Automated Node.js unit/model gates, Python `unittest` suites, and Rust `cargo test` (`--test core`). Browser Playwright suites (`*-browser-test.cjs`) were not executed in this environment because the `playwright` npm package is not installed locally.

## 1. Gate Summary

| Gate | Command | Result |
| --- | --- | --- |
| Suite JS Unit Gate | `node scripts/verify-suite.cjs` | **153 checks, 0 failures** |
| Coding Agent Python SDK | `python3 -m unittest codingagentlib.test_core ... test_providers` | **41 tests, OK (1 skipped)** |
| Server & Desktop Packaging | `python3 -m unittest server.agent_* server.skill_catalog_test desktop-tauri/scripts/test_prepare.py` | **87 tests, OK** |
| Rust Core SDK | `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core` | **4 passed, 0 failed** |

## 2. All 24 Apps Status

Every app has `index.html` (`lang="en"`), TLAL OS theme, `SuiteAgentAdapter`, `assets/icons/<app>.svg`, native prompt starters (`shared-ai/prompt-library-core.js`), workspace recipes (`shared-suite/workspace-recipes.js`), and unit + browser test suites.

| App | Category | Unit Test(s) in `verify-suite.cjs` | Status |
| --- | --- | --- | --- |
| `appiX` | UI / SPA Builder | `designer-test.cjs`, `project-test.cjs`, `rust-export-test.cjs` | Verified (Unit) |
| `architex` | Architecture Diagrams | `ai-test.cjs`, `chat-format-test.cjs`, `exposure-test.cjs`, `hierarchy-layout-test.cjs`, `layout-test.cjs`, `mermaid-test.cjs`, `port-model-test.cjs`, `rst-scope-test.cjs`, `validation-test.cjs` | Verified (Unit) |
| `automatextiX` | Workflow Automation | `ai-rounds-test.cjs`, `call-steps-test.cjs`, `engine-test.cjs`, `workspace-files-test.cjs` | Verified (Unit) |
| `cncfiX` | CNCF Landscape Studio | `model-test.cjs` (3/3 pass: schema, YAML round-trip, SVG) | Verified (Unit) |
| `codeiX` | Code Editor | `ai-exclusions-test.cjs`, `project-test.cjs`, `tauri-export-test.cjs` | Verified (Unit) |
| `colabriX` | Collaborative Whiteboard | `model-test.cjs` | Verified (Unit) |
| `designiX` | Graphic Design | `model-test.cjs` | Verified (Unit) |
| `formiX` | Formula Studio | `model-test.cjs` | Verified (Unit) |
| `graphiX` | Vector SVG Editor | `model-test.cjs` (SVG sanitization, bounds, scrubbing) | Verified (Unit) |
| `markiX` | Markdown & RST Editor | `model-test.cjs` | Verified (Unit) |
| `mergiX` | Compare & Merge | `model-test.cjs` | Verified (Unit) |
| `mindiX` | Mind Mapping | `model-test.cjs` | Verified (Unit) |
| `mockiX` | Wireframing & UI Mockups | `design-test.cjs`, `model-test.cjs` | Verified (Unit) |
| `photiX` | Image Editing | `model-test.cjs` | Verified (Unit) |
| `presentiX` | Presentations | `animation-test.cjs`, `project-test.cjs` | Verified (Unit) |
| `projectiX` | Project Planning | `model-test.cjs` | Verified (Unit) |
| `reportiX` | Research & Reports | `report-test.cjs` | Verified (Unit) |
| `rstiX` | RST & Requirements | `drafts-test.cjs`, `github-test.cjs`, `memory-session-test.cjs`, `model-test.cjs` | Verified (Unit) |
| `schematiX` | Schemas & Knowledge | `model-test.cjs` | Verified (Unit) |
| `sheetiX` | Spreadsheets | `fill-test.cjs`, `formulas-test.cjs`, `functions-test.cjs` | Verified (Unit) |
| `shelliX` | AI Shell | `cycle-test.cjs`, `resolutions-test.cjs` | Verified (Unit) |
| `sketchiX` | UML / SysML / GSN / Sketch | `artwork-model-test.cjs`, `gsn-test.cjs`, `model-test.cjs`, `sysml-test.cjs`, `uml-test.cjs` | Verified (Unit) |
| `textiX` | Rich Documents | `embedded-test.cjs` | Verified (Unit) |
| `vidiX` | Video & Motion | `designs-test.cjs`, `editing-test.cjs`, `model-test.cjs` | Verified (Unit) |

## 3. Coding Agent, Server & SDKs Status

- **Server (`server/server.py`)**: Hardened with `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: same-origin`, `Permissions-Policy`. All 87 server/packaging tests pass.
- **Python SDK (`codingagentlib/python/`)**: `ReactAgent`, `PythonEnvironments` (`uv` + `venv`), `ScriptLibrary` + `script_run`, `runtime_tools` / `script_tools` / `program_tools` / `script_library_tools`, `CoreAgent.async_run`, `Runtime(..., command_wrapper=...)`, `MemoryManager`, `UnifiedMemorySuite` (`StructMem`, `egGENT`, `A-MEM`, `MAGMA`, `GAM`), `decision_model`, `rememberSessions` (default `True`), and 4 provider adapters + `with_retry` + `tool_schemas` (`arguments` fallback). 56 unit/integration tests pass (`codingagentlib.test_core`, `test_beyond_react`, `test_react`, `test_memory_architectures`, `test_memory_manager`, `test_pyenv_harness`, `test_providers`, `test_runtime_tools`, `test_sdk_packages`, `server.agent_skills_test`, `server.skill_catalog_test`, `desktop-tauri/scripts/test_prepare.py`).
- **JavaScript / TypeScript SDK (`codingagentlib/javascript/`)**: `loop.js` (`decisionModel`, `agentMemory`, `script_run` evidence), `context.js` (`compressConversation`), `providers.js` + `providers.d.ts` (OpenAI, Anthropic, Gemini, Ollama, `withRetry`, `toolSchemas`, `parseProviderResponse`, `openAIToolModel`, `anthropicToolModel`, `geminiToolModel`, `toolUseToReactModel`), `local.js` + `local.d.ts` + `index.d.ts` (`LocalRuntime.coreTools`, `scriptTools`, `programTools`, `toolLibrary`). Included in the 154-check `verify-suite.cjs` gate (0 failures).
- **Rust SDK (`codingagentlib/rust/`)**: `cargo test --locked --no-default-features --test core --test beyond_react` → 5 passed, 0 failed (`core`: 4, `beyond_react`: 1); `cargo test --locked --test native` → 17 passed, 0 failed (0 warnings; includes `delete_script`, `tools::schema`, and `core_tools`/`script_tools`/`program_tools`).
- **Standalone Packaged SDKs & Docs Index (`codingagentlib/scripts/package_sdk.py`, `check_docs_index.py`)**: `generate_contracts.py --check` passed; `check_docs_index.py` verified 329 tracked files indexed with 0 broken relative links; `codingagentlib.test_sdk_packages` passed.

## 2026-11-20 — SDK file and integration HOWTO documentation

Scope: added `codingagentlib/HOWTO.md`, linked it from the library README, and
indexed all 300 source files including the new guide. This is documentation work;
no runtime API or cross-language parity changes were made.

Directly observed checks for this update:

- Local documentation check: all 300 source paths appear in the index and every local Markdown link in the HOWTO resolves.
- HOWTO generic JavaScript example: executed with its deterministic model and real registered lookup callback; returned `complete`.
- HOWTO HTML inline example: executed with the real `EmbeddedAgent` in a JavaScript VM and mocked HTTP model replies; returned `complete`. This is not a browser rendering check or a live provider call.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: passed.
- `node scripts/verify-suite.cjs`: 154 checks, 0 failures.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: 47 tests, OK.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: 4 core tests and 1 beyond-ReAct test passed. The compiler reported the existing unused `TsNode.action` field warning.
- `git diff --check`: passed for the documentation changes.

No live provider, remote MCP interoperability, browser screenshot or VSIX packaging
check was performed for this documentation update. Earlier status sections above
are historical snapshots and are not replaced by these scoped results.

## 2026-11-20 — Future SDK documentation maintenance instructions

Added the `sdk-integration-docs` repository skill and SDK Documentation Maintainer
agent profile. Root `AGENTS.md`, the four existing skills and the three existing
agent profiles now direct applicable SDK/integration work to `codingagentlib/HOWTO.md`
and require maintaining its cases, dependency boundaries and source-file index.
Agent profiles remain host guidance and do not automatically grant permissions or
start delegated agents.

Observed validation: `quick_validate.py` from the skill-creator skill passed for
all 5 repository skills; all 15 local links in root instructions, skills and agent
profiles resolved; `git diff --check` passed. This follow-up changed instructions
and profiles only; runtime gates were not repeated. The preceding HOWTO section
records the actual runtime checks performed for that documentation update.

## 2026-11-20 — Consolidated library Markdown guides

Merged the six root-level codingagentlib guides (file/integration HOWTO, portable
SDK, embedding integration, coding guide, model handoff and model collaboration)
into `codingagentlib/README.md`, and removed the standalone guide files. Rust and
VS Code retain their component READMEs. Repository links, skills and agent profiles
now point to explicit section anchors in the consolidated README.

Observed documentation checks: 613 local links resolved, all referenced merged
section anchors were present (73 explicit anchors defined), all 294 remaining
SDK source files appeared in the index, and all 42 original fenced code blocks
were preserved byte-for-byte. `git diff --check` passed. This consolidation changed
Markdown only; runtime, browser, provider and packaging checks were not repeated.
The earlier HOWTO validation entry records the executed runtime checks for the
underlying examples. The HOWTO is now a section of the library README rather than
a separate file; earlier entries above describe historical paths and counts.

## 2026-11-20 — Ignore-rule maintenance

Consolidated root ignore rules for nested dependencies, Python environments/caches,
coverage/browser reports, build outputs and conventional local relay configuration.
Environment example/sample/template files remain visible. Clarified VS Code native
worker, generated handoff copy and VSIX exclusions.

Observed validation: `git check-ignore --no-index` matched all 35 representative
generated/private paths and left all 17 representative source/template/fixture
paths visible. `git ls-files -ci --exclude-standard` returned no tracked files;
`git diff --check` passed. No runtime files changed and runtime suites were not
repeated for this ignore-rule update.

## 2026-11-20 — Capability access and field-aware inventories in all 24 apps

Implemented shared field contains/equality/empty filters, finite numeric bounds,
and stable numeric/natural sorting with missing values last. Filtered exports
include all matching rows; selection identities, stale-source checks, CSV formula
protection and AI-excluded-file guards remain in force. Wired Tool actions in
markiX, formiX, cncfiX and mockiX (23 document editors now have the panel).

Added a separate read-only shelliX command inventory that joins attempts to actual
receipts, distinguishes passed/failed/unknown outcomes, filters/sorts/pages and
exports JSON/CSV, and rejects export after the audit snapshot changes. It never
restores audit events or dispatches a command. Added native CNCF category-slot name
sorting, parser-based Markdown/RST heading inventory, hard-break/code-preserving
markup cleanup, and bounded lock-aware mockiX grid alignment.

Observed verification:

- `node scripts/verify-suite.cjs`: 154 checks, 0 failures, including expanded hub-core and capability unit checks for literal filters, finite bounds, stable identity, nonmutation, command receipt states, source preservation and bounded edits.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: 47 tests, OK.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: 5 tests passed; existing unused `TsNode.action` warning remains.
- `CHROMIUM_PATH=/usr/bin/google-chrome node shared-suite/inventory-fields-browser-test.cjs`, with Playwright resolved through the prepared runtime's `NODE_PATH`: passed across all 24 registered apps. It checks each document app's native inventory/action availability, exercises field filtering/sorting/export with deterministic inventory-provider rows, checks unchanged native documents and no unsolicited execution, and verifies native preview/Apply/recovery in the four newly wired document editors. shelliX receipt filtering/export and stale-audit protection passed with a deterministic audit snapshot.
- `shared-suite/inventory-browser-test.cjs`, with the same Chrome configuration and a private temporary server through `BASE_URL`: passed multi-page selection, full filtered export, stale-source rejection and AI-excluded-file protection.
- `shared-suite/capabilities-browser-test.cjs`, with the same Chrome/server configuration: passed native action validation/review/recovery/CSV/AI-draft checks across its 13 app pages and two sketch sub-editors, real architecture-workbook transfer into sheetiX, and safe heading-anchor handling. Updated its stale codeiX input selector and seeded the actual reportiX source fixture needed by source-dependent actions; production validation guards were not weakened.
- Desktop/mobile Chrome layout smoke checks: CNCF workspace and shell command inventory stayed within dialog width at a 390px viewport; screenshots were captured under `/tmp` and inspected. Shell inventory header/controls remain usable in the narrow layout.
- JavaScript syntax checks and `git diff --check`: passed.

This is a shared capability improvement across the suite, not an exhaustive audit
of every native feature. Live AI/provider calls, real shell command execution,
remote interoperability and a rebuilt desktop installer were not tested here.
Earlier unrelated documentation and ignore-rule changes remain in the checkout.

## 2026-11-20 — Per-app view, tool and dependency summary

Added `codingagentlib/apps.md` with one overview row and detailed section for each
of the 24 registered apps: native views/editor responsibilities, data/format paths,
platform/backend requirements, current direct app/cross-app script dependencies
and a representative workflow. It distinguishes 4 proposal-only pages, 19 pages
loading the shared coding UI, and shelliX's separate integration. It explicitly
separates descriptive editor tools from actual advertised LLM tool names and
optional services from basic local editing requirements.

Linked the map from the library README, added it to the complete SDK source index,
and updated root instructions and the app-builder/integration-docs skills to keep
it current. Observed source-level validation: all 24 sections/profile rows matched
the app registry and entry-page coding script wiring; referenced entry-page script
paths resolved; 580 local links across the changed map/README/instructions/skills
resolved; all 295 current SDK source files were indexed. Both changed skills passed
`quick_validate.py`; `git diff --check` passed. No runtime code changed, and runtime,
provider, browser or packaging checks were not repeated for this documentation.

## Two-view SDK example verification (2026-11-21)

Scope: new standalone teaching host; existing unrelated worktree changes were
present during these commands. This is not deployment or live-provider evidence.

- `cargo build --locked --manifest-path codingagentlib/rust/Cargo.toml --example two_views`: passed; existing unused `TsNode.action` warning.
- `python3 codingagentlib/examples/two-views/verify.py`: **27 integration scenarios passed**, exercising all three language hosts through HTTP, both distinct edit tools, rejected colors, clarification, foreign-origin rejection and a local mocked chat-completions provider editing both views within three SDK steps.
- `node scripts/verify-suite.cjs`: **154 checks, 0 failures**.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **47 tests, OK**.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: **4 core + 1 beyond_react tests passed**, no failures.
- Browser rendering, interactive download and live external model calls were not verified. Playwright was unavailable (`No Playwright` from module-resolution probe). The UI renders and exports public trace events after each bounded run returns.

## Extension Pack v1.2 verification (2026-11-21)

Implementation: [extension host](../codingagentlib/extension_pack/README.md),
[normative specification](EXT-SPEC.md), [requirement map](EXT-IMPLEMENTATION.md).
The Python adapter is opt-in and reuses public SDK configuration; it does not
change the host execution loop or imply JavaScript/Rust extension-pack parity.
Unrelated checkout changes were present during these checks.

- `TLAL_EXTENSION_SANDBOX_IMAGE=$(docker image inspect tlal-extension-sandbox:test --format '{{.Id}}') python3 -m unittest codingagentlib.test_extension_pack -v`: **23 tests, OK**, no skips (final run: 29.702 s). Includes host conformance with the adapter loaded/unloaded, exact approval resume, SIGKILL lease recovery, checkpoint branching, current-source/session verification gates, redaction/append-only audit, token/monetary ceilings and restart lineage, concurrent Git indexes and crash cleanup, authenticated A2A card/task state transitions, progressive skills/fresh-clone inspection/memory caps, headless UI suppression and local policy/redaction p95 <50 ms assertion.
- Real Docker image used: `sha256:8dc5129dd71f20392ead4cb2d477471071d66239a00e923a577aefaaa4a28d1f`, built with `codingagentlib/extension_pack/sandbox-image/Dockerfile` and the available reviewed development base. Runtime UID 65534, network none, no-new-privileges, dropped capabilities, read-only root/source and resource limits remained enabled.
- Real sandbox code-action benchmark: **5 sequential model calls vs. 2 consolidated calls (60% reduction)** with equal outputs. Checked non-root UID, no-new-privileges, memory ceiling, blocked external network and rejected source writes.
- Real Chromium/WebDriver flow in that container: **6 checks passed** (navigation, SVG edit, form submission, rich-text DOM, trace, export payload). Docker is the isolation boundary; Chromium's nested sandbox was disabled because the container forbids its setuid/user-namespace setup. No browser ran on the host. This supplies browser evidence for the earlier two-view example.
- `node scripts/verify-suite.cjs`: **154 checks, 0 failures**.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **47 tests, OK** (final run: 40.862 s).
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: **4 core + 1 beyond_react passed**. Existing unused `TsNode.action` warning remains.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: passed; public SDK wire contracts unchanged.
- `PYTHONPATH=. python3 codingagentlib/examples/extension_pack_demo.py`: passed. Actual MCP read, verification pause, real Git diff check and normal SDK resume reached `complete`; 13 retained checkpoints and valid audit chain.
- `python3 -m pip wheel --no-deps --no-build-isolation --wheel-dir /tmp/tlal-extension-wheel ./codingagentlib`: passed. Final wheel SHA-256 `fdde3ac5e8b184a819039d1edabe0f92d561b868f5d7cb70da9528c44af92c6f`; isolated import outside the checkout found extension version 1.2.0 and bundled policy/skill resources. **22** added extension source/document files are indexed; changed extension/spec links resolve.

Evidence boundaries: scanner commands and Reviewer/SecurityAuditor callbacks are
trusted host integrations; missing receipts block completion and are not reported
as scans having passed. The tests do not establish external OAuth-provider trust,
provider billing correctness, cloud redeployment, third-party host compatibility,
or restoration of arbitrary external side effects. Checkpoint replay restores
agent state; the host restores matching source/artifact snapshots before writes.
Local SQL/hash-chain audit protection needs a trusted remote/WORM sink against a
privileged attacker replacing the entire state database. No publishing or push
was performed.

## Agent library documentation refresh (2026-11-21)

Documentation-only refresh: HOWTO selection cases for the Python extension pack
and cross-language two-view UI; handbook lifecycle/message walkthroughs;
extension exports/defaults/hooks/troubleshooting; Rust host dependency boundary;
and detailed source-index responsibilities. Corrected the retry description to
match raised callback errors and documented explicit wiring for failed check
values. Runtime source was unchanged in this refresh.

Observed checks:

- SDK inventory comparison against existing nonignored Git files: **326 files**, complete source-index coverage.
- Relative-link check across the five edited SDK/handbook guides: **398 targets resolved**; all **4 new navigation anchors** resolved.
- `PYTHONPATH=. python3 codingagentlib/examples/extension_pack_demo.py`: passed; normal completion, 13 checkpoints, valid audit chain.
- `python3 codingagentlib/examples/two-views/verify.py`: **27 integration scenarios passed** for Python, JavaScript and Rust, deterministic and mocked-provider modes.
- Focused `git diff --check`: passed for edited tracked documentation. Full runtime/browser/live-provider gates were not rerun for this documentation-only refresh; earlier results above retain their original scope.

## SDK Parity, TypeScript Typings, HTTP MCP & Packaging Refresh (2026-11-21)

Scope: added native Rust provider adapters and tool-use normalization (`codingagentlib/rust/src/providers.rs`, `codingagentlib/rust/tests/providers.rs`), Streamable HTTP MCP transport in JavaScript (`httpMcpTransport` in `codingagentlib/javascript/mcp-transports.js`), TypeScript declaration files for the remaining `codingagentlib/javascript/` exports (`adapters.d.ts`, `beyond-react.d.ts`, `embedded.d.ts`, `extensions.d.ts`, `integration.d.ts`, `mcp-transports.d.ts`, `state-machine.d.ts`, `tool-routing.d.ts`, `tree-search.d.ts`, updated `index.d.ts`), and packaging/type-entry updates in `codingagentlib/scripts/package_sdk.py`, plus source-index updates in `codingagentlib/README.md`.

Observed checks:

- `python3 codingagentlib/scripts/check_docs_index.py`: **OK: 340 tracked files indexed, 0 broken relative links**.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: passed.
- `python3 codingagentlib/scripts/package_sdk.py --out /tmp/sdk-test-parity`: passed.
- `node codingagentlib/javascript/mcp-transports-test.cjs`: passed (including `httpMcpTransport` `Mcp-Session-Id` and endpoint validation).
- `node scripts/verify-suite.cjs`: **154 checks, 0 failures**.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react --test providers`: **7 passed, 0 failed** (`core`: 4, `beyond_react`: 1, `providers`: 2).
- `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml`: **52 passed, 0 failed** across all unit and integration test targets (0 warnings).
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers codingagentlib.test_react_protocols codingagentlib.test_runtime_tools codingagentlib.test_sdk_packages server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **63 tests, OK**.

## VS Code Extension: Skills, Agents, Guardrails, `/` Commands & `@` Mentions (2026-11-21)

Scope: added `codingagentlib/vscode/src/agent-library.cjs` (workspace `.agents/skills/*/SKILL.md` and `.extension/skills/*/SKILL.md` discovery/matching, built-in and workspace `.agents/agents/*.md` / `.extension/agents/*.md` persona selection, destructive command guardrails, and secret redaction), `codingagentlib/vscode/src/chat-commands.cjs` (`/goal`, `/plan`, `/build`, `/review`, `/skills`, `/agents`, `/tools`, `/memory`, `/help` and `@selection`, `@problems`, `@changes`, `@workspace`, `@file:`, `@skill:`, `@agent:`, `@memory:`), composer autocomplete menu in `codingagentlib/vscode/media/panel.js` + `panel.css`, and integration in `codingagentlib/vscode/src/controller.cjs` and `extension.cjs`, plus `codingagentlib/vscode/test/chat-commands-and-library.test.cjs`.

Observed checks:

- `npm --prefix codingagentlib/vscode test`: **158 tests, 158 passed, 0 failed**.
- `python3 codingagentlib/scripts/check_docs_index.py`: **OK: 354 tracked files indexed, 0 broken relative links**.
- `node scripts/verify-suite.cjs`: **154 checks, 0 failures**.
- `git diff --check`: **passed**.

## Multi-File & Large-Content Paging Across Agent Library, VS Code & Apps AI Chat (2026-11-21)

Scope: added batch `read_files` with per-file `offset`/`limit` paging and a 64,000-character combined budget in both Python (`codingagentlib/python/agent_runtime.py`) and Rust (`codingagentlib/rust/src/tools.rs`), surrogate-safe text attachment paging (`paginateText`, `summarizeAttachments`, `readAttachmentPage` with `@file:path#page=N`) in `codingagentlib/vscode/src/attachments.cjs` and `extension.cjs`, and multimodal-preserving large-text paging + `manifest.files.totalCharacters`/`totalPages` summaries in `shared-ai/paging.js`, plus `agent-library.cjs`/`chat-commands.cjs` bundling in `codingagentlib/scripts/package_sdk.py`.

Observed checks:

- `node scripts/verify-suite.cjs`: **154 checks, 0 failures** (including `shared-ai/paging-test.cjs` and `shared-ai/multimodal-test.cjs`).
- `npm --prefix codingagentlib/vscode run verify` & `npm --prefix codingagentlib/vscode test`: **159 tests, 159 passed, 0 failed**.
- `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --test native`: **18 passed, 0 failed** (`read_files_paging_and_batch_budget` included).
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers codingagentlib.test_react_protocols codingagentlib.test_runtime_tools codingagentlib.test_sdk_packages server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **64 tests, OK**.
- `python3 codingagentlib/scripts/check_docs_index.py`: **OK: 354 tracked files indexed, 0 broken relative links**.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: **passed**.

## All-App Capabilities Expansion & `trackiX` Jira-Style App (2026-11-21)

Scope: expanded `shared-suite/capabilities.js` so all 25 registered apps expose at least two non-executing productivity actions (adding new actions for `schematiX`, `mergiX`, `rstiX`, `mockiX`, `photiX`, `colabriX`, `designiX`, `shelliX`, and `projectiX`, plus `trackiX` inventory and 3 actions), and created `trackiX/` (`index.html`, `style.css`, `model.js`, `render.js`, `app.js`, `ai-adapter.js`, `README.md`, `model-test.cjs`, `browser-test.cjs`) and `assets/icons/trackiX.svg` with full registrations in `shared-suite/apps.js`, `shared-suite/workspace-recipes.js`, `shared-ai/prompt-library-core.js`, `server/skill_catalog.py`, `desktop-tauri/scripts/prepare.py`, `scripts/verify-suite.cjs`, and `codingagentlib/apps.md`.

Observed checks:

- `node trackiX/model-test.cjs`: **passed**.
- `node shared-suite/capabilities-test.cjs`: **passed** (all 25 registered `SuiteApps` expose `>= 2` actions and inventories).
- `node shared-ai/native-starters-test.cjs`: **passed** (3 actionable native starting points for each of 25 apps).
- `node scripts/verify-suite.cjs`: **158 checks, 0 failures** (including `trackiX/model-test.cjs`).
- `python3 -m unittest server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **20 tests, OK** (25 registered apps).
- `git diff --check`: **passed**.
- `git diff --check`: passed.

Remaining boundaries: live external LLM provider calls, remote MCP/A2A interoperability, registry publishing (`"published": false`), and Windows/macOS Rust runtime execution were not exercised in this environment.

## Cross-Language Protocols & Observability Parity (2026-11-21)

Scope: added A2A (`agentCard`/`agent_card`, `A2AServer`, `A2AClient`, `a2aDelegationTool`), SSE/AG-UI/Zed ACP streaming (`formatSse`/`format_sse`, `agUiEvents`/`ag_ui_events`, `SSEStreamBridge`, `ACPServer`), and OpenTelemetry GenAI semantic conventions (`TraceContext`, `GenAISpan`, `GenAITracer`, `ReactOtelObserver` / OTLP JSON export) to both JavaScript/TypeScript (`codingagentlib/javascript/a2a.js`, `streaming.js`, `otel-genai.js`, `.d.ts` files, `protocols-test.cjs`) and Rust (`codingagentlib/rust/src/a2a.rs`, `streaming.rs`, `otel_genai.rs`, `tests/protocols.rs`), plus `agent-protocols` / `codingagentprotocols` in `codingagentlib/scripts/package_sdk.py` and `codingagentlib/test_sdk_packages.py`.

Observed checks:

- `python3 codingagentlib/scripts/check_docs_index.py`: **OK: 351 tracked files indexed, 0 broken relative links**.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: **passed**.

## All-App Capabilities Expansion & `trackiX` Jira-Style App (2026-11-21)

Scope: expanded `shared-suite/capabilities.js` so all 25 registered apps expose at least two non-executing productivity actions (adding new actions for `schematiX`, `mergiX`, `rstiX`, `mockiX`, `photiX`, `colabriX`, `designiX`, `shelliX`, and `projectiX`, plus `trackiX` inventory and 3 actions), and created `trackiX/` (`index.html`, `style.css`, `model.js`, `render.js`, `app.js`, `ai-adapter.js`, `README.md`, `model-test.cjs`, `browser-test.cjs`) and `assets/icons/trackiX.svg` with full registrations in `shared-suite/apps.js`, `shared-suite/workspace-recipes.js`, `shared-ai/prompt-library-core.js`, `server/skill_catalog.py`, `desktop-tauri/scripts/prepare.py`, `scripts/verify-suite.cjs`, and `codingagentlib/apps.md`.

Observed checks:

- `node trackiX/model-test.cjs`: **passed**.
- `node shared-suite/capabilities-test.cjs`: **passed** (all 25 registered `SuiteApps` expose `>= 2` actions and inventories).
- `node shared-ai/native-starters-test.cjs`: **passed** (3 actionable native starting points for each of 25 apps).
- `node scripts/verify-suite.cjs`: **158 checks, 0 failures** (including `trackiX/model-test.cjs`).
- `python3 -m unittest server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **20 tests, OK** (25 registered apps).
- `git diff --check`: **passed**.
- `node codingagentlib/javascript/protocols-test.cjs`: **passed**.
- `node scripts/verify-suite.cjs`: **154 checks, 0 failures**.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react --test providers --test protocols`: **10 passed, 0 failed** (`core`: 4, `beyond_react`: 1, `providers`: 2, `protocols`: 3).
- `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml`: **55 passed, 0 failed** across all unit and integration test targets (0 warnings).
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers codingagentlib.test_react_protocols codingagentlib.test_runtime_tools codingagentlib.test_sdk_packages server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: **63 tests, OK**.

### Relay local model hosting controls (2026-11-28)

- Added `/relay` catalogue editing, default/per-input routing, status/log inspection,
  refresh preserving drafts, and explicit start/stop through `/api/model-hosting`.
- `NODE_PATH=/tmp/tlal-hosting-ui-check/node_modules node scripts/verify-model-hosting-ui.cjs`
  passed in headless Chrome using a synthetic hosting API (no inference): save
  without launch, routes, start/stop, escaped logs, drafts and API errors.
- `python3 -m unittest server.model_hosting_test server.model_routing_test server.model_hosting_api_test.HostingHTTPTests.test_protected_management_persistence_and_no_secret_or_static_exposure server.model_hosting_api_test.HostingHTTPTests.test_local_route_never_auto_starts`:
  **10 tests, OK**.
- Full focused run `python3 -m unittest server.model_hosting_test server.model_hosting_api_test server.model_routing_test`:
  **11 tests, FAILED (errors=1)**; unchanged chat-routing test
  `test_default_per_input_override_explicit_profile_and_stale_revision` raises
  `KeyError: 'text'` on its initial legacy chat response.
- JS syntax checks and scoped `git diff --check` passed. Actual Lighter model
  inference was not exercised by these UI checks.
- `node scripts/verify-suite.cjs`: **161 checks, 0 failures**.

### 2026-11-28 — VS Code local relay transport correction

- Loopback HTTP provider requests now use Node HTTP directly instead of Electron/global fetch. No failed POST switches transports; cancellation and HTTP errors remain classified. Recovery advice retains only allowlisted connection codes.
- `npm test --prefix codingagentlib/vscode`: 197 passed, 0 failed. Includes real loopback HTTP with global fetch disabled, cancellation, and sanitized diagnostics. The mocked editor provider now uses an HTTPS fixture endpoint to exercise its fetch stub.
- `node scripts/verify-suite.cjs`: 162 checks, 0 failures.
- Required Python unittest gate: 51 tests, OK. Required Rust core/beyond_react gate: 1 + 6 passed.
- `node scripts/verify-configmanager.cjs`: 22 tests, OK; no configuration schema/persistence changes in this correction.
- Real Electron editor-host execution passed the added default loopback relay request, then failed the existing command-registration assertion in `test/editor-host.cjs`; full editor smoke qualification remains incomplete.
- Built `/tmp/rabbithole-localrelay-fix.vsix` and installed it with `code --install-extension ... --force`. Installed provider source SHA-256 matches the checkout. Existing editor windows require reload to activate it. No live LFM3 coding run was verified in this correction; original connection cause was not captured by the prior generic error.

## RabbitHole interactive configuration (2026-11-29)

- Added `configrabbithole.sh` and `scripts/configrabbithole.py`; prompts for
  provider/endpoint/model/hidden key/token limit/temperature/relay origin and
  configures the selected editor profile through the existing bridge.
- `PYTHONPATH=scripts python3 -m unittest scripts/test_configrabbithole.py`:
  **2 tests passed**, using disposable files and a mocked editor bridge.
- `node scripts/verify-configmanager.cjs`: **29 tests passed**; inventory checked
  **183 sources**. Reviewed the new persistence source: writes existing relay
  provider/model-hosting JSON paths and uses the existing editor bridge; existing
  archive discovery/custom-path mappings cover these surfaces.
- `./configrabbithole.sh --help`: exit 0. Live editor application and provider
  inference were not exercised for this wizard.

### RabbitHole private configuration display (2026-11-29)

- Added explicit `--print-config`: saved relay JSON and editor settings/provider
  SecretStorage keys are printed unredacted; `--no-vscode` skips editor export.
- `PYTHONPATH=scripts python3 -m unittest scripts/test_configrabbithole.py`:
  **4 tests passed**, including fixture-only secret output, no writes, missing
  files and editor-skip behavior. Disposable-home CLI smoke check passed.
- `node scripts/verify-configmanager.cjs`: **29 tests passed**, **183 sources**
  checked. Reviewed source change: read-only use of existing files/export bridge;
  archive coverage unchanged. Live editor/real credentials were not accessed.

### 2026-11-29 — Per-chat web-provider browser sessions

- Browser-only sign-in intent is requested on first provider use per chat; choosing sign-in opens the provider tab and waits for browser confirmation. Later turns reuse that chat/provider page and temporary cookies. No new persisted configuration, cookie export or archive mapping; reviewed the extension source fingerprint and refreshed the configuration inventory.
- `node --test codingagentlib/vscode/test/web-browser.test.cjs`: 6 passed, covering automatic submission, page reuse, separate chat contexts, browser login continuation, cancellation, timeout and launch errors.
- `node --test codingagentlib/vscode/test/web-models.test.cjs codingagentlib/vscode/test/extension.test.cjs`: 8 passed.
- Required Python SDK/server unittest command: 51 tests, OK. Required locked Rust core/beyond_react gate: 1 core and 6 beyond_react tests passed.
- `node scripts/verify-configmanager.cjs`: 181-source inventory check and 29 tests passed. `python3 codingagentlib/scripts/generate_contracts.py --check`: exit 0.
- Initial suite gate: 162 checks, 1 failure from the changed inventory fingerprint before refresh; rerun recorded below. Live provider sign-in and installed graphical extension flow were not verified; Chromium fixtures exercise local pages only.
- Final `node scripts/verify-suite.cjs` rerun after inventory review/refresh: 162 checks, 0 failures.

### 2026-11-29 — web-provider interstitial automation

- `node --test codingagentlib/vscode/test/web-browser.test.cjs`: **19 passed, 0 failed**. Real headless Chromium fixtures cover prompt/reply transport, cancellation, relaunch, cookie acceptance plus welcome dismissal for all ten provider selectors, unrelated conversation controls, delayed iframe consent, and consent during generation without resubmission.
- The fixtures use intercepted provider URLs; no authenticated live-provider compatibility or login/CAPTCHA automation is established by this result.
- `node --test codingagentlib/vscode/test/web-models.test.cjs codingagentlib/vscode/test/extension.test.cjs`: **8 passed, 0 failed**.
- `node scripts/verify-suite.cjs`: **162 checks, 0 failures**.
- Python and Rust gates were not run: this change affects the Node editor browser transport only.

### 2026-11-29 — automatic suite and editor browser transport

- `node --test codingagentlib/vscode/test/web-browser.test.cjs`: **27 passed, 0 failed**. Real Chromium fixtures include all ten provider layouts, cookie/welcome/guest handling, delayed and framed consent, mixed cookie/welcome screens, disabled composers, reactive Send controls, Copilot origin changes, assistant-only Grok selection, Gemini answer-only text, and the real JSON-lines Node child process.
- `node --test codingagentlib/vscode/test/web-models.test.cjs codingagentlib/vscode/test/extension.test.cjs`: **11 passed, 0 failed**. Covers automatic suite HTTP requests, cancellation, errors, catalogue and editor integration.
- `node scripts/verify-web-provider-browser.cjs`: **PASS**. Real suite coding UI → Python HTTP → Node IPC → intercepted provider DOM, cookie acceptance, two model turns and completion. No manual request dialog.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test server.web_models_test desktop-tauri/scripts/test_prepare.py`: **56 passed**. The five web-model HTTP/lifecycle tests cover completion/cancellation, origin/header rejection, malformed data, cancellation before launch and closed bridges.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: **1 core + 6 beyond_react passed**.
- `node scripts/verify-configmanager.cjs`: **29 tests passed**. Reviewed changed persistence owners; contexts/cookies and cancellation state are temporary, with no new archive surface. `./configmanager.sh check-inventory`: **182 sources**.
- `python3 codingagentlib/scripts/check_docs_index.py`: **426 files indexed, 0 broken relative links**. Contract generation check passed.
- `node scripts/verify-suite.cjs`: **165 checks, 0 failures**, including the new suite end-to-end browser fixture.

Live checks used fresh temporary headless browser contexts. Gemini completed a
real `Reply with exactly OK.` request; its accessible `Gemini said` heading was
then excluded from response extraction. ChatGPT, Claude and Mistral showed
security verification; DeepSeek returned HTTP 403. Copilot redirected to
`copilot.com` and its chat entry led to Microsoft sign-in. Kimi opened a login
screen on submission. Grok exposed a user bubble which the previous selector
incorrectly treated as a reply; that selector is now restricted to assistant
messages and covered by a regression. Qwen's observed section-based consent and
reactive Send controls are covered, but its live request did not produce a reply.
Meta's combined welcome/cookie Continue screen is now recognized. These probes
do not establish all-provider authenticated live success or automate login,
MFA, CAPTCHA, account creation or access restrictions.

Production visible-browser follow-up used the unmodified `WebBrowser.launch()`
path (installed Chrome, fresh temporary contexts): Gemini returned exactly `OK`
with answer-only extraction. Grok and Qwen still timed out without a confirmed
assistant reply. These are unresolved live-provider qualification failures, not
passing results inferred from the local fixtures.

### 2026-11-29 — late consent and browser startup correction

- Live Qwen click traces showed Send before a late cookie banner, followed by a
  consent-triggered reload. Added composer stabilization, pre-submission prompt
  preparation after editor replacement, and a bounded first-context Qwen consent
  wait/reload interval. A subsequent visible-Chrome trace recorded acceptance at
  6.470 s, reload at 6.754 s and Send at 12.965 s, in that order.
- The corrected live Qwen flow reached `Welcome to Qwen` with Log in/Sign up,
  and no assistant elements. Its public user-status requests returned HTTP 200;
  this is an authentication gate, not a successful model completion. Grok's
  observed post-submission screen also required sign-up to continue.
- Cancellation now rejects while the browser is launching and closes any browser
  returned after cancellation. Submitted requests remain non-retriable.
- `node --test codingagentlib/vscode/test/web-browser.test.cjs`: **31 passed,
  0 failed**. New tests cover delayed consent with an initially editable composer,
  replacement after filling, actual consent-triggered page navigation, and late
  browser cleanup following startup cancellation.
- `node scripts/verify-suite.cjs`: **165 checks, 0 failures**, after the final
  runtime/test edits, including the real suite UI/Python/Node/browser fixture.
- `python3 codingagentlib/scripts/check_docs_index.py`: **426 existing nonignored
  SDK files, 0 broken relative links**. Contract generation check and the
  **182-source** configuration inventory check passed. Python/Rust runtime code
  was unchanged by this correction; their previous gate results are above.
- All-provider authenticated live completion remains unverified. Credentials,
  account creation, MFA and security challenges have not been automated or bypassed.

### 2026-11-29 — Saved VS Code web-provider result elements

- Extended browser recovery previews with explicit save/remove actions. Stores only
  `{version, origin, selector}` by provider in editor globalState `webResultElements`.
  Future turns reuse the reference; missing/invalid/wrong-origin selectors fall back
  to built-in collection. Pre-submit baselines cover both readers, and streaming,
  cancellation and explicit current-result acceptance remain in effect.
- `node --test codingagentlib/vscode/test/web-browser.test.cjs codingagentlib/vscode/test/web-response-picker.test.cjs codingagentlib/vscode/test/configmanager.test.cjs`:
  **77 passed, 0 failed**, including saved custom-element reuse, invalid-selector
  fallback, snapshot reference validation and portable globalState roundtrip.
- `npm test --prefix codingagentlib/vscode`: **269 passed, 0 failed**. After the
  final truncated-preview save-action guard, reran
  `node --test codingagentlib/vscode/test/web-response-picker.test.cjs`:
  **7 passed, 0 failed**.
- Required Python gate (`python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`):
  **51 tests, OK**.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`:
  **7 passed, 0 failed** (1 beyond_react and 6 core).
- Reviewed extension globalState persistence; the existing configuration memento
  bridge covers the new map without a new credential or path. Refreshed the
  reviewed inventory. `./configmanager.sh check-inventory`: **183 sources**;
  `node scripts/verify-configmanager.cjs`: **29 tests, OK**.
- `python3 codingagentlib/scripts/check_docs_index.py`: **430 files indexed,
  0 broken relative links**. Contract generation check and focused whitespace
  checks passed.
- Browser evidence uses local Chromium fixtures. Authenticated provider pages,
  new save/remove actions in an installed VS Code host, and VSIX installation were
  not verified. Saved references currently cover main-document elements; iframe
  and shadow-root candidates remain available for manual response recovery.
- Final `node scripts/verify-suite.cjs`: **166 checks, 0 failures**, including
  browser transport/recovery fixtures and the suite UI/Python/Node browser bridge.

### 2026-11-29 — Result hint resumes web-provider capture

- Refined VS Code recovery so it remains a fallback after automatic stable reply
  detection. When the user accepts a proposed result with a reusable element, that
  one action now applies the pending response and stores the unique provider/origin
  selector for future automatic capture. Selector generation checks uniqueness and
  builds a structural path only when needed.
- Documentation and the coding-agent spec describe the automatic-first, ask-on-ambiguity
  flow. No tests were run for this refinement.

## Standalone graphical RabbitHole configuration — 2026-11-29

- Added `rabbithole-config.sh`, native Rust/egui UI under
  `tools/rabbithole-config/`, and `scripts/rabbithole_config_backend.py`.
  `configrabbithole.sh` opens the GUI by default; `--cli` and existing arguments
  retain the terminal workflow. TargetBuilder's theme/font/logo/frame are reused.
- Five steps configure file paths/relay origin, provider/key, model parameters,
  explicit offline/provider/relay tests, and save/optional editor application.
  Provider tests use form values; relay tests use `/api/chat`. Files/editor
  settings retain existing archive owners and mappings. No service is started.
- `cargo build --locked --offline --manifest-path tools/rabbithole-config/Cargo.toml`:
  exit 0. Native window opened with a disposable XDG configuration home; file,
  provider and connection-test pages were visually inspected. Selected navigation
  contrast was corrected and the rebuilt window inspected.
- `PYTHONPATH=scripts python3 -m unittest scripts.test_rabbithole_config_backend scripts.test_configrabbithole`:
  14 tests passed. Disposable local HTTP fixtures cover provider and editor-shaped
  relay inference, key transmission, no writes during tests, HTTP error redaction
  and redirect rejection. File fixtures cover private permissions, key retention,
  distinct destinations, route clearing, profile retention and optional editor use.
- `node scripts/verify-configmanager.cjs`: exit 0; new configuration tests are
  included in this gate. `./configmanager.sh check-inventory`:
  185 sources checked. New source persistence was reviewed before refresh.
- Required Python SDK/server unittest command from `AGENTS.md`: 51 tests passed.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`:
  7 tests passed (6 core, 1 beyond_react).
- `bash -n configrabbithole.sh rabbithole-config.sh`, Python bridge compilation,
  focused `git diff --check`, and `./rabbithole-config.sh --help`: exit 0.
- No live external-provider credentials or installed-editor application were used;
  connection tests were qualified with disposable HTTP fixtures. Native rendering
  does not establish installed VS Code extension-host connectivity.
- Final `node scripts/verify-suite.cjs`: 166 checks, 1 failure. Configuration
  inventory/tests passed; the remaining failure is the pre-existing untouched
  `codingagentlib/vscode/test/web-response-picker.test.cjs` case at line 64,
  reporting `Picker did not update`. The initial concurrent run had also hit
  the inventory refresh race; the final sequential run cleared that failure.

### 2026-11-29 — Direct browser and screenshot result selection

- Added a live-page element picker that brings the provider page forward, highlights
  hovered elements, captures the clicked text and creates a unique selector. Escape
  cancels and restores the prior hover outline/cursor.
- Added a VS Code screenshot panel that captures the current browser viewport in
  memory and maps a click back to the same page coordinates. A successful direct or
  screenshot click applies the selected result and remembers its selector for the
  provider. Screenshot data is not persisted.
- Updated the coding-agent spec, extension guide, SDK guide, app integration guide
  and handbook. No tests were run for this UI addition.


## Configurator Relay and Local Inference lifecycle tabs — 2026-11-29

- Added separate Relay process and Local Inference tabs to the native GUI, with
  start/status/stop controls. Relay launches the selected provider/model-hosting
  files in a detached session. Local Inference reuses the pinned launcher with
  context/output bounds, CPU threads, request/startup timeouts and model port;
  its launcher preserves a shared process group so the managed stop can stop the
  model host and relay after readiness.
- Managed process state and logs are private files under
  `$XDG_STATE_HOME/tlal-os/rabbithole-config`; files are outside archive inventory.
  Linux stop verifies process command and `/proc` start ticks before signaling the
  saved process group. Relay status probes `/api/health`; local status checks
  `/api/model-hosting` readiness. The configurator does not adopt unrelated ports.
- `cargo check --locked --offline --manifest-path tools/rabbithole-config/Cargo.toml`:
  exit 0. `cargo fmt --manifest-path tools/rabbithole-config/Cargo.toml`: exit 0.
- `PYTHONPATH=scripts python3 -m unittest scripts.test_rabbithole_config_backend scripts.test_configrabbithole`:
  19 tests passed, including mocked independent Relay process launch/status/stop,
  unowned PID handling, Local Inference launcher arguments, connection fixtures,
  settings persistence and optional editor bridge.
- `python3 -m py_compile scripts/rabbithole_config_backend.py scripts/localrelayinference.py`:
  exit 0. `./configmanager.sh check-inventory`: 185 sources checked.
- No Lighter build, model download, external inference, or production service was
  started during verification.


## Configurator Backup & Restore tab — 2026-11-29

- Added a dedicated native tab for inspecting, creating and restoring
  configmanager archives using `.zip` or `.rho` file suffixes. It invokes the
  existing archive implementation, supports opt-in editor and browser bridges,
  and shows operation output in the GUI.
- Restore has a dry-run action and requires explicit acknowledgment before the
  overwrite action. Archive validation, destination mapping, private backup
  permissions and rollback remain implemented by configmanager.
- `PYTHONPATH=scripts python3 -m unittest scripts.test_rabbithole_config_backend scripts.test_configrabbithole`:
  22 tests passed.
- `cargo fmt --manifest-path tools/rabbithole-config/Cargo.toml` and
  `cargo check --locked --offline --manifest-path tools/rabbithole-config/Cargo.toml`:
  exit 0.
- `node scripts/verify-configmanager.cjs`: 51 tests passed; configuration
  inventory checked at 185 sources. The two changed configurator source
  signatures were reviewed; they add no persistence owner or mapping.
- Focused `git diff --check`: exit 0. No real user configuration or credentials
  were exported/restored.


## RabbitHole configurator usability refinements — 2026-11-29

- Separated the five setup steps from optional Relay, Local Inference and archive
  tools in the navigation. Setup pages now show step context and Previous/Next
  stays within setup. Sidebar items use step numbers and hover descriptions;
  empty Provider, Model, Connection Tests and Save pages offer a direct load
  action instead of exposing operations that would fail without profiles.
- Added operation-specific progress labels, page guidance and task-specific
  archive options. Restore now requires a successful dry run against the current
  archive and bridge choices; changing those choices immediately invalidates
  the plan and clears overwrite acknowledgment. The status area shows the
  active operation.
- `cargo fmt --manifest-path tools/rabbithole-config/Cargo.toml`,
  `cargo check --locked --offline --manifest-path tools/rabbithole-config/Cargo.toml`,
  and `cargo build --locked --offline --manifest-path tools/rabbithole-config/Cargo.toml`:
  exit 0. Focused configurator tests: 22 passed.
- Opened the native window on X11 and inspected screenshots. The
  initial navigation wrapped descriptions into tall cards and pushed optional
  tools below the fold; compact labels, hover descriptions, a smaller logo and
  independent sidebar scrolling fixed this. The final screenshot showed all
  five setup pages and all three optional tools simultaneously. Page switching
  beyond the initial page was not exercised visually.
- Provider and relay test success or failure now stays inline in Connection
  Tests and is tied to the relevant configuration snapshot. The UI labels a
  result stale after those settings change. Relay failure snapshots cover only
  relay origin and path selections, so provider edits do not stale relay results.
- Latest focused run: offline Cargo check/build and 7 Rust tests passed;
  `cargo fmt --check` passed; focused Python configurator suite: 28 passed;
  `git diff --check` exited 0.
- `./configmanager.sh check-inventory` reports the independently modified
  `codingagentlib/vscode/src/extension.cjs` and
  `codingagentlib/vscode/test/web-response-editor-host.cjs` signatures. Neither
  file was changed for this refinement.
- The loaded/saved configuration now supplies an explicit dirty-state baseline.
  Provider test success is shown inline for the exact current form and becomes
  stale when those settings change. The private bridge tags responses by action
  and reports successful saves without returning credential values.
- `PYTHONPATH=scripts python3 -m unittest scripts.test_rabbithole_config_backend scripts.test_configrabbithole`:
  23 tests passed, including save-result metadata and stdio action tagging.
- Reviewed and updated the configuration-source signatures for the changed
  configurator bridge and native UI; their additional state is transient.
  `./configmanager.sh check-inventory` still reports the separately modified
  `codingagentlib/vscode/src/extension.cjs`; that source was not changed here
  and its signature was left untouched.
- Latest focused run after adding dirty-state tracking and provider-test action
  metadata: 23 tests passed; `cargo fmt -- --check`, `cargo check`, and
  `git diff --check` exited 0. The inventory gate's remaining mismatch is the
  extension source noted above.
- Provider key controls now state whether the hidden saved key or a new key is
  used. Switching back to the saved key clears any replacement key typed into
  the form. Rust format/check/build and the 23 focused tests passed after this
  change; the configurator UI source signature was reviewed and refreshed.
- Reloading after unsaved provider edits now opens a blocking confirmation that
  explicitly warns the new settings and key entry will be discarded. The modal
  state is transient. `cargo fmt`, `cargo check`, and `cargo build` passed;
  the refreshed configurator inventory signature checks, with the separate
  extension source mismatch still outstanding.
- Relay and Local Inference controls now wrap in narrow layouts and disable
  Start while their managed process is starting/running, and disable Stop when
  state is unknown or stopped. Rust format/check/build passed. The updated UI
  source signature was reviewed; inventory check continues to report only the
  unrelated VS Code extension source mismatch.
- Re-reviewed the current VS Code extension diff and refreshed its signature:
  `codingagent.webProvider` is already declared in package metadata, and the
  web result reference uses the existing generic globalState memento capture.
  No new persistence owner or archive mapping was found. Final
  `node scripts/verify-configmanager.cjs`: 52 tests passed and 185 source
  signatures checked. A subsequent direct inventory recheck observed another
  edit to `codingagentlib/vscode/src/extension.cjs` and now flags its signature;
  the changed file and digest were left untouched after that recheck.
- Minimum-size visual recheck at 900×680 confirmed all five setup steps and all
  three optional tools remain fully visible in the sidebar. The normal launch
  size is restored to 1100×800. Final focused run: Rust format check, offline
  check/build, 23 configurator Python tests and `git diff --check` all passed.

## RabbitHole provider profile usability — 2026-11-29

- The standalone graphical configurator now adds profiles from the five supported
  presets, assigns unique IDs, edits profile names, advertises image/audio/video/
  file input types, and removes profiles while retaining at least one. Saving
  sends the draft profile list, so additions/removals persist. The bridge retains
  untouched saved keys from relay storage without returning them to the UI.
- Added regression coverage for adding a provider while preserving an untouched
  saved key, and removing a provider while leaving incomplete alternate profiles
  intact. `PYTHONPATH=scripts python3 -m unittest scripts.test_rabbithole_config_backend scripts.test_configrabbithole`:
  **25 passed**. Rust format check, offline check/build and `git diff --check`:
  exit 0.
- Reviewed configmanager persistence scope: no new path, credential owner or
  archive mapping. Updated signatures for the Python bridge and native UI.
  `./configmanager.sh check-inventory` reports only the separately changing
  `codingagentlib/vscode/src/extension.cjs` signature; that file was not modified
  for this profile-management work.
- Follow-up usability review made the active profile part of the dirty-state and
  provider-test snapshots, labels profile choices with provider and model, and
  clarifies that Save applies the full list and selects the current profile.
  The 25 focused Python tests and Rust format/check/build passed after these
  changes. Inventory signatures for the UI and bridge were reviewed/refreshed;
  check-inventory still reports only the unrelated VS Code extension signature.
- Save & editor now reports whether the existing model-hosting file has input
  routes that override the active provider, and only offers route clearing when
  such routes exist. Applying editor settings is disabled while relay edits are
  unsaved; the UI asks users to save first. The bridge reports route state after
  load/save. Added route-state regression assertions. Focused suite: 25 passed;
  Rust fmt/check/build and `git diff --check`: exit 0. Inventory check still
  reports only the unrelated `codingagentlib/vscode/src/extension.cjs` signature.
- Fixed status feedback so dirty-state updates no longer replace a specific
  failed-operation message. The footer now shows operation output and a separate
  unsaved marker. Launched the native window with disposable XDG config/state;
  X11 screenshot review confirmed the setup page, path fields, navigation, and
  status footer rendered at the standard 1100×800 logical size. Rust fmt/check/
  build, 25 focused Python tests, and `git diff --check` passed. Inventory still
  reports only the independent extension source signature mismatch.

## RabbitHole path selection usability — 2026-11-29

- Added in-app Browse controls for provider/model-hosting JSON paths, archive
  ZIP/RHO paths, and the backup workspace folder. The picker browses directories,
  filters file types, accepts new destination names, handles symlinked folders,
  and reports invalid paths without an external dialog dependency.
- `cargo test --locked --offline --manifest-path tools/rabbithole-config/Cargo.toml`:
  5 passed, including a headless egui run at 900×680 that rendered the modal,
  navigated into a child folder, clicked Select and returned the expected file.
  It also asserts the Select button fits inside the minimum window. Filtered
  directory listings are cached until navigation. Rust format/check/build passed; configurator Python suite: 25 passed;
  `git diff --check` passed. X11 screenshot review showed Browse controls beside
  both config paths.
- Inventory check still flags concurrent changes in `codingagentlib/vscode/src/extension.cjs`
  and `codingagentlib/vscode/test/web-response-editor-host.cjs`; neither file was
  modified for this path-picker work, and their signatures were not refreshed.

## Automatic web-provider result picking — 2026-11-29

- `node --test codingagentlib/vscode/test/web-browser.test.cjs codingagentlib/vscode/test/web-response-picker.test.cjs`: 79 passed, 0 failed. Coverage includes fenced and embedded JSON extraction, current session/step matching, visible-below-request enforcement (including rejection of a valid-looking result above the request), assistant-selector fallback, manual-only unmarked page content, cancellation and response-picker behavior.
- `node --test codingagentlib/vscode/test/extension.test.cjs`: 1 passed, 0 failed; extension callback accepts a current structured response and rejects stale identity and provider prose.
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs CODINGAGENT_HOST_TEST_TIMEOUT_MS=90000 node codingagentlib/vscode/scripts/test-editor-host.cjs`: passed in VS Code 1.147.0. Local browser fixtures covered all ten providers in automatic and recovery modes: 40 prompt submissions, 0 automatic-mode previews, 40 recovery previews and 20 recovery selections. No live provider accounts were used.
- JavaScript syntax checks for the changed extension, browser/result readers and fixtures, plus `git diff --check`: exit 0.

## RabbitHole source-path safety in the configurator — 2026-11-29

- Provider and model-hosting paths now bind loaded profiles to their source.
  Changing either path blocks provider edits, tests, save and editor application
  until profiles and route state are reloaded. If there are unsaved edits, the
  reload confirmation identifies that it will load the selected files and
  discard current form/key changes.
- Rust suite: 6 passed, including path-source invalidation and headless modal
  navigation/selection at 900×680. Rust format/check/build and all 25 focused
  configurator Python tests passed; `git diff --check` passed.

## RabbitHole launcher diagnostics — 2026-11-29

- The standalone launcher now checks Cargo, the selected Python executable and
  Python 3.10+, and X11/Wayland session variables before invoking Cargo. Cargo
  build/window errors remain visible and receive a final troubleshooting hint.
- Observed checks: `bash -n rabbithole-config.sh` and `--help` exited 0; a
  missing Python executable exited 127 with its path in the message; an absent
  display exited 2 with the CLI fallback; an isolated PATH without Cargo exited
  127 with a Rust/Cargo instruction. A normal invocation through
  `./rabbithole-config.sh` opened the RabbitHole native window on X11.

## RabbitHole setup-to-relay handoff — 2026-11-29

- The final setup step now distinguishes saved profile settings from a running
  relay. It offers a direct managed-relay start only when relay edits match the
  saved snapshot, and links to relay controls for checking status or handling an
  already-running service.
- Rust format/check/build and 7 Rust configurator tests passed; the focused
  Python configurator suite passed 25 tests; `git diff --check` passed.

## RabbitHole relay connection-test recovery — 2026-11-29

- Relay inference test errors now use relay-specific guidance: unreachable
  services point to Start in Relay process controls; HTTP errors point to relay
  status and logs. Empty response messages also suggest checking relay config
  and logs. Provider inference retains its provider endpoint/model/quota guidance.
- `PYTHONPATH=scripts python3 -m unittest scripts.test_rabbithole_config_backend scripts.test_configrabbithole`:
  26 passed, including unreachable/HTTP relay errors and no upstream body leak.
  Rust format/check and 7 Rust picker/start-state tests passed; `git diff --check`
  passed.
- Follow-up response-shape check now maps invalid UTF-8/non-JSON relay bodies to
  a controlled message that points to the API endpoint and relay logs. Regression
  coverage confirms body text is not echoed. Updated focused Python run: 27
  passed; Rust format/check and `git diff --check` passed.

## RabbitHole provider test feedback — 2026-11-29

- Successful provider tests now identify the profile and model tested. HTTP 401,
  403, 404 and 429 responses give status-specific credential, access,
  endpoint/model and quota guidance. The bridge still excludes provider response
  bodies from the UI.
- Focused Python configurator tests: 28 passed, including profile/model result
  attribution and status-specific HTTP advice with response-body redaction.
  `git diff --check` passed.

## RabbitHole connection-test feedback — 2026-11-29

- Offline form validation success and failure now remain visible inline beside
  the Connection Tests actions, like provider and relay test results. The
  validation output is tied to the tested form snapshot and becomes stale after
  relevant settings change.
- `cargo fmt --check`, offline Cargo check and 7 Rust configurator tests passed.
  `node scripts/verify-configmanager.cjs` checked all 185 inventory sources and
  ran 57 tests successfully. `git diff --check` passed.

## RabbitHole first-run setup guidance — 2026-11-29

- When the provider config file is absent, loading now explicitly reports that
  the GUI supplied built-in presets and did not write a file. The Files & relay
  step explains that Save is the first persistence action. A regression check
  verifies the five presets load without creating the provider file.
- Focused configurator Python suite: 28 passed. `node
  scripts/verify-configmanager.cjs`: 57 passed and 185 configuration sources
  checked. Rust format/check and 7 Rust tests passed; `git diff --check` passed.

## VS Code saved-session usability — 2026-11-29

- The session drawer supports goal/status/ID search, current-session and lifecycle
  labels, pending-question or completion context, refresh, and starting a new
  session while retaining saved history and the workspace draft.
- `node --test codingagentlib/vscode/test/panel.test.cjs
  codingagentlib/vscode/test/session-summary.test.cjs`: 27 passed, 0 failed.
- `npm test --prefix codingagentlib/vscode`: 282 passed, 0 failed.
- `node scripts/verify-suite.cjs`: 166 checks, 0 failures.


## VS Code workspace skill and workflow authoring — 2026-11-29

- Added durable project `SKILL.md` creation, import, edit, export and deletion,
  with bounded imports, preserved unrelated frontmatter, symlink checks and
  stale-revision protection. Added project JSON workflow import/export, visual
  metadata and step editing, load/save/delete by exact source path and file hash,
  and functional picker refresh for both drawer entry points.
- Documented native Rust coding tools and managed Python scripts, their allowlist
  and approval requirements, and the boundary between visual prompt drafting,
  native literal workflows and the independent parallel reviewer.
- `npm test --prefix codingagentlib/vscode`: **289 passed, 0 failed**.
- `python3 codingagentlib/scripts/check_docs_index.py`: **431 SDK files indexed,
  matching inventory count, 0 broken relative links**. Focused `node --check`
  and scoped `git diff --check` passed.
- `node scripts/verify-suite.cjs`: **166 checks, 1 failure**. Its
  `scripts/verify-configmanager.cjs` check fails on pre-existing configuration
  inventory drift in VS Code source-owner files. Direct `./configmanager.sh
  check-inventory` reports `agent-library.cjs`, `extension.cjs` and
  `resource-browser.cjs`; these workspace resource changes add no settings,
  credentials, or configuration persistence owner.

## VS Code session model-provider switching — 2026-11-29

- Added a status-strip provider selector for the configured default,
  OpenAI-compatible API, suite relay and all ten browser web providers. The header
  now identifies the selected provider and model. New-session choices and saved
  session routes persist as provider IDs in the existing workspace-state archive;
  reopening a saved session restores its choice without changing global settings.
- `npm test --prefix codingagentlib/vscode`: **293 passed, 0 failed**. The tests
  verify route resolution, new-session selection, switching disabled during a
  run, saved-session pinning/restoration and unchanged global transport.
- Registered the existing Attach Workspace Files and Attach Editor Selection
  actions in the command palette. Actual VS Code 1.147.0 Electron extension-host
  check passed: activation, commands, editor diagnostics/selection, attachments,
  native verification and ZIP export.
- Config archive suite: **57 passed**; `./configmanager.sh check-inventory`:
  **186 sources checked**. The refreshed inventory records reviewed
  persistence-source signatures; the generic memento bridge captures route IDs,
  with no new credential mapping.
- `python3 codingagentlib/scripts/check_docs_index.py`: **433 SDK files indexed**,
  matching inventory count, 0 broken links.
- `node scripts/verify-suite.cjs`: **166 checks, 0 failures**.

# VS Code web response validation and session selection — 2026-11-29

VS Code web-provider replies now use the active request's `responseSchema` plus
session/step identity, advertised-tool and status/action checks. Browser candidate
selection compares visible candidate text and DOM references from before submission
to after submission, and rejects unchanged historical content moved below the new
prompt. The recovery picker prioritizes valid current replies and only offers Use
for schema-valid content. Saved-session selection keeps the current session active
until the requested record is loaded, shows a loading state, prevents overlapping
runs, and falls back to the current default provider if a stored route is no longer
configured.

Observed verification:

- `npm test --prefix codingagentlib/vscode`: 302 passed, 0 failed.
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs CODINGAGENT_HOST_TEST_TIMEOUT_MS=90000 node codingagentlib/vscode/scripts/test-editor-host.cjs`: passed on VS Code 1.147.0; 40 submissions, 20 recovery selections, 240 schema-valid candidate checks and 120 rejected candidates across all ten provider choices.
- The focused session-selection error case confirms that a missing saved session does not replace the current session, provider, or status.
- `node -c` for changed JavaScript files and scoped `git diff --check`: passed.

The editor-host check uses local browser fixtures. Live provider-site compatibility
and account behavior were not tested.

# VS Code response selection stays in the Quick Pick — 2026-11-29

Removed the browser response text-editor preview. The recovery Quick Pick keeps
candidate details, schema status, element-reference actions, and the explicit Use
step together. Selecting a valid candidate requires a separate Use action; direct
browser/screenshot selection stays in the existing picker flow.

Observed verification:

- `npm test --prefix codingagentlib/vscode`: 302 passed, 0 failed.
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs CODINGAGENT_HOST_TEST_TIMEOUT_MS=90000 node codingagentlib/vscode/scripts/test-editor-host.cjs`: passed on VS Code 1.147.0; 40 submissions, 20 recovery selections, 40 picker acceptances, 240 valid-candidate checks, 120 rejected candidates, and 0 response editor opens.
- `python3 codingagentlib/scripts/check_docs_index.py`: 433 indexed SDK files, matching inventory, 0 broken links.
- JavaScript syntax checks and scoped `git diff --check`: passed.

The editor-host fixture uses local provider pages; live provider sites were not tested.


# VS Code detected-response review toggle — 2026-11-29

Added an unchecked **Review response** checkbox beside the session permissions.
A valid detected reply is now returned automatically by default. When review is
enabled, the VS Code response Quick Pick opens for the detected reply; accepting
a candidate does not resubmit the browser prompt, and dismissing review proceeds
with the schema-valid detection. Candidate choice stays in the Quick Pick and
does not open a text editor. The preference is in-memory and is not added to the
configuration archive.

Observed verification:

- `npm test --prefix codingagentlib/vscode`: **304 passed, 0 failed**.
- `python3 codingagentlib/scripts/check_docs_index.py`: 433 indexed SDK files,
  0 broken relative links.
- JavaScript syntax checks and scoped `git diff --check`: passed.
- The actual VS Code editor-host run could not start: Electron reported
  `EMFILE: too many open files, watch '/snap/code'`. Raising the shell file
  descriptor limit did not resolve the environment's watcher error.

The prior editor-host check verified the response Quick Pick against local browser
fixtures and no editor preview; this run did not requalify the new checkbox in an
actual VS Code window. Live provider sites were not used.


Follow-up audit: removed duplicate top-bar permission controls, leaving one copy
of each checkbox in the execution-controls row. Run submissions now apply the
review checkbox value before provider calls. `node --test
codingagentlib/vscode/test/extension.test.cjs codingagentlib/vscode/test/panel.test.cjs`
reported 33 passed, 0 failed; `npm test --prefix codingagentlib/vscode` reported
304 passed, 0 failed.


# Response picker obeys the review checkbox — 2026-11-29

Fixed the automatic picker fallback: when **Review response** is off, neither
missing/slow-reply fallback nor the Command Palette recovery action opens the
response window. Valid detected replies proceed directly. With review enabled,
the Quick Pick opens for detected valid replies and for enabled fallback recovery.
The browser request is never resubmitted.

Observed verification:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs
  codingagentlib/vscode/test/extension.test.cjs
  codingagentlib/vscode/test/panel.test.cjs
  codingagentlib/vscode/test/web-response-picker.test.cjs`: **119 passed, 0 failed**.
- Browser fixtures verified automatic valid responses for all ten registered
  providers, disabled picker suppression, enabled review selection, cancellation,
  no text-editor preview and one prompt submission.
- `node --check codingagentlib/vscode/test/web-response-editor-host.cjs`:
  passed. The fixture checks the browser response path in an Electron host;
  deterministic picker tests cover the Quick Pick UI.
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code
  CODINGAGENT_HOST_TEST_MODULE=web-response-editor-host.cjs
  CODINGAGENT_HOST_TEST_TIMEOUT_MS=30000 node
  codingagentlib/vscode/scripts/test-editor-host.cjs`: timed out after VS Code
  startup without writing a result file, including after simplifying the
  fixture to direct browser requests. The 119-test browser/unit fixture gate
  above passes; actual Electron host completion remains unverified.


# VS Code web-provider checks results every 10 seconds — 2026-11-29

The browser checks for a fresh result immediately after submission, then every
10 seconds while no candidate is present. After a candidate appears, it resumes
the faster page interval to confirm the text is stable and generation has
stopped. Login, composer readiness, interstitial dismissal and generation
checks retain their responsive cadence. The prompt is not resubmitted.

Observed verification:

- `npm test --prefix codingagentlib/vscode`: **306 passed, 0 failed**.
- The transport test asserts the 10,000 ms default and verifies delayed result
  discovery at the configured polling interval with a single prompt submission.
- Browser fixtures use local pages; no live provider accounts were used.


# Web-provider progress reflects received replies — 2026-11-29

The VS Code status now changes from “Waiting for ChatGPT” when a stable response
is found. If new stable assistant content does not satisfy the active protocol,
the browser returns it to native validation for bounded repair instead of
discarding it and waiting indefinitely. Native validation still gates all tool
actions. Completed runs and input questions replace or clear old progress text.

Observed verification:

- `npm test --prefix codingagentlib/vscode`: **308 passed, 0 failed**.
- Added browser coverage for invalid stable assistant content returning once to
  native validation, and panel coverage for received-response, idle, completed
  and question status transitions.
- `node --check` on the modified source and tests: passed; `git diff --check`:
  passed. Tests use local browser fixtures; no live provider accounts were used.


# Web-provider capture handles unmarked answer blocks — 2026-11-29

The automatic response path now checks fresh answer, code and conversation
blocks below the submitted prompt even when the provider page has no recognized
assistant marker. It still auto-accepts only a response matching the current
session and step. Fresh malformed answer content is returned for native repair;
the extension updates the status from “Waiting for ChatGPT” when that content
is detected. The browser request is not resubmitted.

Observed verification:

- `node --test codingagentlib/vscode/test/web-browser.test.cjs
  codingagentlib/vscode/test/panel.test.cjs`: **111 passed, 0 failed**.
- `npm test --prefix codingagentlib/vscode`: **309 passed, 0 failed**.
- `node --check` on the modified source and test: passed; focused
  `git diff --check`: passed.
- The regression uses a local ChatGPT-like page with a fresh unmarked answer
  block and keeps the browser open through completion. No live provider account
  was available, so live ChatGPT behavior remains unverified.


# Web-provider anchoring tolerates shortened prompt bubbles — 2026-11-29

Response detection now anchors against an exact prompt, its first 160 visible
characters, or the latest visible user turn when a provider UI shortens or
reformats the displayed prompt. This keeps a fresh assistant reply eligible for
capture when the full submitted text is not repeated in the rendered user
bubble. The changed reader module was copied to the installed VS Code 0.30.0
extension; reload the VS Code window to activate the updated module.

Observed verification:

- `node --test --test-name-pattern='shortened'
  codingagentlib/vscode/test/web-browser.test.cjs`: **1 passed, 0 failed**.
- `npm test --prefix codingagentlib/vscode`: **310 passed, 0 failed**.
- `node --check` on source and test, and focused `git diff --check`: passed.
- Live ChatGPT testing was attempted in temporary copies of local Chrome and
  Brave profiles. Both browsers required sign-in; Edge had no local profile, and
  the user could not sign in for this test. No live provider response was sent
  or observed.


# Anonymous ChatGPT test stops before request submission — 2026-11-29

A fresh, unsigned Chrome session loaded `https://chatgpt.com/` with HTTP 200, but
there was no usable prompt composer. The visible New chat link navigated to
`/?noauth_recent_chat_failed=1`; the page exposed Log in and Sign up controls.
Running the VS Code `WebBrowser` transport against this page stopped with
`No web-chat input found. Sign in and check the provider page layout.` before
submitting any prompt. The headless Chrome request returned HTTP 403 with a
“Just a moment...” page. The installed and workspace copies of
`web-browser.cjs` and `web-response.cjs` match.

This confirms that ChatGPT does not provide an anonymous response path in this
environment. It does not verify response capture from a live ChatGPT answer.


# Web-provider replies are scanned every 20 ms — 2026-11-29

The VS Code response loop now scans provider content immediately after submit,
then traverses the full provider document and open shadow roots every 20 ms. It
keeps collecting partial answer changes at that cadence until the text is stable
and provider generation has stopped. The scanner traverses each document tree
once per pass and classifies all supported response scopes from that pass.

Observed verification:

- `node --test --test-name-pattern='20 milliseconds|assistant selector'
  codingagentlib/vscode/test/web-browser.test.cjs`: **2 passed, 0 failed**.
- Browser fixtures verify repeated full-DOM scans while an unmarked answer
  changes from partial text to a final schema-valid response, and verify that
  scanning continues after the provider-specific selector has found a valid
  response. The unmarked answer remains detectable with more than 40 historical
  answer blocks ahead of the visible-page candidate cap.
- `npm test --prefix codingagentlib/vscode`: **312 passed, 0 failed**.
- `node --check` on the modified source and test, and focused `git diff --check`:
  passed. The installed 0.30.0 transport and reader files match the tested
  source; the running VS Code window still needs reloading to load them. Live
  anonymous ChatGPT cannot submit a prompt in this environment.


# Web-provider capture handles visually reordered answers — 2026-11-29

Automatic capture no longer relies only on screen coordinates to decide whether
a provider answer follows the submitted prompt. Fresh assistant replies can be
recognized by DOM order when the provider visually reorders or virtualizes turns;
unchanged baseline replies remain excluded, and automatic completion still
requires the active session, step and full response protocol. The updated browser
transport and DOM reader were copied into the installed RabbitHole 0.30.0
extension. The running VS Code process predates the copy and must reload its
window to load the changes.

Observed verification:

- Focused reordered/stale reply checks: **4 passed, 0 failed**.
- `npm test --prefix codingagentlib/vscode`: **313 passed, 0 failed**.
- `node scripts/verify-web-provider-browser.cjs`: **PASS** through two automatic
  browser turns and the Python/Node bridge, without a live account.
- `python3 codingagentlib/scripts/check_docs_index.py`: **433 existing
  nonignored SDK files indexed, matching inventory count, 0 broken relative links**.
- `node --check` on the changed browser source and test, installed file comparisons,
  and focused `git diff --check`: passed.
- The browser access host was unavailable, so the live provider window could not
  be inspected during this run. Live ChatGPT compatibility remains unverified.


## Live provider run entered manual review — 2026-11-29

After the extension host reload, the RabbitHole output log showed provider replies
advancing the run through steps 1 and 2, including a successful `list_files`
action. At step 3, the output showed the browser element picker starting, followed
by `Provider request page was closed before a response was selected`. The picker
notification is emitted only on the `reviewResponse` path, so manual response
review was enabled for this run; that mode waits for a user selection instead of
continuing automatically. The user closed the provider page during that selection.
This run therefore confirms replies were captured and processed, but does not
confirm automatic continuation with review disabled. The browser control host
remained unavailable for a direct UI check.


## Web-provider extension host reloaded — 2026-11-29

The active RabbitHole extension host exited at 20:28:36, a few seconds after the
installed browser transport and DOM reader were updated at 20:28:33. The new
extension host (PID 162502) started at 20:28:36 and activated `bdug.rabbithole`
at 20:28:38. The installed modules match the tested workspace sources. This
confirms the reloaded host activated the fixed transport; it does not confirm a
live provider response was captured. Browser access remained unavailable.
