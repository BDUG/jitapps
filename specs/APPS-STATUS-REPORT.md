# RabbitHole panel permission defaults — 2026-12-10

New sessions now use the manifest or active profile's permission defaults, with
edits and commands enabled when no explicit defaults are supplied. Saved
sessions continue to use their saved permissions.

Observed verification:

- `node --test test/panel.test.cjs` from `codingagentlib/vscode/` passed 37 tests.
- `npm run verify` from `codingagentlib/vscode/` passed 504 tests: 503 passed, 0 failed, 1 skipped.
- `node scripts/verify-suite.cjs` passed 158 checks with 0 failures.
- `python3 scripts/configmanager.py check-inventory` checked 202 sources.
- `git diff --check` exited 0.

# Coding agent chat branches and workspace snapshots — 2026-12-10

Saved sessions can now be branched into independent paused conversations with
their own workspace snapshots. The Sessions drawer can restore a session's
latest snapshot after confirmation and saves the current workspace as a safety
snapshot before restoring. Branching from a branch restores that branch's
latest snapshot first; settled branch runs capture a refreshed snapshot. The
ConfigManager inventory now includes the headless CLI's default RAG state and
provider credentials, with a relocated archive roundtrip test.

Observed verification:

- `npm run verify` from `codingagentlib/vscode/` built the native worker and passed 504 tests: 503 passed, 0 failed, 1 skipped.
- `node --test codingagentlib/vscode/test/session-branches.test.cjs codingagentlib/vscode/test/snapshots.test.cjs codingagentlib/vscode/test/panel.test.cjs codingagentlib/vscode/test/session-summary.test.cjs` passed 45 tests.
- `node scripts/verify-suite.cjs` passed 158 checks with 0 failures.
- `node scripts/verify-configmanager.cjs` passed 63 tests and checked 202 sources.
- The required Python SDK/server gate passed 51 tests; the Rust SDK core/beyond-ReAct gate passed 7 tests.
- `python3 codingagentlib/scripts/check_docs_index.py` indexed 586 nonignored SDK files with 0 broken relative links; `git diff --check` exited 0.

# SDK and VS Code CLI hardening — 2026-12-10

Fixed browser flow storage initialization for installed VS Code runs, restored
deleted files during workspace snapshot rollback, added the headless project
knowledge CLI and revision-bound Multiplexer approvals, and included the task
board in ConfigManager workspace archives. Added managed-script CLI lifecycle
coverage and made script deletion require a current native hash; native tool
failures now produce CLI failures. Fixed headless decision/judge routing for
string instructions, explicit empty-option validation, role-specific
environment-variable naming, and Multiplexer workspace initialization before
the task-run preflight. Preserved native task sessions when worktree cleanup is
refused, and added coverage for task worktree isolation and browser approval.
Added headless task scheduling and saved-question answers, plus interactive CLI
stop with process identity checks and termination escalation.

Observed verification:

- `npm run verify` from `codingagentlib/vscode/` built the native worker and passed 484 tests: 483 passed, 0 failed, 1 skipped.
- `node scripts/verify-suite.cjs` passed 158 checks with 0 failures.
- `node scripts/verify-configmanager.cjs` passed 60 tests; the inventory checked 197 sources. `python3 scripts/configmanager.py check-inventory` also checked 197 sources.
- `npm run package -- --target linux-x64` produced `rabbithole-linux-x64-0.30.0.vsix` with 303 files (6.2 MB).
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code npm run test:installed-flow` passed 15 scenarios in VS Code 1.148.0 on Linux x64, including approval-gated browser execution in Chrome.
- The required Python SDK/server gate passed 51 tests; the Rust SDK core/beyond-ReAct gate passed 7 tests.
- `git diff --check` exited 0.

## Unit-test follow-up — 2026-12-10

Fixed the headless CLI option helper initialization so route validation no
longer accesses it before initialization. Reviewed the current configuration
owners and refreshed the ConfigManager source digests.

Observed verification:

- `npm test` from `codingagentlib/vscode/` passed 500 tests: 499 passed, 0 failed, 1 skipped.
- `node scripts/verify-suite.cjs` passed 158 checks with 0 failures.
- `node scripts/verify-configmanager.cjs` passed 62 tests and checked 201 sources.
- `node --test codingagentlib/vscode/test/cli.test.cjs` passed 4 tests.
- The required Python SDK/server gate passed 51 tests; the Rust SDK core/beyond-ReAct gate passed 7 tests.
- `python3 codingagentlib/scripts/check_docs_index.py` indexed 584 nonignored SDK files with 0 broken links; `git diff --check` exited 0.

# Independent protocol SDK interoperability — 2026-12-08

Historical record: the local protocol and app-format qualification harnesses
and source-digest scripts were removed on 2026-12-09. Commands below document
checks observed before removal and cannot be rerun from the current tree.

Ran independent MCP, A2A and ACP peers against the checked-in SDK/server
implementations, including the Agent Multiplexer board MCP adapter. MCP passed
with `mcp==1.28.1` over stdio and Streamable HTTP at protocol `2025-11-25`,
including origin authorization, denied writes, invalid-session rejection and
reconnect. A2A passed both directions with `a2a-sdk[http-server]==1.3.1` using
its official v0.3.0 compatibility transport; it exercised typed messages,
send/get, auth, malformed parameters and terminal cancellation rejection. ACP
passed with `@agentclientprotocol/sdk==2.9.1` against both production JavaScript
and Python server adapters, including streamed updates, cancellation and a
successful subsequent turn. The Multiplexer board adapter passed against
`@modelcontextprotocol/sdk==1.32.2` at protocol `2025-11-25`, covering its six
scoped tools, draft attribution, idempotency, stale and cross-identity write
rejection, active-work and closed-workspace gates, comments, pending handoff,
receipt privacy/persistence, invalid-token handling, revocation and no queue/run
execution.
The official MCP v2 client `@modelcontextprotocol/client==2.5.0` also passed
modern `2026-07-28` discovery, protocol negotiation, per-request metadata, tool
listing and structured board reads against the production bridge.

Observed verification:

- `npm ci --prefix qualification/protocols` succeeded; `npm audit --prefix qualification/protocols` reported 0 vulnerabilities after refreshing the compatible lockfile fix.
- `PYTHONPATH=. /tmp/codex-protocols-venv/bin/python qualification/protocols/mcp_interop.py /tmp/mcp-interop-report.json` passed.
- `PYTHONPATH=. /tmp/codex-protocols-venv/bin/python qualification/protocols/a2a_interop.py /tmp/a2a-interop-report.json` passed.
- `QUALIFICATION_PYTHON=/tmp/codex-protocols-venv/bin/python node qualification/protocols/acp-interop.mjs /tmp/acp-interop-report.json` passed for both language adapters.
- `node qualification/protocols/multiplexer-mcp-interop.mjs /tmp/multiplexer-mcp-interop-report.json` passed the production bridge and `MultiplexerViewProvider` integration.
- `python3 qualification/protocols/source_digest.py /tmp/protocol-source-report.json` recorded commit `de09e003479f047d3fbb32059a8b7aced45bfc1b` and SHA-256 `f2c6235c356eff09fafedeaa7c7a6ad301d6e2268a09909deac2491e65437486` over 655 Git-visible `codingagentlib/`, `server/`, and `qualification/protocols/` paths, including deleted markers and excluding ignored dependencies/build outputs.
- `git diff --check` exited 0.

A2A now also passes an official JavaScript v1.0 client against the production Python server. Streaming, task listing, push notifications, cross-platform behavior and remote CI remain open. The Multiplexer adapter passed independent MCP peers at `2025-11-25` and `2026-07-28`. These are local Linux results, not cross-platform editor evidence or remote CI reports. The local harness instructions were removed with the qualification folder.

## A2A v1.0 follow-up — 2026-12-09

Added the Python relay's A2A v1.0 Agent Card and synchronous JSON-RPC endpoint,
while retaining the v0.3 endpoint. The independent official JavaScript SDK
discovered the v1 card and exercised `SendMessage`, `GetTask`, and terminal
`CancelTask` rejection over HTTP.

Observed verification:

- `python3 -m unittest codingagentlib.test_react_protocols.ReactProtocolsTests.test_a2a_nested_react_delegation codingagentlib.test_sdk_packages` ran 6 tests, `OK`.
- `PYTHONPATH=. /tmp/tlal-protocol-qualification/bin/python qualification/protocols/a2a_interop.py /tmp/a2a-interop-rq4-refresh.json` passed for wire versions `0.3.0` and `1.0`, including official v0.3 client directions, v1.0 JavaScript client, version negotiation and explicit stream rejection.
- `python3 qualification/protocols/source_digest.py /tmp/a2a-source-rq4-refresh.json` recorded source commit `de09e003479f047d3fbb32059a8b7aced45bfc1b`, 656 scoped paths and SHA-256 `c536fcef82c4401b3b8c1a7faaa255b00a106515f2e4ff535b62d4833334a199`.
- `python3 codingagentlib/scripts/check_docs_index.py` reported 528 SDK files indexed and 0 broken links.

A2A streaming, task listing and push notifications remain unsupported; JavaScript
and Rust SDK helpers retain their v0.3 contracts.

## VS Code native Workflow Designer — 2026-12-09

RabbitHole exposes its native visual workflow editor as **Workflow Designer**
from the More actions menu and Command Palette. The VS Code extension no longer
contains AutomatiX-specific workflow interchange; native workflow JSON and
Multiplexer Flow JSON remain available.

Observed verification:

- `node --test test/panel.test.cjs test/multiplexer-model.test.cjs` from `codingagentlib/vscode/` passed 65 tests (65 passed, 0 failed), including command-event opening, native JSON import/save, and rejection of unrelated graph formats.
- `node --test test/multiplexer-view.test.cjs` from `codingagentlib/vscode/` passed 65 tests (65 passed, 0 failed), including native Flow JSON file actions.
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code npm run test:editor-host` from `codingagentlib/vscode/` passed in VS Code 1.148.0 on Linux x64. The development extension registered and invoked the Workflow Designer command; the host also passed activation, diagnostics/attachments, native verification, and ZIP export. This was not an installed VSIX check.
- `node --check` passed for the changed extension, panel, Multiplexer model/view, and test files; the VS Code manifest parsed as JSON; `git diff --check` exited 0.

# App format qualification progress — 2026-12-08

Historical record: app-format test outcomes below remain as observed. The
source-digest commands are retained as history; their scripts were removed on
2026-12-09 and cannot be rerun from the current tree.

Ran app-specific checks for CNCF landscape JSON/SVG/YAML/PNG formats, muxiX
task-board JSON, codeiX, colabriX, formiX, graphiX, markiX, mindiX, photiX, projectiX, sheetiX, textiX, automatextiX and the shared native Project ZIP
adapter. These checks cover only the formats listed here; the remaining formats are still open in
`APP-FORMAT-MATRIX.md`.

Observed verification on Linux x86_64 with Node v22.22.1, Python 3.14.4,
Playwright 1.65.1 and Chrome for Testing 159.0.8154.6:

- `NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/cncfiX/browser-test.cjs` printed `PASS cncfiX formats: JSON/SVG/YAML import, native edit, export and reopen; YAML loss limits; high-DPI PNG dimensions and browser decode.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node shared-suite/project-zip-browser-test.cjs` printed 19 `PASS` lines: markiX, formiX, cncfiX, mergiX, colabriX, designiX, photiX, vidiX, graphiX, textiX, sheetiX, automatextiX, reportiX, presentiX, sketchiX, mindiX, projectiX, plus the Sketch and Shape editor pages. Each route now exercises Project ZIP import → native workspace-adapter edit → export → reopen, exact state comparison, malformed import isolation, virtual-disk restore and mobile dialog sizing.
- The Project ZIP check initially timed out on muxiX. Inspection confirmed muxiX exposes task-board JSON and does not initialize `SuiteWorkspaceAdapter`; the runner now excludes shelliX, codeiX and muxiX, which use app-specific session/project/board formats.
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/muxiX/format-browser-test.cjs` printed `PASS muxiX JSON: import → native edit → export → reopen; scheduled work imports as a draft and never auto-runs.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/sheetiX/format-browser-test.cjs` printed `PASS sheetiX formats: JSON full workbook and XLSX supported sheets/formulas/styles survive import → native edit → export → reopen; CSV preserves quoted values and native edits with documented one-sheet/value-only limits.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/textiX/format-browser-test.cjs` printed `PASS textiX formats: JSON and HTML rich content, Markdown headings/lists, and plain-text values survive import → native edit → export → reopen within each format’s documented limits.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome PYTHON=/tmp/textix-docx-venv/bin/python node webapps/textiX/docx-browser-test.cjs` printed three `PASS` lines, including `PASS: DOCX import → native edit → export → reopen preserves imported headings, bold text, lists, table and page break; local/virtual exchange, images, Undo and atomic invalid import also passed.` The isolated test environment used Python 3.14.4 and `python-docx` 1.2.0.
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/textiX/pdf-browser-test.cjs` printed `PASS: independent PDF text import → native edit → image-rendered PDF export → lossy page-image reimport, with corrupt-file atomicity and Undo.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/markiX/format-browser-test.cjs` printed `PASS markiX formats: Markdown, RST and native JSON import → native edit → export → reopen preserve tested content; HTML is a safe export-only reading copy and TXT is import-only.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/automatextiX/format-browser-test.cjs` printed `PASS automatextiX JSON: import → native step edit → export → reopen preserves graph IDs, connections, node configuration and edited input; importing the workflow never runs it.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/codeiX/format-browser-test.cjs` printed `PASS codeiX formats: imported HTML/CSS/JS source survives native edits, individual file download/reimport, JSON backup reopen and ZIP reopen with exact file paths and contents.`
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/mindiX/format-browser-test.cjs` printed `PASS mindiX JSON: import → native topic, note and owner edits → JSON backup → reopen preserves hierarchy, relationships and full task details.`
- `NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/formiX/browser-test.cjs` printed `PASS formiX: desktop launch, 12 local math templates, editing/undo/reorder, invalid TeX handling, standalone SVG/LaTeX/JSON exports and imports, reviewed Project ZIP, virtual-disk exchange, reviewed AI edits/undo, schema, persistence, recovery and mobile layout; no external renderer requests.` This test additionally reopened the generated LaTeX notebook and asserted the formula sources and reopened formiX SVG metadata.
- `BASE_URL=http://127.0.0.1:8032 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/colabriX/browser-test.cjs` printed `PASS colabriX local editing, exports, project ZIP, AI review and draft persistence without Google integration.` The check now asserts all five export types and performs native JSON import → board edit → JSON export → reopen.
- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/graphiX/format-browser-test.cjs` printed `PASS graphiX SVG/PNG: import → native fill edit → SVG export → reopen preserves supported shape/style; PNG is decoded at the exact artboard dimensions.`
- `BASE_URL=http://127.0.0.1:8033 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/projectiX/format-browser-test.cjs` printed `PASS projectiX XML/JSON: native edit → export → reopen preserves task IDs, hierarchy, notes, resources and dependencies; XLSX/SVG/draw.io exports retain their documented schedule or diagram content.`
- `python3 webapps/projectiX/format-validation.py /tmp/projectix-format` printed `PASS projectiX artifacts: independent XML/JSON, SVG, draw.io and XLSX semantics.`
- `BASE_URL=http://127.0.0.1:8034 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/photiX/format-browser-test.cjs` printed `PASS photiX PNG/JPEG/WebP: import → native fill → same-format export → reimport preserves dimensions and decoded output; JSON preserves source pixels and recipe through import → edit → export → reopen.`
- `node --check` passed for both new format browser checks; `python3 -m py_compile webapps/projectiX/format-validation.py` and `git diff --check` exited 0.
- `python3 qualification/app-formats/source_digest.py /tmp/app-format-source-report.json` recorded commit `de09e003479f047d3fbb32059a8b7aced45bfc1b` and SHA-256 `8474fbc20ac98f1bad9309287898310d7a3eebb79caf90949f04ee0c0781a798` over 649 Git-visible `server/`, `shared-suite/`, `webapps/` and `qualification/app-formats/` paths, including two deleted markers and excluding ignored dependencies/build outputs.
- `node --check` passed for all three browser qualification scripts; `git diff --check` exited 0.

The verified per-format and remaining open items are recorded in
[APP-FORMAT-MATRIX.md](APP-FORMAT-MATRIX.md). The CNCF YAML limit checks assert
loss of architecture notes, OSS flag, non-CNCF maturity, item IDs, category
color, subtitle and layout settings. PNG is a decoded flattened poster, not an
in-app import format.

## mergiX format follow-up — 2026-12-09

Extended the production browser flow with a full native comparison JSON
download/import round trip after a folder-based three-way merge. The restored
comparison matched the exported project state exactly. Existing assertions in
the same flow verified relative folder paths, UTF-8 text result bytes, binary
bytes in selected ZIP output, deletion records, and draft/recovery behavior.
Folder import does not claim to preserve empty directories, permissions,
symlink identity or timestamps; three-way text merging remains line-based.

Observed verification on Linux x86_64 with Node v22.22.1, Playwright 1.65.1
and Chrome for Testing 159.0.8154.6:

- `NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/mergiX/browser-test.cjs` printed `PASS mergiX browser: folder-root pairing, text/binary comparison, hunk/manual merge, source preservation, draft round-trip, scoped semantic AI and reviewed merge/Undo/stale gates, explicit ZIP deletions, shared native workspace and mobile layout.`
- `node --check` passed for the designiX, reportiX, shelliX and presentiX format browser checks and the mergiX browser test; `git diff --check` exited 0.
- `python3 codingagentlib/scripts/check_docs_index.py` reported 528 SDK files indexed and 0 broken links.
- `python3 qualification/app-formats/source_digest.py /tmp/app-format-source-report.json` recorded source commit `de09e003479f047d3fbb32059a8b7aced45bfc1b`, 653 scoped paths and SHA-256 `e279cc52d1c8a746ca5b97afbed64c68d2b32d1835b145a029bc54764393846a`.

## vidiX media and project format follow-up — 2026-12-09

Strengthened the vidiX browser checks to compare a full native JSON
import/edit/export/reopen snapshot including embedded media, assert rendered PNG
dimensions and a decoded pixel, and verify imported SVG/PNG media dimensions
and script isolation. Existing checks independently decode the generated GIF,
SVG and WebM, reimport GIF/WebM, verify GIF frame changes and video duration,
and round-trip the project through local and virtual storage. MP4 remains
conditional on browser MediaRecorder support and was not exercised here.

Observed verification on Linux x86_64 with Node v22.22.1, Playwright 1.65.1
and Chrome for Testing 159.0.8154.6:

- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/vidiX/browser-test.cjs` printed `PASS: timeline editing/history/persistence, real GIF/SVG/PNG/WebM export, media reimport, project local/virtual round trip, atomic rejection, AI review/apply/Undo and mobile layout.`
- `node --check webapps/vidiX/browser-test.cjs` and `git diff --check` exited 0.
- `python3 qualification/app-formats/source_digest.py /tmp/app-format-source-report.json` recorded source commit `de09e003479f047d3fbb32059a8b7aced45bfc1b`, 653 scoped paths and SHA-256 `9ce9b1f9ed432b76d3de9931b4d61927c17427769bffa92d2fdc5025d595025d`.

## sketchiX diagram and artwork format qualification — 2026-12-09

Added a UI-level format workflow for all seven main diagram formats. Each
fixture was imported, changed through the native label editor, exported by the
application and reopened with exact model equality. Both the freehand sketch
and shape editors passed JSON/SVG round trips after a native name edit; PNG
dimensions and decoded red-pixel output were checked. Existing independent
interchange checks cover compressed draw.io, generic SVG/PlantUML, changed
metadata fallback, and generated/independent PPTX/VSDX with native connectors.
Generic format subsets and first-page/slide limits remain as documented.

Observed verification on Linux x86_64 with Node v22.22.1, Playwright 1.65.1,
Chrome for Testing 159.0.8154.6, Python 3.14.4, `python-pptx==1.0.2` and
`vsdx==0.6.1`:

- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/sketchiX/format-browser-test.cjs` printed `PASS sketchiX draw.io/SVG/SysML v2/PlantUML/PPTX/VSDX/JSON and both artwork editors: native edits survive import/export/reopen; PNG output dimensions and decoded pixels match.`
- `/tmp/presentix-format-venv/bin/python webapps/sketchiX/office-validation.py create` printed `Created independent PPTX and Visio-library fixtures in /tmp.`
- `BASE_URL=http://127.0.0.1:8031 CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules node webapps/sketchiX/interchange-test.cjs` passed native editable round trips for draw.io, SVG, PlantUML, PPTX, VSDX and JSON; it also printed `PASS: native compressed draw.io, SVG transforms/safety, PlantUML subset/directive isolation, changed metadata and native PPTX/VSDX without metadata.`
- `/tmp/presentix-format-venv/bin/python webapps/sketchiX/office-validation.py validate` printed `PASS: independent libraries read editable PPTX/VSDX shapes; native connectors and Visio endpoint relationships are present.`
- `node --check` passed for both sketchiX browser checks; `git diff --check` exited 0.
- `python3 qualification/app-formats/source_digest.py /tmp/app-format-source-report.json` recorded source commit `de09e003479f047d3fbb32059a8b7aced45bfc1b`, 654 scoped paths and SHA-256 `351600d361cf69f25566b3e0b612dc579c8790549cbc046d6dc32e74ecd4d8c0`.

## designiX per-format qualification — 2026-12-09

Added `webapps/designiX/format-browser-test.cjs` and updated the format matrix.
The production editor passed native JSON and brand-kit import → native edit →
export → reopen checks. The check inspected SVG page, shape and wrapped-text
semantics; decoded PNG, JPEG and WebP dimensions and representative pixels;
rendered both PDF pages to verify raster pixels and dimensions; and inspected
the per-page SVG/PNG entries in the visual ZIP. This does not make the visual
exports editable project formats.

Observed verification on Linux x86_64 with Node v22.22.1, Playwright 1.65.1 and
Chrome for Testing 159.0.8154.6:

- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/designiX/format-browser-test.cjs` printed `PASS designiX native JSON and brand-kit import/edit/export/reopen; SVG semantics; PNG/JPEG/WebP decoded pixels; two-page raster PDF; and per-page SVG/PNG ZIP contents.`
- `node --check webapps/designiX/format-browser-test.cjs`, `git diff --check`, and `python3 codingagentlib/scripts/check_docs_index.py` passed; the docs index reported 528 SDK files and 0 broken links.
- `python3 qualification/app-formats/source_digest.py /tmp/app-format-source-report.json` recorded source commit `de09e003479f047d3fbb32059a8b7aced45bfc1b`, 652 scoped paths and SHA-256 `76d31e4dbe072d2e83cc1c6af6f021ebb255c43eb89f87f3237521c5e1909d7d`.

The updated `APP-FORMAT-MATRIX.md` retains the documented distinction between
editable native JSON, a limited palette/font brand kit, and flattened visual
exports. Other app formats still listed as open remain unqualified.

## reportiX per-format qualification — 2026-12-09

Added `webapps/reportiX/format-browser-test.cjs` and updated its format-matrix
row. The production editor reopened a full research backup and a report JSON
package with source snapshots and citations after native metadata edits. The
check verified that HTML is self-contained and script-free, Markdown retains
claims/table/chart values/source links, and browser-generated print/PDF retains
searchable report text. Research and report content came from a fixed local
fixture; no crawler or model provider was called.

Observed verification on Linux x86_64 with Node v22.22.1, Playwright 1.65.1 and
Chrome for Testing 159.0.8154.6:

- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/reportiX/format-browser-test.cjs` printed `PASS reportiX research backup JSON and report JSON import/edit/export/reopen; self-contained cited HTML; Markdown claims, table/chart values and sources; searchable browser PDF output.`
- The run used `python3 server/server.py --bind 127.0.0.1 --port 8031` as its local static/relay host.
- `node --check webapps/reportiX/format-browser-test.cjs` passed.

## shelliX editable JSON format qualification — 2026-12-09

Expanded `webapps/shelliX/format-browser-test.cjs` and qualified the remaining
shelliX formats. The production interface now round-trips app-scoped command
snippets after native edit and prompt workflows after native metadata edits;
placeholder insertion remains an unsent goal draft. A deterministic mock
session verified complete session-audit JSON, filtered-history JSON,
offline-review HTML with embedded audit, command-inventory JSON/CSV with
formula-injection protection, quality-baseline import/export and comparison
JSON after a removed finding. The mock API log contains only health, session
list and session read operations; no command or AI request was sent.

Observed verification on Linux x86_64 with Node v22.22.1, Playwright 1.65.1 and
Chrome for Testing 159.0.8154.6:

- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/shelliX/format-browser-test.cjs` printed `PASS shelliX command-snippet and prompt-workflow JSON import/edit/export/reopen; literal placeholders insert as an unsent draft and no command/session execution starts.`
- The same run printed `PASS shelliX session-audit JSON, filtered-history JSON, offline-review HTML, command-inventory JSON/CSV, and quality-baseline import/export/comparison; no runtime command was executed.`
- `node --check webapps/shelliX/format-browser-test.cjs`, `git diff --check` and `python3 codingagentlib/scripts/check_docs_index.py` passed; the SDK index reported 528 files and 0 broken links.
- `python3 qualification/app-formats/source_digest.py /tmp/app-format-source-report.json` recorded source commit `de09e003479f047d3fbb32059a8b7aced45bfc1b`, 654 scoped paths and SHA-256 `7eb99b93c215d112bd326f29d9bff129f377750714c10d084c205a179d78018d`.

## presentiX native JSON and PPTX qualification — 2026-12-09

Added `webapps/presentiX/format-browser-test.cjs` for complete editable-deck
JSON and corrected the format matrix to match the guide: presentiX imports
raster/SVG images but does not advertise SVG or PNG slide exports. The existing
production browser flow also passed its PPTX export/open/re-import checks and
the independent PPTX fixture import. Exported OOXML was opened with
`python-pptx==1.0.2`, checking text, notes and slide relationships. The
matrix records the static appearance-import and SVG-to-PNG limits.

Observed verification on Linux x86_64 with Node v22.22.1, Playwright 1.65.1,
Chrome for Testing 159.0.8154.6 and Python 3.14.4:

- `BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/presentiX/format-browser-test.cjs` printed `PASS presentiX native JSON full-deck import/edit/export/reopen preserves slide order, editable objects, text, dimensions and speaker notes.`
- Created `/tmp/presentix-format-venv` and installed `python-pptx==1.0.2` there for the documented independent reader.
- `PATH=/tmp/presentix-format-venv/bin:$PATH BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/presentiX/browser-test.cjs` printed the independent `python-pptx` validation and `PASS: slide editing, drag, history, images, ordering, presentation, persistence, independent PPTX import/export validation, notes, atomic invalid import and reviewed AI edits/Undo.`
- `node --check webapps/presentiX/format-browser-test.cjs` passed.

# Coding Agent SDK gap closure and Agent Multiplexer — 2026-12-08

Implemented portable Wisper archives, phase-scoped guardrails, RAG and generic
tracker integrations, and the VS Code Agent Multiplexer. Removed the retired
trackiX evidence export/watch path. The current SDK and Multiplexer
implementation is covered by the observed checks below. The tested independent
protocol paths are recorded above. Remaining release qualifications for live
providers, app-format rows still open in `APP-FORMAT-MATRIX.md`, other operating
systems/editors, host-failure cleanup and remote CI provenance remain open.

Observed verification:

- `npm test --prefix codingagentlib/vscode` passed 443 tests, with 1 skipped.
- `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 65 tests; the production-markup Chromium Multiplexer fixture printed `PASS`.
- The exact VSIX at `/tmp/rabbithole-codex-final.vsix` (6,294,813 bytes; SHA-256 `123d20308e5329e0538d653ca1f66f416d2ffe54f53f5a12cad6d0858085e101`) passed 15 installed-host checks on Linux x64 / VS Code 1.148.0 using a deterministic provider. This does not score a live model provider.
- The required Python SDK/server gate passed 51 tests; `python3 -m unittest server.tracker_mcp_bridge_test` passed 4.
- Rust SDK core/beyond-ReAct passed 7 tests, Rust Wisper passed 3, and the Rust tracker MCP suite passed 9. JavaScript Wisper/tool-routing passed 2; the additional Python SDK/Wisper/core run passed 14.
- The initial `node scripts/verify-suite.cjs` run completed 158 checks with 1 configmanager source-digest failure; the initial docs-index check also found a stale inventory count.
- `git diff --check` exited 0.

Follow-up verification: reviewed the existing tracker and RAG persistence owners,
refreshed the configmanager source digests, and `node scripts/verify-configmanager.cjs`
passed with 186 sources checked and 58 tests. The 25-provider profile tests now
derive expectations from `server/relay_config.py` instead of assuming the former
six-provider catalogue. The temporary source-digest fixture now creates its
nested app path. The rerun of `node scripts/verify-suite.cjs` completed 158
checks with 0 failures. `python3 codingagentlib/scripts/check_docs_index.py`
reported 528 existing nonignored SDK files indexed, matching inventory count,
and 0 broken relative links. `git diff --check` exited 0.

The repository-required SDK integration documentation and configmanager
maintenance skill files are absent from this checkout and the configured skill
roots. Their workflow-specific instructions were unavailable; the README index
checker, configmanager inventory review, and verification gates were applied
directly.

# VS Code Multiplexer scoped permissions — 2026-12-08

Changed the permission controls to one target scope at a time: Global,
Workspace, Selected task, or New task. The edit, command/tool, and run
auto-approval controls now write to that target. Workspace and New task values
support per-field inheritance; new-task defaults are persisted and applied to
new drafts.

Observed verification:

- `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 60 tests (60 passed, 0 failed).
- `CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` printed `PASS multiplexer production webview`.
- `node --check codingagentlib/vscode/src/multiplexer-view.cjs && node --check codingagentlib/vscode/media/multiplexer.js && node --check codingagentlib/vscode/test/multiplexer-view.test.cjs && node --check codingagentlib/vscode/test/multiplexer-browser.cjs && git diff --check` passed.
- `node scripts/verify-configmanager.cjs` exited 1 and requested inventory/bridge review for 18 changed source files, including `codingagentlib/vscode/src/multiplexer-view.cjs`. The inventory baseline was not refreshed.

Installed VS Code behavior remains unqualified.

# Wisper portable conversation schema — 2026-12-08

Added the versioned `wisper-conversation/v1` archive contract and JSON Schema,
with JavaScript, Python and Rust validators, legacy suite archive migration,
SDK session projection, and shared chat import/export. Imports remain inert
reference history; default suite-chat exports omit hidden provider requests and
full app snapshots. Explicit SDK session projections retain native events, which
may include workspace observations. Round-trip projection retains typed content
blocks, message and attachment identities, interactions, and imported event
metadata.

Observed verification:

- `node --check codingagentlib/javascript/wisper.js && node --check shared-ai/chat.js && node --check shared-agent/ui.js && node codingagentlib/javascript/wisper-test.cjs` passed; the Wisper test printed `PASS`.
- `python3 -m unittest codingagentlib.test_sdk_packages codingagentlib.test_wisper codingagentlib.test_docs_index` passed 9 tests.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react --test wisper` passed 10 Rust tests (6 core, 1 beyond-ReAct, 3 Wisper).
- An isolated local relay plus `env NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome BASE_URL=http://127.0.0.1:8013 node shared-ai/conversation-browser-test.cjs` passed legacy/Wisper import, attachment and opaque-content round-trip, interaction retention, undo, and non-application checks.
- `git diff --check` passed.
- `node scripts/verify-suite.cjs` completed 160 checks with 13 failures. Failures included configuration-inventory drift, a timed-out multiplexer-view test, app-count assertions expecting 26 while the current suite has 22, and shared-suite action/catalogue checks. The Wisper-specific checks above passed.
- The repository Python SDK/server gate completed 60 tests with 4 failures, all in `server.skill_catalog_test` (stale 26-app assertion and existing profile/history state expectations); the Wisper, SDK package and docs-index tests passed in the separate 9-test run.

These gates report the current checkout; they do not qualify live providers or all app formats.

# VS Code Agent Multiplexer Fleet, attention, and board — 2026-12-06

Added independent Fleet and Attention needed tabs, removed the Fleet and board
task display caps/inner lane scrolling, and updated the README screenshots and
concept diagram. The agent group test now uses the packaged native worker built
by the extension verification command.

Observed verification: `npm run verify` built and packaged the `linux-x64`
worker, then passed 435 tests (434 passed, 1 skipped). The six reported
regression suites passed 32/32 tests; `node --test test/agent-group.test.cjs`
passed 10/10; the multiplexer panel and view suites passed 90/90; and
`node test/multiplexer-browser.cjs` passed its Fleet, attention, board,
interaction, and 390 px layout checks. The SVG parsed as XML and was rendered
for visual inspection. `git diff --check` passed. Browser verification used the
local Chromium 1255 executable; this does not qualify packaged VS Code behavior
across supported versions.

No app or suite tests were run.

# VS Code global task template editor — 2026-12-06

Added detailed editing for saved global task templates using the task
configuration form, with a template-specific save operation. Saving retains the
template ID, validates duplicate names, and does not change board tasks or run
work. Documented the workflow in the VS Code extension README.

Observed verification: `node --test test/multiplexer-view.test.cjs` passed
55/55 tests, including template field updates and duplicate-name rejection.
`CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node test/multiplexer-browser.cjs`
passed the detailed template editing flow. `node --check media/multiplexer.js`
and `git diff --check` passed.

# Suite app retirement — 2026-12-08

Removed trackiX and schematiX from the 22-app registry, desktop package,
server project support, catalogues, prompt workflows, current app and format
inventories, and local app assets. The active registry now contains 20 apps.
The VS Code task tracker connector is documented as an optional Rust MCP source.
No app or suite tests were run for this retirement. Observed checks on 2026-12-08: `cargo check --locked --manifest-path mcp-server/rust/Cargo.toml` finished successfully; `node --check` passed for the Multiplexer model, view, and webview; `python3 -m py_compile server/tracker_mcp_bridge.py server/server.py server/projects.py server/skill_catalog.py` exited 0; `git diff --check` exited 0; the registry probe printed `registered apps: 20` and `retired apps present: false`. No test suites were run and historical test totals were not recomputed.

# Parallel singlepageapps integration — 2026-12-04

Integrated the newer multiplexer/task-template and automatextiX workflow code,
plus rstiX visual markup editing. Preserved JitApps muxiX board import/export
in the merged multiplexer.

Observed verification: no test, browser or package commands were run for this
integration in the JitApps checkout. `./configmanager.sh check-inventory` was
run and reported source drift requiring review across existing and integrated
persistence owners; the inventory baseline was not refreshed. The combined
changes remain unqualified; earlier entries below describe prior source states only.

# VS Code task worktree filename preservation — 2026-12-02

Changed the shared Git helper to remove only a terminal line ending instead of
trimming stdout. This preserves exact leading and trailing spaces in NUL-delimited
path output used by worktree inspection and the task file browser.

Observed verification: `node --test codingagentlib/vscode/test/task-worktrees.test.cjs codingagentlib/vscode/test/task-worktree-run.test.cjs` passed 8 tests, including names with leading and trailing spaces on this Linux host. `./configmanager.sh check-inventory` reported the reviewed task-worktrees signature as current and listed ten other changed source signatures for review. This does not qualify filename behavior on Windows or external provider/worktree workflows.

# VS Code task hunk paths with spaces and Unicode — 2026-12-02

Updated Git diff header parsing and selected-patch reconstruction so hunk review
and adoption can retain filenames that contain spaces or UTF-8 characters. The
parser rejects ambiguous headers and unsafe path components; apply still checks
the complete selected patch against a clean base before changing the index.

Observed verification: `node --test codingagentlib/vscode/test/task-worktrees.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 35 tests, including end-to-end adoption of a filename with a leading space and non-ASCII character. `git diff --check` passed. This does not qualify every Git quoting convention or cross-platform filesystem behavior.

# VS Code task file browser bounded scan — 2026-12-02

Task file listing now checks metadata with bounded concurrency, caps each scan
at 5,000 Git path candidates and caps displayed results at 1,000. The response
and UI disclose truncation at either boundary, including worktrees with many
missing tracked paths.

Observed verification: `node --test codingagentlib/vscode/test/task-worktrees.test.cjs codingagentlib/vscode/test/task-worktree-run.test.cjs` passed 10 tests, including a 1,101-file fixture that confirmed the 1,000-result cap and truncation flag. `git diff --check` passed. This does not benchmark every filesystem or qualify Windows behavior.

# VS Code multiplexer shutdown cleanup — 2026-12-02

Extension deactivation now stops the multiplexer queue, aborts active serial and
parallel CLI work, stops active built-in work through its controller, waits for
run callbacks and persistence to settle, and prevents a pending CLI approval
from launching after shutdown begins. CLI cancellation is saved as a task
receipt/status before extension services close.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/multiplexer-cli.test.cjs` passed 34 tests, including active serial CLI shutdown, approval/shutdown races, and queue drain with later tasks left queued. `node --check` passed for `extension.cjs` and `multiplexer-view.cjs`; `git diff --check` passed. This does not qualify every VS Code host termination mode or Windows process-tree behavior.

# VS Code task graph edit atomicity — 2026-12-02

Queue, schedule and run shortcuts now build and validate a candidate board
before replacing in-memory or persisted state. A rejected dependency cycle
leaves the previous task graph intact and runnable.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 31 tests, including cyclic edits through queue, schedule and run actions with in-memory and persisted-state assertions. `git diff --check` passed. This covers the editor host model paths; it does not qualify every interaction in the packaged VSIX.

# VS Code task graph prerequisite archive guard — 2026-12-02

Tasks referenced by dependent nodes can no longer be deleted or archived until
the dependency edges are removed. The host enforces this for direct requests;
the canvas disables Archive and explains the dependency constraint.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 31 tests, including delete/archive rejection while a queued dependent references the task. `NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` passed graph editing, prerequisite archive UI, queue controls, and responsive layout checks. JavaScript syntax and `git diff --check` passed. This does not qualify packaged VSIX behavior across supported VS Code versions.

# VS Code CLI graph outputs and root-branch batching — 2026-12-02

External CLI tasks now retain a redacted UTF-8 output tail bounded to 4 KB in
the task result summary. Downstream graph tasks receive it as untrusted
prerequisite context. Opt-in CLI batching remains capped at eight but can now
run consecutive dependency-free CLI root nodes together even if their graph
also contains later dependent nodes; dependency-linked CLI nodes wait for their
prerequisites and use the serial path. The UI warns that persisted task output
may include project data and is included in portable task-board archives.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-cli.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 38 tests, including redaction, UTF-8 and 4 KB bounds, two parallel CLI graph roots, downstream result delivery, batch limits and prerequisite failure behavior. `node --check` passed for the CLI runner, extension and multiplexer view; `git diff --check` passed. This does not qualify every provider CLI output format or native provider quota behavior.

Observed browser verification for CLI graph output: `NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the task graph, CLI configuration, native tool allowlist, and 390 px layout flow.

# VS Code task graph readiness feedback — 2026-12-02

Dependent task cards now explain graph readiness per node: active or queued
prerequisites are shown as waiting, failed/cancelled/interrupted prerequisites
show a blocking reason, and completed prerequisites without output are called
out separately. This makes queued downstream work explain its state where the
user edits and reviews the graph.

Observed verification: `NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the waiting, blocked-with-reason and missing-result-summary assertions along with graph editing and the 390 px layout. `node --check codingagentlib/vscode/media/multiplexer.js`, `python3 codingagentlib/scripts/check_docs_index.py`, and `git diff --check` passed. This is webview fixture evidence, not a packaged VSIX host qualification.

# VS Code Agent Multiplexer Fleet — 2026-12-02

Added a read-only task Fleet at the top of the VS Code multiplexer. It
aggregates the existing task boards from up to 50 open projects, displays up to
500 tasks, prioritizes interrupted/failed/paused work, and separates completed
review candidates, running work and idle tasks. Filters update counts; opening a
row switches to its still-open project and selects the task. Corrupt boards and
project/task cap omissions are disclosed. The Fleet makes no agent request and
does not resume tasks.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/task-worktrees.test.cjs` passed 23 tests, including cross-project aggregation, attention ordering and workspace navigation. `CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` passed Fleet filtering, row navigation messaging and the 390 px layout check. `node scripts/verify-suite.cjs` passed 176 checks with 0 failures, including configmanager inventory and its 58 tests across 185 sources. JavaScript syntax checks and `git diff --check` passed. This does not provide live provider question retrieval, closed-project scanning, mobile approvals or push notifications.

# VS Code task hunk adoption — 2026-12-02

Added a cross-task review view for bounded text hunks from ready Git worktrees.
Selected hunks are re-read from current task diffs, then applied together to a
clean base workspace index and working tree after explicit confirmation. No
commit, branch merge, or task cleanup occurs. Stale selections, unsafe or
unsupported paths, unsupported file operations, oversized patches, active runs,
and dirty base workspaces are rejected.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/task-worktrees.test.cjs` passed 22 tests, including host confirmation, two-worktree hunk adoption, no commit creation, stale selection and dirty-base rejection. `CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` passed hunk selection and adoption messaging plus the existing task configuration, run, workspace picker and 390 px layout checks. `./configmanager.sh check-inventory` checked 185 sources; `node scripts/verify-configmanager.cjs` passed 58 tests. `node scripts/verify-suite.cjs` passed 176 checks with 0 failures. JavaScript syntax checks and `git diff --check` passed. This does not implement wmux's full durable PTY fleet, phone approvals, bot service, usage quota recovery, or browser automation parity.

# rstiX visual structure editing — 2026-12-02

Extended the source-backed WYSIWYG toolbar with structural insertion for
headings, paragraphs, lists and code blocks, plus deletion of supported visual
blocks. The editor inserts only at the selected source-block boundary (or at
the end) using the existing document line ending. Source-only directives,
unknown roles, literal blocks and reference definitions are not rewritten.
Toolbar actions are keyboard accessible and resulting source remains in the
existing reviewed draft/apply flow.

Observed verification: `node rstiX/model-test.cjs` passed. With Playwright
temporarily installed outside the repository and system Chrome, `node
rstiX/document-editor-browser-test.cjs` passed RST/Markdown editing, complex
CRLF source preservation after insertion/deletion, keyboard activation, ZIP
import, and 390 px horizontal-overflow checks. `node --check` passed for
`document-editor.js` and `app.js`; `git diff --check` passed. Configmanager
review found only the existing RST project/draft persistence path; no new
storage owner, key, credential, or archive mapping was introduced. This is a
bounded visual subset, not complete Markdown or reStructuredText fidelity.

# automatextiX searchable step palette — 2026-12-02

Added a searchable command palette for workflow nodes, opened from the toolbar
or Ctrl/Command+Shift+P. Search matches step names and descriptions; selecting
adds a node at the canvas center and opens its existing configuration inspector.
The palette includes configured Agent task nodes and file/HTTP/condition steps,
so users can reach their rich tool, skill, model and permission settings without
searching the left-hand library. Search and focus state are transient; workflow
data retains its existing schema and persistence path.

Observed verification: automatextiX's Playwright browser fixture passed mouse
and keyboard palette opening, search and selection, configured Agent inspector
handoff, keyboard addition of a Delay node, and dialog bounds at 390 px. The
fixture also passed its maximum 50-node/100-edge import/render check in 15 ms
on this run, with zero node overlaps in the auto-layout check. Escape dismissed
the palette from both the search field and results. Configmanager passed 58 tests and reviewed 184 sources;
`node scripts/verify-suite.cjs` passed 175 checks with 0 failures.
`git diff --check` passed. This improves workflow authoring but does not
establish external-service or live Agent-provider qualification.

# automatextiX collision-aware canvas layout — 2026-12-02

Replaced the canvas Clean up placement pass with adjacency-based rank
calculation and collision-aware node placement. This handles disconnected
components without stacking them at the same origin and avoids repeatedly
scanning every connection to find predecessor ranks. The layout is a pure
engine operation, so the browser continues using the same workflow persistence
format and Undo/Redo history.

Observed verification: `node webapps/automatextiX/engine-test.cjs` passed, including a
three-component disconnected graph and an overlap check on a 50-node connected
workflow. `node webapps/automatextiX/performance-test.cjs` validated a 50-node/100-edge
DAG 1,000 times in 119.2 ms (0.119 ms per validation) on this run. The seven
focused automatextiX contract, agent, AI, command, and workspace-file test
commands passed. `node scripts/verify-suite.cjs` passed 175 checks with 0
failures, including configmanager coverage of 184 sources and 58 tests. The later temporary Playwright browser run exercised the full fixture at this
maximum graph size: import/render took 31 ms and Clean up reported 0 node
overlaps. Playwright was installed outside the repository; no project
dependency or lockfile was changed.

# VS Code parallel CLI multiplexer batches — 2026-12-02

Added opt-in bounded parallel execution for consecutive external CLI tasks in
the VS Code Agent Multiplexer. Before starting a two or three task batch, the
extension checks each task has a distinct prepared Git worktree with a clean
working tree and unchanged branch, then requests approval for every launch.
Declining any approval starts none. Each CLI task has its own output stream and
Stop control; a failure cancels batch siblings and prevents later queue work
from launching. A Stop request received during approval suppresses the batch.
Built-in tasks remain sequential because the native host has a single worker.
Git worktrees isolate files but do not sandbox a process from the operating
system or network.

Observed verification: focused VS Code multiplexer, CLI, model, and extension
tests passed 29 tests with 0 failures. The Chromium multiplexer webview fixture
passed its task configuration, approval, queue, workspace picker, and 390 px
layout checks. `node scripts/verify-configmanager.cjs` passed 58 tests and
checked 184 sources after review confirmed task records and CLI receipts remain
in the existing workspaceState owner; the parallel setting, controllers, and
output buffers are transient. `node scripts/verify-suite.cjs` passed all 175
checks with 0 failures. This verifies mocked CLI process behavior and the
extension UI bridge, not named live providers, hostile-process isolation,
cross-platform process behavior, or packaged VSIX release readiness.

# VS Code task worktree lifecycle — 2026-12-02

Added an explicit Git worktree lifecycle to the VS Code multiplexer. The board
can prepare a sibling-directory branch after a modal warning that uncommitted
base changes are excluded, inspect bounded status and changed paths, open a
bounded task diff, merge only when both sides are clean and base HEAD is
unchanged, and close only clean worktrees without force removal. Worktree
metadata is validated and persisted with the task. The extension runner starts
the native worker directly against the derived worktree path, without changing
VS Code's open workspace folders. It records that worktree root on the task so
session evidence export and reopen/resume use the correct native session store.

Observed verification: the focused command covering
`task-worktrees.test.cjs`, `task-worktree-run.test.cjs`, multiplexer model/view,
the extension host and worker lifecycle passed 26 tests with 0 failures.
The repository suite gate `node scripts/verify-suite.cjs` passed 175 checks
with 0 failures, including the configmanager verifier and extension host test.
`node scripts/verify-configmanager.cjs` passed 58 tests with 0 failures.
`python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react
codingagentlib.test_react codingagentlib.test_memory_architectures
codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness
codingagentlib.test_providers server.agent_skills_test
server.skill_catalog_test desktop-tauri/scripts/test_prepare.py` passed 51 tests
with 0 failures. `cargo test --locked --no-default-features --manifest-path
codingagentlib/rust/Cargo.toml --test core --test beyond_react` passed 7 tests
with 0 failures.
`python3 codingagentlib/scripts/check_docs_index.py` reports 447 SDK source
files indexed and 0 broken links; `git diff --check` passed. The extension host
test now creates a real temporary Git repository, prepares a task worktree
through the multiplexer UI bridge, starts the extension's built-in agent and
native worker with that worktree as its workspace, observes the agent write a
file there using a deterministic local model response, and reads the saved
native session from that root. It also checks the task's persisted session root
and selected provider route. The provider response is mocked, and the test does
not exercise live external model services or reload the worktree session through
the user-facing Inspect Session action. The task-board fixture separately checks
session-root persistence across board reload and inspection.

Known limitations: worktree creation currently requires a clean base workspace;
status bounds listed entries but does not indicate omitted status entries yet;
the diff dialog is a bounded Git patch snapshot rather than per-file browse;
merge conflicts are left to Git and preserved in place for manual resolution;
branch deletion, hooks policy, multi-root worktree registration, concurrent
workers and editor diagnostics scoped to worktrees remain unimplemented or
unqualified. Live external model execution and end-user session reopen from a
worktree still need qualification.

# Agent task interchange — 2026-12-02

The VS Code Agent Multiplexer now imports and exports version-1 muxiX task-board
JSON. Imports validate the selected file and bounded task data, use deterministic
IDs to skip repeats, reconcile personas/providers/skills with the active
workspace, and save tasks as drafts without starting an agent. Export also
marks every task as a draft and records mapping caveats; source session IDs are
references and cannot be resumed by the other runtime. View tests cover file
selection, JSON export, field mappings, duplicate import and the no-launch
boundary. `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 9 tests, and
`CHROMIUM_PATH=/usr/bin/google-chrome node
codingagentlib/vscode/test/multiplexer-browser.cjs` passed the 390 px webview
check. The actual VS Code 1.147.0 host check passed activation, commands,
multiplexer view open without launch, diagnostics, attachments, native
verification and ZIP export; it did not automate the native file-picker import
dialog. `node scripts/verify-suite.cjs --report
/tmp/verify-suite-muxix-vscode-interchange-clean.json` passed 175 checks with 0
failures. `node scripts/verify-configmanager.cjs` passed 58 tests, and
`./configmanager.sh check-inventory` covered 183 sources. Task interchange does
not provide shared live board state, external CLI agents, isolated worktrees,
parallel muxiX execution, scheduling, or merge operations. This is a tested
interchange slice, not full multiplexer production qualification.

# automatextiX Docker watchdog — 2026-12-02

Ran the flow-designer specification's pinned-image process-loss acceptance
against local image `tlal-agent-qualification@sha256:441b6bfb51953ef030dfcfcba420b6a43b8df895a9d753bfff736cbb196713b1`.
`python3 scripts/verify_docker_watchdog.py --image
tlal-agent-qualification@sha256:441b6bfb51953ef030dfcfcba420b6a43b8df895a9d753bfff736cbb196713b1`
passed: after the relay-side client was killed, the in-container watchdog
stopped the sleeping task and Docker removed its container. The initial attempt
exposed a race when an unrelated `suite-agent-*` container disappeared between
`docker ps` and `docker inspect`; the verifier now ignores that vanished
container and continues searching. A mocked regression check passed that race,
`python3 -m py_compile scripts/verify_docker_watchdog.py` passed, and the real
digest-pinned watchdog acceptance passed on retry. This qualifies the tested
local image only; every image proposed for release still needs this check.

# Agent multiplexer and workflow runtime — 2026-12-02

Latest muxiX execution slice: task queues now run sequentially after explicit
confirmation through the local durable Coding Agent runtime. The app resolves
exact-name skills to pinned hashes, checks selected tools against live trusted
permission metadata, validates named relay profiles and pins their identity, and
saves the durable session ID, result, failure and interrupted recovery state in
its existing local board. `node webapps/muxiX/model-test.cjs` and the muxiX Chromium test
passed; the latter covers explicit launch, permission denial before launch,
relay/skill pin mapping, saved result reload, recovery of an interrupted task
and a narrow viewport. `webapps/automatextiX/agent-task-runtime-test.cjs` passed the
shared adapter checks, including built-in persona availability alongside saved
profiles. The disposable server-backed Agent browser test passed the muxiX app
route, durable session completion and timeout cancellation with model responses
mocked. The final `node scripts/verify-suite.cjs --report
/tmp/verify-suite-muxix-runtime.json` run passed 175 checks with 0 failures;
`node scripts/verify-configmanager.cjs` passed 58 tests, and `./configmanager.sh
check-inventory` confirmed 183 sources. Registration checks passed 21 Python
tests across `server.skill_catalog_test` and `desktop-tauri/scripts/test_prepare.py`.
External CLI execution, isolated worktrees, parallel muxiX runs,
scheduling, and shared state with VS Code remain open.

Latest automatextiX runtime slice: the engine now applies a run-wide deadline
(default 300,000 ms; programmatic budget 100 ms–3,600,000 ms) to supported active
operations, and refuses to start downstream work after cancellation. Regression
coverage verifies a timeout during an active delay, downstream suppression and
invalid-budget rejection. The browser runner now uses the engine's exported
default deadline, preventing the UI watchdog from stopping a valid workflow
after two minutes while the engine permits five. `node webapps/automatextiX/engine-test.cjs`
passed, including a default-deadline constant assertion. The browser run exposed
a timing-sensitive selected-node assertion after keyboard navigation; waiting
for the rendered selection state made the full flow test deterministic.
`NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules
CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/browser-test.cjs` passed
all flow interactions, import/export, recovery, keyboard navigation and 50-node/
100-edge rendering in 32 ms with zero overlaps after Clean up. `node
webapps/automatextiX/engine-test.cjs` passed. `node scripts/verify-configmanager.cjs`
passed 58 tests and `./configmanager.sh refresh-inventory` checked 184 sources
after the no-persistence-change review. `node scripts/verify-suite.cjs --report
/tmp/verify-suite-flow-run-budget-final.json` passed 175 checks with 0 failures.
`NODE_PATH=codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome
node webapps/automatextiX/agent-task-integration-browser-test.cjs` passed the local
runtime browser integration, including timeout cancellation of a durable Agent
session. This does not qualify live model quality, all browser workflows,
cross-platform packaging, or the broader multiplexer scope.

Observed verification:

- `node --check codingagentlib/vscode/src/multiplexer-model.cjs`, `node --check codingagentlib/vscode/src/multiplexer-view.cjs`, `node --check codingagentlib/vscode/media/multiplexer.js`, and `node --check codingagentlib/vscode/src/extension.cjs`: passed.
- `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/extension.test.cjs`: 8 passed, 0 failed.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs`: passed task configuration, explicit execution, multi-root selection and narrow layout.
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code npm run test:editor-host` from `codingagentlib/vscode/`: actual VS Code 1.147.0 Linux x64 host opened the Agent Multiplexer view without starting a task, then passed activation, editor diagnostics/attachments, deterministic native worker verification and ZIP export. This was the development extension with a disposable VS Code profile, not an installed VSIX release check.
- `node webapps/muxiX/model-test.cjs`: passed bounded task validation and lifecycle checks; `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/muxiX/browser-test.cjs`: passed task configuration, local persistence across reload, no-launch disclosure and narrow layout.
- `node shared-suite/capabilities-test.cjs`: passed all 26 app capability inventories/actions, including muxiX queue-definition and disable-command transformations.

These focused checks use a mocked model runtime for the extension task flow; they do not qualify independent CLI, isolated worktree, automatic Git/session discovery, or live external tracker provider quality.


# Agent multiplexer and rstiX WYSIWYG — 2026-12-02

## muxiX persisted scheduling parity — 2026-12-02

Added one-time task scheduling to muxiX to match the VS Code board's basic
schedule lifecycle. Scheduling requires an explicit confirmation of the task
goal, selected tools/skills and requested permissions. An open app page launches
the task when due through the existing local Coding Agent runtime checks; when
the browser is fully closed, a past-due schedule waits until muxiX is opened
again. Scheduled task settings become read-only until cancellation. Imports and
AI proposal apply/restore paths downgrade scheduled records to drafts. The task
board remains in the existing `tlal-muxix-v1` localStorage record and generic
browser archive bridge.

Observed verification:

- `node webapps/muxiX/model-test.cjs`: passed bounded task validation, schedule time limits, explicit schedule state, cancellation, and safe import conversion.
- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node webapps/muxiX/browser-test.cjs`: passed explicit schedule consent, no immediate run, persisted reload, due-task execution through the mocked local runtime, denied tool permissions, interrupted-run recovery, and narrow layout.
- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node scripts/verify-configmanager-browser.cjs`: actual isolated Chrome/CLI archive roundtrip passed with the scheduled task fields restored from localStorage.
- `node scripts/verify-configmanager.cjs`: 58 tests passed; configuration inventory checked 183 sources.
- `node scripts/verify-suite.cjs`: 175 checks, 0 failures after muxiX scheduling changes.

The muxiX browser execution test uses a stubbed executor; the durable runtime is covered by separate automatextiX integration tests. A closed browser cannot run a scheduled task, and muxiX still does not share live task state with the VS Code extension.

## VS Code multiplexer one-time scheduling — 2026-12-02

Added task-level local date/time scheduling to the VS Code Agent Multiplexer.
Schedule timestamps are bounded to one minute through one year, stored inside
the existing per-workspace board, restored and armed when the extension
activates, and can be canceled back to the queued state. When a scheduled task
fires it uses the standard task runner and its run/resume permission review. A
failed due task is not replayed; other tasks due at the same time become queued
for review. Configmanager uses its existing workspace-state memento archive;
the reviewed source inventory was refreshed without adding a credential or new
storage location.

Observed verification:

- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs`: passed schedule submission, existing task configuration, explicit run wiring, workspace selection, and 390 px layout.
- `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/extension.test.cjs`: 18 passed, 0 failed, including timestamp bounds, reload persistence, due-task execution and recovery behavior.
- `node --test codingagentlib/vscode/test/configmanager.test.cjs`: 8 passed, 0 failed, including scheduled-task workspace-state roundtrip.
- `./configmanager.sh refresh-inventory`, `./configmanager.sh check-inventory`, and `node scripts/verify-configmanager.cjs`: inventory rechecked 183 sources; 58 tests passed.
- `node scripts/verify-suite.cjs`: 175 checks, 0 failures after the scheduling and archive-inventory updates.
- `python3 codingagentlib/scripts/check_docs_index.py`: 447 indexed SDK files, 0 broken relative links. `git diff --check` and JavaScript syntax checks passed.

This verifies the extension-host scheduler and Chromium webview in the current
Linux development environment. It does not qualify execution while VS Code is
fully closed, a packaged VSIX, cross-platform hosts, or live model providers.

Current status against [AGENT-MULTIPLEXER-TRACKER-SYNC-SPEC.md](AGENT-MULTIPLEXER-TRACKER-SYNC-SPEC.md): automatextiX has a bounded graphical workflow canvas with configured AI/Agent tasks; the VS Code extension has a dedicated task multiplexer and native worktree execution; muxiX queues durable local Coding Agent tasks; rstiX edits supported RST/Markdown blocks visually; external task-source synchronization remains a separate optional Multiplexer feature. These tracks still need broader provider, release-package, cross-platform, and user-facing reopen qualification.

Observed verification:

- `node rstiX/model-test.cjs`: passed Markdown/RST project validation, needs graph/export paths, and existing RST preservation checks.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node rstiX/document-editor-browser-test.cjs`: passed RST and Markdown visual editing, source-only custom directive preservation with CRLF retained after Apply, and the 390 px viewport check.
- After preserving the original line-ending style when rewriting a visual block, `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node rstiX/document-editor-browser-test.cjs` passed CRLF paragraph editing adjacent to unchanged custom directives, unknown roles, literal blocks and reference definitions, plus existing Markdown/RST editing and viewport checks.
- After adding accessible multiline textbox roles to visual headings, paragraphs, code blocks, list items and table cells, `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node rstiX/document-editor-browser-test.cjs` passed role-based editing for RST/Markdown headings, paragraphs and list items, preserved source-only directive bytes and passed the narrow viewport check. `node rstiX/model-test.cjs` passed.
- `node --check rstiX/app.js`, `node --check rstiX/document-editor.js`, `node --check rstiX/model.js`, and `node --check rstiX/document-editor-browser-test.cjs`: passed.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/browser-test.cjs`: passed canvas pointer/keyboard editing, grouping, configured subgraph duplication, undo/persistence, workflow execution, import/export, recovery, keyboard-only node/edge editing, 50-node/100-edge rendering in 25 ms, and zero overlaps after Clean up.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/task-configuration-browser-test.cjs` and `... node webapps/automatextiX/agent-task-integration-browser-test.cjs`: passed task/persona/model/skill/tool configuration and persistence; the local Agent runtime completed a workspace read, rejected remote cleartext HTTP before session creation, and canceled a timed-out durable session. Only model responses were mocked.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/ai-rounds-browser-test.cjs`, `... node webapps/automatextiX/call-steps-browser-test.cjs`, and `... node webapps/automatextiX/workspace-files-browser-test.cjs`: passed multi-round AI history, connected command/web execution and consent, and virtual-disk read → AI → write with stale-revision protection and cancellation.
- `node webapps/automatextiX/performance-test.cjs`: passed 1,000 validations of a 50-node/100-edge DAG in 165.8 ms total (0.166 ms per validation).
- `node scripts/verify-suite.cjs --report /tmp/verify-suite-agent-flow.json`: 171 checks, 0 failures.
- Current repository gates: `node scripts/verify-suite.cjs` passed 175 checks; Python SDK/server gate passed 51 tests; Rust SDK gate passed 7 tests; `node scripts/verify-configmanager.cjs` passed 58 tests; `python3 codingagentlib/scripts/check_docs_index.py` reports 447 indexed source files and 0 broken relative links; `git diff --check` passed.
- The first `rstiX/browser-test.cjs` attempt against the already-running port-8000 server timed out because that instance did not complete project-memory save. Re-running the full browser test against a disposable local server/workspace passed source-backed graph edits, undo/redo, drag layout, graph/ontology export and import, scoped memory save/load, search, suite UX and mobile layout. The visual-editor test exposed that labelled `contenteditable` elements were not accessible by textbox role; the editor now declares explicit multiline textbox roles and role-based browser checks pass.

The WYSIWYG implementation reuses markiX's bounded source-preserving parser and renderer. It does not claim complete CommonMark, MyST, Sphinx or Docutils visual fidelity; unsupported constructs remain source-only. The flow designer is local-first and manually run, with bounded graph, item, call and receipt limits; browser tests use mocked model responses and do not qualify live provider quality or scheduled execution. VS Code task sessions persist their worktree root and can be read from its native session store; reopening through the user-facing Inspect Session action, installed VSIX behavior, and live providers remain unqualified. Full release acceptance remains open.


# automatextiX bounded Coding Agent flow tasks — 2026-12-01


## 2026-12-02 full browser qualification after flow designer updates

Observed verification:

- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome PYTHONPATH=/tmp/singlepageapps-browser-venv/lib/python3.12/site-packages node scripts/verify-suite.cjs --browser --base-url http://127.0.0.1:8000 --report /tmp/verify-suite-browser-20261202-after-agent-fixtures.json`: 322 checks, 26 failures. The six automatextiX browser checks all passed. `python-pptx` 1.0.2 was available through the isolated `PYTHONPATH`.
- Remaining failures were in `rstiX/browser-test.cjs`, shared-ai native starter/notebook/quality-baseline/output-review/prompt-library/multimodal/input-ste/button-controls/paging/conversation/results tests, shared-suite editing-workflows, and shared-agent history/command-review/inspect/independent-review/paging-recovery/workflows/ux/checks/skills/browser tests, plus `webapps/codeiX/browser-test.cjs`, `webapps/reportiX/browser-test.cjs`, and `webapps/photiX/generative-browser-test.cjs`. This suite run does not qualify all 25 app routes or suite-wide Coding Agent browser workflows.
- The current exact failure output is retained in `/tmp/verify-suite-browser-20261202-after-agent-fixtures.json`. Earlier focused reruns of `shared-agent/acceptance-browser-test.cjs`, `shared-agent/resume-browser-test.cjs`, and `shared-agent/react-browser-test.cjs` passed after aligning fixtures with fresh-follow-up verification, bounded transport retries and deduplicated completion feedback.

## 2026-12-02 post-gate shared-agent fixes

The full browser result above predates these focused updates; the suite-wide count
has not been recalculated after them.

The focused skills check then exposed and verified a scope-selection defect:
loading a workspace skill now selects Workspace in the editor, so a save advances
the workspace revision instead of silently creating a session override.

Observed verification:

- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: 51 tests, OK after exposing the independent-review health version.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome BASE_URL=http://127.0.0.1:8000 node shared-agent/history-browser-test.cjs`, `... node shared-agent/command-review-browser-test.cjs`, `... node shared-agent/inspect-browser-test.cjs`, and `... node shared-agent/independent-review-browser-test.cjs`: all passed after the final helper/runtime edits. They cover history loading, nested command approval settings, live file inspection, and an independent reviewer through verified completion.
- Earlier focused reruns of `shared-agent/acceptance-browser-test.cjs`, `shared-agent/resume-browser-test.cjs`, and `shared-agent/react-browser-test.cjs` passed after matching their fixtures to current follow-up evidence, bounded model retries and review-feedback behavior.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules node shared-agent/skills-browser-test.cjs`: passed after the loaded skill scope was synchronized with the scope selector; covers a two-run skill revision update and disable flow.
- `./configmanager.sh refresh-inventory && ./configmanager.sh check-inventory`: 181 sources checked after reviewing the UI scope-selection change and prior health-only runtime change; no new persistence source was added.
- After refreshing the inventory, `node scripts/verify-suite.cjs`: 171 checks, 0 failures. The full browser aggregate still needs a rerun.
- `git diff --check`: passed.

## 2026-12-02 Docker watchdog process-loss acceptance

The flow-designer specification now points to a repeatable, opt-in acceptance
script for each locally available digest-pinned image. The test starts a task in
a temporary workspace, kills only the relay-side client and checks that the
in-container watchdog terminates the task and Docker removes the orphan.

Observed verification:

- `python3 scripts/verify_docker_watchdog.py --image tlal-agent-qualification@sha256:441b6bfb51953ef030dfcfcba420b6a43b8df895a9d753bfff736cbb196713b1`: passed against this local qualification image; the client was killed and its task container was removed after the 8-second watchdog deadline. This qualifies this image and local Docker daemon only.

## 2026-12-02 built-in Agent persona parity

The workflow editor and Agent task runtime now share the same built-in persona
catalog. Empty or malformed saved-profile storage uses those built-ins in both
surfaces. Unknown IDs from a nonempty saved profile catalog still fail before a
durable session is created. This fixes a default workflow failure where the
inspector offered “Planner (Read-Only)” but the runtime rejected it as unsaved.

Observed verification:

- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/agent-task-integration-browser-test.cjs`: real local runtime, workspace read and durable completion passed; remote cleartext HTTP rejection and timeout cancellation passed. Model responses were the only mocked part.
- `node webapps/automatextiX/agent-task-runtime-test.cjs`: passed built-in Planner persona context plus stale custom profile, pinned skill/model and tool permission cases.
- Browser runs of `task-configuration-browser-test.cjs`, `ai-rounds-browser-test.cjs`, `call-steps-browser-test.cjs`, and `workspace-files-browser-test.cjs` all passed.
- `node scripts/verify-suite.cjs`: 171 checks, 0 failures after the shared profile catalog change.

## 2026-12-02 configured subgraph duplication

The canvas can duplicate a multi-selected group of non-trigger tasks. Copies
retain each task configuration, receive new node IDs, and recreate only edges
whose endpoints are both selected with fresh edge IDs. The manual trigger stays
unique, and node/edge limits are checked before mutation. The operation is one
undoable edit.

Observed verification:

- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/browser-test.cjs`: passed copied configuration/internal-edge assertions, undo, trigger rejection and 50-step-limit rejection without changing the graph. The 50-node/100-edge canvas rendered in 29 ms and Clean up produced 0 overlaps.
- `node webapps/automatextiX/task-configuration-test.cjs`, `node webapps/automatextiX/agent-task-test.cjs`, and `node webapps/automatextiX/agent-task-runtime-test.cjs`: each passed, covering pinned task configuration, durable sessions and runtime permission checks.
- `node webapps/automatextiX/performance-test.cjs`: a 50-node/100-edge DAG validated 1,000 times in 129.0 ms (0.129 ms per validation).
- `python3 codingagentlib/scripts/check_docs_index.py`: 435 files indexed, 0 broken links; `git diff --check` passed.
- `node scripts/verify-suite.cjs`: 171 checks, 0 failures after the inventory review and refresh.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`: 51 tests, OK.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`: 7 tests passed.
- `./configmanager.sh check-inventory`: 180 sources checked; `node scripts/verify-configmanager.cjs`: 58 tests passed. `codingagentlib/vscode/test/configmanager.test.cjs` passed 8 tests, including the saved route round trip.

## 2026-12-02 canvas multi-selection and group editing

The canvas now supports Shift-click and Shift+Enter multi-selection, group
movement with pointer drag or arrow keys, Select all/Clear selection, and
Align left/Align top. Each group move or alignment is one Undo/Redo edit;
Shift+Arrow keyboard movement uses one canvas unit. The canvas hint and
`webapps/automatextiX/README.md` document the interactions.

Observed verification:

- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/browser-test.cjs`: passed modifier and keyboard selection, group drag and arrow movement, both alignments, shared undo, plus existing flow execution/edit/import/export/recovery cases. A 50-node/100-edge canvas import/render took 25 ms; Clean up had 0 node overlaps.
- `node webapps/automatextiX/performance-test.cjs`: validated a 50-node/100-edge DAG 1,000 times in 118.7 ms (0.119 ms per validation).
- `node --check webapps/automatextiX/app.js`, `node --check webapps/automatextiX/browser-test.cjs`, `python3 codingagentlib/scripts/check_docs_index.py` (435 files, 0 broken links), and `git diff --check` passed.


## 2026-12-02 app format qualification inventory

Added [APP-FORMAT-MATRIX.md](APP-FORMAT-MATRIX.md), derived from the current
25-app registry and app integration guides. It lists advertised formats and
keeps every app's full import → native edit → export → reopen qualification
open until format-specific assertions exist. The selected readiness runner
completed 9 workflows with 0 failures: shared inventory fields, inventory,
capabilities, recovery, project ZIP, and cncfiX, graphiX, textiX and sheetiX.
Those checks do not establish format round-trip fidelity. The local machine
report `/tmp/app-readiness-rq3-current.json` is not a retained repository
artifact; the matrix records only this directly observed summary.

## 2026-12-02 VS Code run approval and installed Linux workflow

The VS Code extension now gates each new run and resume on an affirmative
confirmation before workspace snapshot creation, native session creation or
model inference. The dialog summarizes the captured goal, selected model and
API endpoint origin, or identifies a web provider as a browser session with no
API endpoint. It also shows the persona, matched skills, edit/command
permissions, memory and reference snapshots, diagnostics, verification
commands, time limit and terminal-review mode. Dismissing its native Cancel
control sends no model
request and makes no edit. The redundant explicit Cancel choice was removed
after the installed custom dialog showed that VS Code already supplies that
button.

The installed-editor harness now isolates HOME and XDG storage, follows the
current Plan/Build pill and Sessions drawer, waits for completed-run state,
accepts the Save dialog's workspace-local default path, and reopens files via
the actual Quick Open result.

Observed verification:

- `node --test codingagentlib/vscode/test/extension.test.cjs`: 1 test passed,
  including explicit denial (zero provider calls and no file), accepted run
  configuration details, and correct browser-backed provider disclosure.
- From `codingagentlib/vscode/`, `npm test`: 320 passed, 0 failed.
- From `codingagentlib/vscode/`, `npm run package -- --target linux-x64 --out /tmp/rabbithole-rq2-linux-x64-final2.vsix`: packaged 237 files (5.34 MB).
- Installed qualification command:
  `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules node codingagentlib/vscode/scripts/test-installed.cjs --vsix /tmp/rabbithole-rq2-linux-x64-final2.vsix --report /tmp/rabbithole-rq2-linux-report-final.json --keep`.
  Result: 10/10 checks passed in VS Code 1.147.0, Linux x64; 12 deterministic
  provider-fixture calls. The checks cover exact installation, denied run,
  Plan write blocking, paged reference transport, Build edit plus configured
  verification, native process cancellation, restart/resume, ZIP export,
  dirty-buffer denial and explicit Save all.
- VSIX SHA-256: `9a7abab81e45112ab55d8a02a5d5c3245fee54947483e60befa850e2b3d1a3be`.
- `python3 codingagentlib/scripts/check_docs_index.py`: 433 files indexed,
  matching inventory, 0 broken links. JavaScript syntax checks and focused
  `git diff --check` passed.

This qualifies only the recorded Linux x64 installed-editor path with a
deterministic provider fixture; it is not live-model quality evidence. Windows,
macOS, live-provider evaluation and the remaining RQ acceptance rows are still
open. This successful run supersedes the earlier installed-harness failures
recorded below.

## 2026-12-02 VSIX source and artifact provenance

Added `codingagentlib/vscode/scripts/release-provenance.cjs`. It hashes the
sorted Git-visible VS Code extension tree, including modified/untracked file
bytes and explicit deleted-file markers, and records the HEAD commit separately.
Package reports include artifact path, SHA-256, byte length, Node/npm/Rust/Cargo
versions and the generating command. Installed qualification reports carry the
same source and artifact identities. CI's `vscode-linux-package` job builds a
Linux x64 VSIX and uploads it with the JSON provenance report.

Observed verification:

- `node --test codingagentlib/vscode/test/release-provenance.test.cjs`: 1 test
  passed; repeated source hashes were stable and an artifact fixture matched
  its expected byte count and SHA-256.
- From `codingagentlib/vscode/`, `npm test`: 321 passed, 0 failed.
- From `codingagentlib/vscode/`, `npm run package -- --target linux-x64 --out /tmp/rabbithole-rq6-linux-x64.vsix`: 237 files packaged (5.34 MB).
- `node codingagentlib/vscode/scripts/release-provenance.cjs --artifact /tmp/rabbithole-rq6-linux-x64.vsix --out /tmp/rabbithole-rq6-linux-x64.provenance.json`: recorded Node v24.14.1, npm 11.21.0, rustc 1.98.0-nightly, Cargo 1.98.0-nightly; source commit `42693a7458fae618c2104aa46d94ba809f14084b`, scope `codingagentlib/vscode`, 133 files, SHA-256 `2bd2ce806b6b762f6aac8f55aaeb92105dc901b3e23fac814dab7dc7e4ba733f`.
- The exact VSIX passed all 10 installed Linux x64 scenarios in VS Code 1.147.0. Its artifact digest `1cab3236a48a1c309c13450336884feeeb33fd5555aa6e757878e7a7909c492b` matched the package-provenance and installed-qualification reports; the installed run used 12 deterministic fixture calls.
- `python3 codingagentlib/scripts/check_docs_index.py`: 435 files indexed, no broken links. The workflow parsed as YAML and structural checks found the package, provenance and artifact-upload steps. `node --check` and `git diff --check` passed.

The Linux package job has not run on GitHub Actions, so remote CI and artifact
retention are configured but unobserved. Windows/macOS packaging and live-model
quality remain open.

## 2026-12-02 host-confirmed Docker execution for command nodes

automatextiX command nodes now select host permissions or a pinned Docker
sandbox. The suite server accepts `--agent-docker-image` (also
`--workflow-docker-image`), validates the SHA-256 reference and confirms that the
image is already local. The workflow runner retains its executable allowlist,
stdin, timeout/cancellation handling and output receipt; Docker commands override
the image entrypoint with the selected allowlisted executable and do not inherit
host environment variables. The inspector and per-run confirmation identify the
execution mode and image. Existing version 1 command nodes default to host mode.
Host mode remains unsandboxed. Docker isolation for the regular Agent command
tools was added and verified locally below.

Observed verification:

- `python3 -m unittest server.workflow_commands_test codingagentlib.test_feature_gaps codingagentlib.test_production_features server.integration_test`: 22 tests, OK.
- `node webapps/automatextiX/contract-test.cjs` and `node webapps/automatextiX/engine-test.cjs`: passed schema synchronization, defaults, legacy workflows and engine behavior.
- `python3 scripts/verify-agent-sandbox.py --image tlal-extension-sandbox@sha256:8dc5129dd71f20392ead4cb2d477471071d66239a00e923a577aefaaa4a28d1f`: five cases passed on the local Linux Docker daemon (isolation, output limit, timeout, cancellation and cleanup).
- A disposable local server configured with `--workflow-docker-image` returned the pinned sandbox in `/api/workflow/health`; a real `/api/workflow/command` call preserved stdin and ran non-root with only loopback visible.
- A Chromium probe passed execution-mode selection/persistence, image disclosure in the confirmation, the sandbox request flag and result receipt.
- `./configmanager.sh check-inventory`: 179 sources checked. After reviewing that workflow JSON remains under the existing archived localStorage key and the sandbox image is startup-only, `./configmanager.sh refresh-inventory` refreshed the source signatures; `node scripts/verify-configmanager.cjs`: 58 tests passed.
- Final `node scripts/verify-suite.cjs`: 171 checks, 0 failures.

These results qualify one locally installed pinned Linux image and the automatextiX command route. They did not cover a killed Docker client, other platforms, or live-model task quality. The process-loss case was added and verified in the follow-up below; host power-loss and cross-platform cleanup remain open.

## 2026-12-02 Agent command isolation follow-up

Added opt-in `--agent-command-isolation docker`. It routes one-shot Agent
commands and managed scripts through the locally installed digest-pinned image,
with network disabled, numeric nonroot UID, no inherited host environment, and
temporary script staging. Interactive processes and host Python environment
tools are hidden and rejected in this mode. Host mode remains the default.

Observed verification:

- `python3 -m unittest server.workflow_commands_test codingagentlib.test_feature_gaps codingagentlib.test_production_features server.integration_test server.agent_runtime_test`: 43 tests, OK.
- A live Docker smoke against `tlal-extension-sandbox@sha256:8dc5129dd71f20392ead4cb2d477471071d66239a00e923a577aefaaa4a28d1f` passed one-shot command and managed-script execution. Output confirmed UID 1000, `/workspace`, loopback-only network interfaces, stdin delivery, and removal of temporary staging data.
- `./configmanager.sh check-inventory` checked 179 sources; `node scripts/verify-configmanager.cjs` passed 58 tests.
- `node scripts/verify-suite.cjs`: 171 checks, 0 failures.
- The documented Python SDK/server gate passed 51 tests; the Rust SDK `core` and `beyond_react` gate passed 7 tests. A follow-up focused command/runtime gate passed 43 tests after durable Docker launch-error receipts were added.
- After the final runtime change, `./configmanager.sh refresh-inventory` and `./configmanager.sh check-inventory` checked 179 sources; `node scripts/verify-configmanager.cjs` passed 58 tests.

This verifies the local Linux normal-execution route. Docker-client process-loss
cleanup is covered in the later watchdog section; host power-loss, other
platforms, live-model task quality, and broader release acceptance remain open.

## 2026-12-02 Docker task orphan watchdog

The host now wraps explicit Agent, workflow-command and direct sandbox tasks with
an in-container watchdog. The relay checks at startup that the pinned image has
`python3`; each task watchdog deadline is ten seconds beyond its configured
maximum runtime. If the relay or Docker client process disappears, the watchdog
ends the task, after which Docker's `--rm` removes its container.

Observed verification:

- `python3 scripts/verify-agent-sandbox.py --image tlal-extension-sandbox@sha256:8dc5129dd71f20392ead4cb2d477471071d66239a00e923a577aefaaa4a28d1f`: six cases passed on the local Linux Docker daemon, including killing the Docker client and observing the task container self-remove after its four-second watchdog deadline.
- A live relay-route smoke passed automatextiX workflow command execution, Agent one-shot command execution and managed-script execution with watchdog wrapping.
- A disposable server instance started with the pinned image and `--agent-command-isolation docker`, passed the startup `python3` watchdog probe, bound to an ephemeral loopback port and shut down cleanly.
- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules node webapps/automatextiX/browser-test.cjs`: passed graph editing, keyboard/Tab navigation, malformed-storage and quota recovery, responsive layout and run receipts; 50 nodes/100 edges rendered in 33 ms and Clean up produced zero overlaps.
- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules node webapps/automatextiX/task-configuration-browser-test.cjs`: passed agent/model/skill/tool selection, read-only defaults, persistence, duplicate-run preflight locking and mobile canvas.
- `python3 -m unittest server.workflow_commands_test codingagentlib.test_feature_gaps codingagentlib.test_production_features server.integration_test server.agent_runtime_test`: 44 tests, OK.
- The documented Python SDK/server gate passed 51 tests; `node scripts/verify-configmanager.cjs` passed 58 tests; `node scripts/verify-suite.cjs` reported 171 checks, 0 failures.
- ConfigManager refresh/check covered 179 sources; the final inventory check and `git diff --check` passed.

This verifies relay/client process loss on one local Linux image and daemon. It
does not verify physical host power loss, other platforms, or the remaining RQ-5
acceptance matrix.

## 2026-12-02 repository CI gates

Added `.github/workflows/quality-gates.yml`: push/PR jobs run the documented JavaScript, Python SDK/server and Rust gates. A manually dispatched Linux browser-qualification job installs Chromium and the pinned `python-pptx` verification dependency, starts the local server with the Agent runtime available, runs the registered browser gate, and uploads its JSON report with source commit and worktree metadata.

Observed verification: `python3` parsed the workflow YAML and reported four jobs; a structural check confirmed the JS and Rust commands are present; `git diff --check` passed. The GitHub Actions jobs have not run, so no remote CI result or browser qualification is claimed. Windows/macOS installed-editor qualification, live-provider evaluation, app-format fidelity and execution sandbox acceptance remain open.

## 2026-12-02 automatextiX Agent profile execution

Agent task runs now resolve the selected `suite-agent-profiles-v1` persona from the existing browser profile store and use its name, role and instructions as run-time context. A deleted, malformed or invalid selected profile fails before creating a durable Agent session. The node still stores its persona snapshot for export and recovery.

Observed verification:

- `node webapps/automatextiX/agent-task-runtime-test.cjs`: passed shared Agent loop execution, tool and permission enforcement, model/skill pins, stale-profile rejection before session creation, and HTTPS relay policy.
- `node webapps/automatextiX/agent-task-test.cjs`, `node webapps/automatextiX/task-configuration-test.cjs`, and `node webapps/automatextiX/contract-test.cjs`: passed.
- `node webapps/automatextiX/performance-test.cjs`: 50-node/100-edge DAG validated 1,000 times in 121.9 ms (0.122 ms per validation).
- `./configmanager.sh check-inventory`, `./configmanager.sh refresh-inventory`, and `node scripts/verify-configmanager.cjs`: each checked 179 configuration sources; verification passed 58 tests. Reviewed the existing browser-origin archive bridge, which captures/restores all localStorage keys; no new archive bridge or secret namespace was needed.
- `node scripts/verify-suite.cjs`: 171 checks, 0 failures after inventory review and refresh.

## 2026-12-02 VS Code workflow canvas and output inspector

The VS Code visual workflow canvas now lays out steps in a responsive grid, shows each step's dependency edges, and supports pointer drag or keyboard arrow reordering. Dependency editing, cycle checks, stage calculation, and the task inspector remain available. Retained command output can now actually be opened: command cards and the actions menu route to a registered host command; the panel provides job/stream selection, first/previous/next/last paging and character-position navigation. Output is displayed as inert text.

Observed verification:

- `node --check codingagentlib/vscode/media/panel.js` and `node --check codingagentlib/vscode/src/extension.cjs`: passed.
- `node --test codingagentlib/vscode/test/extension.test.cjs codingagentlib/vscode/test/panel.test.cjs`: 36 tests passed; the extension host registers the retained-output command.
- `node --test codingagentlib/vscode/test/panel.test.cjs codingagentlib/vscode/test/purpose-and-workflow.test.cjs codingagentlib/vscode/test/output.test.cjs`: 44 tests passed, including dependency-edge rendering and output-inspector routing/rendering.
- `node scripts/verify-suite.cjs`: 171 checks, 0 failures after the final panel selector/feedback fixes.
- `./configmanager.sh check-inventory`: 179 sources checked. The host command/UI change adds no configuration persistence, credentials, settings, or schema.
- `CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/conflict-browser.cjs`: passed the inert conflict path, draft preservation, locked saved-session permissions, output routing/navigation, invalid-cursor feedback, and inert log rendering. This does not qualify the full VS Code desktop or browser suite.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/browser-test.cjs`: passed graph editing, branches, run/stop, import/export, keyboard node/edge editing, responsive layout, storage recovery, and bounded receipts; 50 nodes/100 edges rendered in 32 ms with zero overlaps after layout.
- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules NOTEBOOK_ROUTE=textiX node shared-suite/notebook-browser-test.cjs`: passed after fixing textiX's mobile ribbon overflow; the 390 px viewport no longer grows to 427 px. The run also passed notebook persistence, virtual-disk import/export, and concurrent-change recovery.
- Full registered browser gate `node scripts/verify-suite.cjs --browser --base-url http://127.0.0.1:8000` with `CHROMIUM_PATH=/usr/bin/google-chrome` and the configured Playwright `NODE_PATH`: 322 checks, 32 failures. All six automatextiX browser checks passed. Remaining failures include stale suite/Coding Agent selectors and expected counts, old protocol expectations, unrelated per-app wait timeouts, and three PPTX checks blocked by missing `python-pptx` in the active Python environment. Report: `/tmp/verify-suite-browser-20261202-rerun.json`.

The visual DAG editor now has a distinct Agent task node backed by the shared JavaScript Coding Agent loop and local durable agent sessions. It supports live runtime tool selection, pinned agent/model/skill configuration, separate write and command permissions, run confirmation, per-task bounds, and downstream stop with a saved session receipt for incomplete work. Existing AI chat nodes remain separate from tool execution.

Agent-task relay validation now rejects remote cleartext HTTP and malformed relay URLs before creating a durable session; HTTPS and localhost HTTP remain supported.

Browser qualification now covers the complete visual editor interaction flow, network data disclosure and consent, AI rounds, virtual-disk flows, and the Agent adapter against the real local server. The suite browser registry includes these automatextiX browser regressions.

Agent-task timeout behavior now has real browser/server coverage: an aborted model request cancels the durable session, reports an explicit timeout with the session ID, and prevents downstream execution.

Pinned skill resolution now precedes durable session creation; a runtime test confirms a stale content hash fails without creating a session. Later task failures query runtime state and cancel only sessions that remain running.

Run setup now locks before its first asynchronous runtime preflight, preventing repeated clicks from starting overlapping preflights/runs; workflow-level controls visibly remain disabled through preflight and consent.

Run receipts now include a derived `sideEffects` ledger for committed workspace file writes and durable Agent sessions, including effects from successful earlier steps when a later step fails or is canceled. Step receipts remain authoritative; the ledger does not imply rollback. `workspace-files-test.cjs` verifies a failed two-item write reports the first committed file.

The engine asset cache key now reflects the receipt-limit implementation. Run receipts now have a 2 MB serialized ceiling with an 1.8 MB working threshold; step and run error strings are capped at 4 KB to keep error receipts within the same bound. An oversized active step fails with its input/output omitted while earlier steps and committed side effects remain inspectable; the trigger JSON text/schema limit is aligned to the existing 500 KB object limit. Unit and browser regressions exercise branched-output overflow, status rendering and inspectable prior branch receipts.


Agent inspector catalog reads now share an in-flight request and cache the display data briefly. The run preflight still fetches live server metadata for authorization.

Agent nodes prevalidate every rendered input prompt and minimum session/skill/model call budget before creating the first durable session, preventing predictable partial batch execution under the workflow call cap.

HTTP/Web/Command nodes now reject exact per-item call-budget overflow before their first call; AI nodes check their minimum generation and uncached skill-read budget. A branched 60-item × 2 Merge test verifies 120-item HTTP fan-out is rejected with zero network calls.

Current source audit: `shared-suite/apps.js` registers 25 unique app IDs. Earlier dated records below captured 24 apps at that time; current repository guides and the suite spec now reflect 25.

Observed verification:

- The Chromium canvas regression also simulated malformed saved JSON and quota failures: raw recovery data exported byte-for-byte, the original storage slot stayed intact when its backup write succeeded, the UI reported `Not saved locally` when the main write failed, and after explicit raw export it allowed saving a repaired workflow when a duplicate could not be stored.

- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome BASE_URL=http://127.0.0.1:8000 node webapps/automatextiX/browser-test.cjs`: passed pointer and keyboard-only node/edge editing, Tab-order navigation, focus restoration during connection creation, hostile-import XSS check, malformed-storage recovery, storage quota reporting, responsive canvas and max-size graph rendering. A 50-node/100-edge workflow imported and rendered in 26 ms in this Chromium run; Clean up arranged all 50 nodes with zero overlaps. The branched receipt-overflow fixture failed at 2 MB and rendered the bounded failed receipt without browser errors.

- `node webapps/automatextiX/contract-test.cjs`: passed runtime/download schema synchronization, all 14 node default configurations, config bound/enum declarations, legacy AI compatibility, and the importable workflow examples.
- `./configmanager.sh check-inventory`: checked 188 configuration source signatures. `node scripts/verify-configmanager.cjs`: 58 tests passed.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node scripts/verify-configmanager-browser.cjs`: passed actual isolated Chrome and CLI archive roundtrip, including the `automatextix-workflow-recovery` localStorage key.
- Required Python gate: 51 tests, OK. Required Rust gate (`cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`): 7 tests passed.
- `node scripts/verify-suite.cjs`: 171 checks, 0 failures.
- Python `jsonschema` 4.26.0 Draft 2020-12 validation: all 14 node default configs and representative invalid HTTP method, condition operator, Agent/AI bounds, file encoding, command timeout and unsafe result-key cases agreed with `Automatextix.validate`. This external probe is not part of the JavaScript gate.

- `node webapps/automatextiX/contract-test.cjs`: passed exact runtime/download schema synchronization, validation of all importable workflow examples, and workspace-input JSON as valid trigger data.

- `node scripts/verify-suite.cjs`: 171 checks, 0 failures, including automatextiX schema/example contract, task, engine, fanout, performance and config-manager inventory coverage.
- Required Python gate (`python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test desktop-tauri/scripts/test_prepare.py`): 51 tests, OK.
- Required Rust gate (`cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react`): 7 tests passed.

- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/call-steps-browser-test.cjs`: passed the network disclosure/consent denial path (zero AI and Web calls), accepted AI → command → Web execution, command consent, Stop and origin/allowlist checks. The consent preview shows service origins while redacting the endpoint path and query token.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome BASE_URL=http://127.0.0.1:8000 node webapps/automatextiX/task-configuration-browser-test.cjs`, ``NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome BASE_URL=http://127.0.0.1:8000 node webapps/automatextiX/ai-rounds-browser-test.cjs`, and `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/workspace-files-browser-test.cjs`: passed with the network consent prompt accepted; covered pinned configuration, AI rounds and real virtual-disk → AI → write flow.

- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome BASE_URL=http://127.0.0.1:8000 node webapps/automatextiX/browser-test.cjs`: passed in Chromium after importing hostile workflow/node names and log data; markup remained text, no injected SVG/HTML elements appeared, and the payload did not execute.

- `node webapps/automatextiX/agent-task-test.cjs`: passed graph wiring, configuration bounds, saved-session receipt propagation and downstream gating; invalid later-item prompts and over-budget Agent batches both reject before any session start.
- `node webapps/automatextiX/agent-task-runtime-test.cjs`: passed shared loop execution with mocked local runtime, tool allowlist, permission defaults, pinned skill revision and model profile; denied database/workflow/skill writes and process controls without their corresponding switches; stale skill hashes fail before session creation.
- `python3 -m unittest server.agent_runtime_test.AgentRuntimeTests.test_health_publishes_fail_closed_tool_permission_metadata`: 1 test, OK; verifies every advertised agent tool has a categorized permission contract and new uncategorized tools default to both restrictions.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/agent-task-integration-browser-test.cjs`: passed against a disposable real Python suite server and real agent runtime, including actual workspace `read_file`, durable event history and completion; only `/api/chat` was mocked.
- `python3 -m unittest codingagentlib.test_core codingagentlib.test_beyond_react codingagentlib.test_react codingagentlib.test_memory_architectures codingagentlib.test_memory_manager codingagentlib.test_pyenv_harness codingagentlib.test_providers server.agent_skills_test server.skill_catalog_test server.skill_integration_test server.agent_runtime_test server.integration_test desktop-tauri/scripts/test_prepare.py`: 74 tests, OK.
- `BASE_URL=http://127.0.0.1:45083 NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/task-configuration-browser-test.cjs`: passed with a disposable static server and mocked relay/catalog/runtime health; covered tool selector, read-only defaults, persona/model/skill settings, persistence and mobile canvas.
- Re-run of `BASE_URL=http://127.0.0.1:45083 NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/task-configuration-browser-test.cjs`: passed and additionally verified duplicate Run clicks trigger one delayed health preflight and that workflow-level controls are disabled while setup is pending.
- Another run of the same task configuration browser test passed and verified inspector refreshes reuse one runtime catalog request while run preflight remains live.
- `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome BASE_URL=http://127.0.0.1:8000 node webapps/automatextiX/browser-test.cjs`: passed graphical canvas editing, branching, undo/persistence, ports, layout, stop, import/export, cycle rejection and responsive layout.
- Re-run `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/agent-task-integration-browser-test.cjs`: passed a real workspace read and durable completion; confirmed a remote HTTP relay failed before creating a second session; then timed out a model call and verified the durable session was paused, the run receipt retained its ID, and downstream work did not execute. Only model responses were mocked.
- `node webapps/automatextiX/task-configuration-test.cjs`, `node webapps/automatextiX/engine-test.cjs`, `node webapps/automatextiX/ai-rounds-test.cjs`, `node webapps/automatextiX/call-steps-test.cjs`, and `node webapps/automatextiX/performance-test.cjs`: passed. The performance check validated a 50-node/100-edge DAG 1,000 times in 122.6 ms (0.123 ms per validation) in the final targeted run.
- Latest `node webapps/automatextiX/call-steps-test.cjs`: passed AI, Command and HTTP over-budget preflight with zero external calls, including a branch/merge fan-out of 120 items.
- `node scripts/verify-suite.cjs`: 170 checks, 1 failure. Only `scripts/verify-configmanager.cjs` failed; the scanner reports generated `.codingagentlib-rust/snapshots/` content and pre-existing modified source signatures. The remaining 169 checks passed, including both new Agent task tests.
- `git diff --check`, JavaScript syntax checks for the flow engine, UI and Agent adapter, and `python3 -m py_compile codingagentlib/python/agent_runtime.py`: passed.
- After adding the Agent-task relay transport guard, `node webapps/automatextiX/agent-task-runtime-test.cjs`: passed, including remote HTTP rejection before model/tool calls.
- The attempted `node scripts/verify-suite.cjs --browser --base-url http://127.0.0.1:45085` was stopped after an existing browser test reached its 180-second timeout because it hardcoded missing `/usr/bin/chromium`; `shared-suite/inventory-fields-browser-test.cjs` also had a stale 24-app assertion. Both browser tests were updated to use the available Chromium binary and source-driven app count, then passed directly: `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node shared-suite/inventory-fields-browser-test.cjs` (all 25 apps) and `NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node shared-suite/review-delta-browser-test.cjs` (all registered apps). The full browser gate was not rerun after these corrections.

No live provider inference, installed package, deployment or hardware qualification was performed. The real-runtime integration used a controlled model response; live provider quality and deployment remain unqualified.

---

# automatextiX task profiles and pinned skills — 2026-12-01

AI workflow tasks now select saved agent personas, pin relay model profiles and revisions, and select up to 20 skill catalog revisions by content hash. Skill content resolves only at explicit Run time and is sent as bounded, untrusted model context. HTTP, command and virtual-disk tools remain explicit configured graph nodes. DAG validation and execution now pre-index nodes, outgoing edges and incoming edges.

Observed verification:

- `node webapps/automatextiX/task-configuration-test.cjs`, `node webapps/automatextiX/engine-test.cjs`, `node webapps/automatextiX/ai-rounds-test.cjs`, and `node webapps/automatextiX/call-steps-test.cjs`: all passed.
- `node webapps/automatextiX/performance-test.cjs`: a 50-node/100-edge DAG validated 1,000 times in 133.0 ms (0.133 ms per validation) in this run.
- `BASE_URL=http://127.0.0.1:35981 NODE_PATH=/development/singlepageapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node webapps/automatextiX/task-configuration-browser-test.cjs`: passed profile selection, model revision pinning, skill selection/resolution, relay payload, persistence and mobile canvas using a disposable local server and mocked provider responses.
- `python3 -m unittest server.skill_catalog_test server.skill_integration_test`: 19 tests, OK; includes relay injection of session-pinned skills and rejection of oversized skill content.
- The full configured Python SDK/server test command plus `server.skill_integration_test`: 52 tests, OK.
- `node scripts/verify-suite.cjs`: 168 checks, 1 failure. The failure is `scripts/verify-configmanager.cjs`; its source scanner reports generated `.codingagentlib-rust/snapshots/` content and pre-existing modified source signatures. `node scripts/verify-configmanager.cjs` and `./configmanager.sh check-inventory` report the same checkout inventory issue. I reviewed that browser configuration backup captures all localStorage keys, including `automatextix-workflow`; I did not refresh the inventory across the generated snapshot tree.
- JavaScript syntax checks, Python compilation and `git diff --check`: passed.

No live provider inference or production deployment was performed. The browser test uses mocked relay and catalog responses; the Python integration test exercises the local skill catalog and relay with a controlled provider.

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
[the complete operator guide with six actual VS Code screenshots](../docs/LOCALRELAYINFERENCE.md).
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
| Live opt-in sandbox | `python3 scripts/verify-agent-sandbox.py --image tlal-extension-sandbox@sha256:8dc5129dd71f20392ead4cb2d477471071d66239a00e923a577aefaaa4a28d1f` | **6 cases passed**: isolation, output limit, timeout, cancellation, cleanup, and killed-client watchdog cleanup; no image pull/build |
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
one existing Linux image/daemon with a disposable authorized workspace; relay/
client process-loss cleanup is covered in the dated watchdog follow-up above,
while physical host power-loss and complete RQ-5 remain unqualified. The image is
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

## 2. App status for the 20 currently registered apps

Every app has `index.html` (`lang="en"`), TLAL OS theme, `SuiteAgentAdapter`, `assets/icons/<app>.svg`, native prompt starters (`shared-ai/prompt-library-core.js`), workspace recipes (`shared-suite/workspace-recipes.js`), and unit + browser test suites.

| App | Category | Unit Test(s) in `verify-suite.cjs` | Status |
| --- | --- | --- | --- |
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
| `photiX` | Image Editing | `model-test.cjs` | Verified (Unit) |
| `presentiX` | Presentations | `animation-test.cjs`, `project-test.cjs` | Verified (Unit) |
| `projectiX` | Project Planning | `model-test.cjs` | Verified (Unit) |
| `reportiX` | Research & Reports | `report-test.cjs` | Verified (Unit) |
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

## Cross-Language Protocols & Observability Parity (2026-11-21)

Scope: added A2A (`agentCard`/`agent_card`, `A2AServer`, `A2AClient`, `a2aDelegationTool`), SSE/AG-UI/Zed ACP streaming (`formatSse`/`format_sse`, `agUiEvents`/`ag_ui_events`, `SSEStreamBridge`, `ACPServer`), and OpenTelemetry GenAI semantic conventions (`TraceContext`, `GenAISpan`, `GenAITracer`, `ReactOtelObserver` / OTLP JSON export) to both JavaScript/TypeScript (`codingagentlib/javascript/a2a.js`, `streaming.js`, `otel-genai.js`, `.d.ts` files, `protocols-test.cjs`) and Rust (`codingagentlib/rust/src/a2a.rs`, `streaming.rs`, `otel_genai.rs`, `tests/protocols.rs`), plus `agent-protocols` / `codingagentprotocols` in `codingagentlib/scripts/package_sdk.py` and `codingagentlib/test_sdk_packages.py`.

Observed checks:

- `python3 codingagentlib/scripts/check_docs_index.py`: **OK: 351 tracked files indexed, 0 broken relative links**.
- `python3 codingagentlib/scripts/generate_contracts.py --check`: **passed**.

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

## VS Code configured CLI task executor — 2026-12-02

Added a configured external CLI executor to the VS Code Agent Multiplexer. Tasks
store an absolute executable and bounded JSON argument vector; `{{goal}}` and
`{{workspace}}` are substituted as literal argument text and the host never uses a
shell. CLI starts require a ready dedicated Git worktree and a per-run modal
approval. Approval declines leave the task queued; concurrent launches are
serialized, and edits made while the approval modal is open invalidate that
approval. The runner uses a restricted runtime environment, caps execution at 24
hours and combined output at 1 MiB, redacts output before displaying it, supports
cancellation, and saves a bounded execution receipt. A worktree remains ordinary
filesystem isolation: the process has the user's OS permissions and network
access. CLI credentials, provider quota recovery, and external session resume are
not managed by this extension. muxiX interchange omits executable paths and
arguments; muxiX does not yet execute external CLIs.

Observed verification:

- `node --test codingagentlib/vscode/test/multiplexer-cli.test.cjs codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/extension.test.cjs`: 24 passed, 0 failed for process limits, literal args, env filtering, cancellation, model persistence, permission decline and concurrent-approval invalidation.
- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs`: passed CLI form configuration, task persistence payload, existing schedule/launch flow, workspace selection, and 390 px layout.
- `npm test` in `codingagentlib/vscode`: 349 passed, 0 failed.
- `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code npm run test:editor-host`: passed on VS Code 1.147.0 Linux x64; verified extension activation, commands, multiplexer view open without launch, diagnostics, attachments, native verification, and ZIP export. This does not run an external CLI provider.
- `node scripts/verify-suite.cjs`: 175 checks, 0 failures after making task edit revisions monotonic so edits during an asynchronous CLI approval cannot reuse the same millisecond revision.
- `node scripts/verify-configmanager.cjs`: 58 tests passed; `./configmanager.sh check-inventory` reported 184 reviewed sources after the CLI task archive roundtrip fixture and inventory update.
- `python3 codingagentlib/scripts/check_docs_index.py`: 449 indexed SDK source files, 0 broken relative links. JavaScript syntax checks and `git diff --check` passed.

The extension host and CLI unit tests are local deterministic evidence. No named
CLI provider, live model request, cross-platform process behavior, packaged VSIX,
independent OS sandbox, provider quota recovery, parallel task execution or
shared live state with muxiX has been qualified.


## muxiX read-only bounded concurrency — 2026-12-02

Added a persisted concurrency setting (1–3, default 1) to muxiX. After the
queue confirmation, tasks only overlap when every selected tool is on the fixed
read-only allowlist and both edit and command permissions are off. The remaining
queue stays sequential for other tools; scheduled tasks remain single-task.
Concurrent tasks share the configured relay workspace. A task failure aborts the
other active sessions. Reordered muxiX startup so its overdue-schedule handler
starts only after the persona catalog and Agent runtime load, and so its AI
adapter initializes after the board API exists. Updated the configmanager
maintenance review; the setting remains inside the existing localStorage board
covered by the generic archive bridge.

Observed verification:

- `node webapps/muxiX/model-test.cjs`: passed.
- `node --check webapps/muxiX/app.js` and `node --check webapps/muxiX/browser-test.cjs`: passed.
- `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules BASE_URL=http://127.0.0.1:8787 node webapps/muxiX/browser-test.cjs`: passed the persisted schedule launch, bounded two-task overlap, peer cancellation after a concurrent failure, permission preflight, reload recovery and 390 px layout flow.
- `./configmanager.sh refresh-inventory` and `./configmanager.sh check-inventory`: reported 184 sources; `node scripts/verify-configmanager.cjs`: 58 tests passed.
- `node scripts/verify-suite.cjs --report /tmp/verify-suite-muxix-parallel-final.json`: 175 checks, 0 failures.
- `git diff --check`: passed.

These checks cover a stubbed browser task executor and
deterministic app gates; they do not qualify relay isolation, writable parallel
workspaces, provider quota handling, live provider behavior or production
packaging.


## automatextiX canvas drag rendering — 2026-12-02

Coalesced canvas pointer-move updates through `requestAnimationFrame`, so a
fast stream of pointer events schedules at most one SVG graph redraw per frame.
Pointer release/cancel flushes the latest pending coordinates before saving the
workflow. This avoids rebuilding all nodes and edges for every high-frequency
pointer event while keeping the final saved location current.

Observed verification: `node --check webapps/automatextiX/app.js` passed; `node
webapps/automatextiX/performance-test.cjs` passed its 50-node/100-edge validation loop;
`CHROMIUM_PATH=/usr/bin/google-chrome
NODE_PATH=codingagentlib/vscode/node_modules BASE_URL=http://127.0.0.1:8787 node
webapps/automatextiX/browser-test.cjs` passed keyboard and pointer graph editing,
including group drag, and measured the max-size canvas import/render at 29 ms
with 0 overlaps after cleanup; `node scripts/verify-suite.cjs --report /tmp/verify-suite-automatextix-drag-raf.json`: 175 checks, 0 failures; configmanager passed 58 tests and reviewed 184 sources; `git diff --check` passed. The canvas timing is one local Chromium run on the current host, not a cross-device performance qualification.


## Agent Multiplexer dependency graph — 2026-12-02

Added validated task prerequisite DAGs, an SVG board graph and editor prerequisite selection. Queue execution uses topological order, requires completed prerequisites, and stops after a failed dependency. Opt-in CLI batching handles independent dependency-free roots in groups of up to eight, even when later nodes depend on them; dependency-linked CLI tasks run after their prerequisites.

Observed verification: `node --test codingagentlib/vscode/test/extension.test.cjs codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 31 tests; `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed task graph rendering, task configuration, explicit launch flow and 390 px layout; focused `git diff --check` passed. This does not qualify full typed workflow nodes, live provider quality, or a packaged production VSIX.


## Multiplexer graph interchange — 2026-12-02

Version-1 VS Code/muxiX task board interchange now preserves bounded prerequisite edges and rejects missing references and cycles. Imports still become explicit-review drafts.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 30 tests; `node webapps/muxiX/model-test.cjs` passed bounded task graph and lifecycle validation; focused `git diff --check` passed.


## Multiplexer prerequisite result context — 2026-12-02

Completed prerequisite tasks retain redacted summaries capped at 4 KB. Built-in summaries and bounded redacted CLI output tails are persisted with task/session provenance, then passed to dependents as untrusted context; they cannot grant permissions.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 31 tests; `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed; `node --check codingagentlib/vscode/src/multiplexer-view.cjs` and focused `git diff --check` passed.


## Multiplexer per-task execution mode — 2026-12-02

Added built-in Plan/Build mode per task. Plan disables edits and commands and cannot be assigned to CLI tasks; mode round-trips through muxiX with Review mapped to Build and annotated.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 32 tests; `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed; extension syntax and focused diff checks passed.


## Multiplexer typed task data ports — 2026-12-02

Added optional bounded JSON input/output schemas to built-in multiplexer tasks.
Schemas support nested objects (depth 3, 64 total fields, 4 KB schema) and
validated result data is capped at 8 KB. A task checks prerequisite outputs
against its input schema before launch; invalid declared output fails the task
and prevents dependents from running. Schema contracts round-trip through the
VS Code/muxiX board format; imports remain drafts requiring review.

Observed verification: `node --test
codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 33 tests;
`node webapps/muxiX/model-test.cjs` passed; model/view/media JavaScript syntax checks
and focused `git diff --check` passed. `CHROMIUM_PATH=/usr/bin/google-chrome
NODE_PATH=codingagentlib/vscode/node_modules node
codingagentlib/vscode/test/multiplexer-browser.cjs` passed task configuration,
schedule submission, hunk review messaging, explicit run, workspace picker and
390 px layout. Configmanager inventory review/check reported 185 sources and
`node scripts/verify-configmanager.cjs` passed 58 tests. This slice does not
qualify live model output conformance, cross-platform editor packaging, or the
full wmux feature set.


## muxiX dependency flow and typed port execution — 2026-12-02

Completed the VS Code typed-port slice across muxiX: its task inspector now
edits prerequisite edges and JSON input/output schemas, validates bounded
nested result objects, orders prerequisite tasks before dependants, and holds
dependants queued until their prerequisites complete. The runner passes
prerequisite data as untrusted context and saves structured outputs only after
schema validation. Schema contracts remain portable through version-1 board
interchange.

Observed verification: `node webapps/muxiX/model-test.cjs` passed bounded schema,
structured result and graph lifecycle checks. `CHROMIUM_PATH=/usr/bin/google-chrome
NODE_PATH=codingagentlib/vscode/node_modules node webapps/muxiX/browser-test.cjs` passed
the stubbed producer/consumer graph flow, typed result persistence, existing
schedule/parallel/failure/permission flows and 390 px layout.
`node --test codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 33 tests, and the
VS Code multiplexer Chromium fixture passed. Configmanager inventory
check/refresh reviewed 185 sources and `node scripts/verify-configmanager.cjs`
passed 58 tests. Syntax and focused diff checks passed. This does not verify
live model compliance with JSON output prompts or establish full wmux process
and pane parity.
`node scripts/verify-suite.cjs --report /tmp/verify-suite-muxix-typed-ports.json`
passed 176 checks with 0 failures.


## Multiplexer interrupted-session resume — 2026-12-02

Interrupted built-in tasks with a saved native session now expose an explicit
Resume saved session action. Resume continues the persisted native session
without replaying the original task goal. View opening still never starts a
task. Interrupted CLI processes and built-in tasks without session IDs use an
explicit fresh-retry path instead.

Observed verification: focused multiplexer model/view tests passed 34 tests,
including reload recovery, no automatic launch, native resume selection and
omission of the original goal on continuation. The multiplexer Chromium fixture
passed task configuration, schedule, hunk review, launch, workspace selection
and 390 px layout. Configmanager inventory refresh/check reviewed 185 sources
and `node scripts/verify-configmanager.cjs` passed 58 tests. JavaScript syntax
and focused diff checks passed. This does not verify provider-side streaming
continuity or keep external CLI processes alive after extension-host shutdown.
`node scripts/verify-suite.cjs --report /tmp/verify-suite-multiplexer-session-resume.json`
passed 176 checks with 0 failures.


## Multiplexer task worktree file browser — 2026-12-02

Added a read-only file browser for ready task worktrees. It lists at most 1,000
tracked or non-ignored regular files and opens selected files in the VS Code
editor. Resolved paths must remain inside the derived worktree; symlinks are
rejected, and editor opens are limited to 2 MiB. Search, paging and browsing
tasks without dedicated worktrees remain open.

Observed verification: `node --test
codingagentlib/vscode/test/task-worktrees.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 29 tests, including
traversal/symlink rejection and provider-to-editor routing. The Chromium
multiplexer fixture passed file list rendering/open messaging and 390 px
layout. `node scripts/verify-configmanager.cjs` passed 58 tests after reviewing
and refreshing the 185-source inventory. `node scripts/verify-suite.cjs
--report /tmp/verify-suite-task-file-browser.json` passed 176 checks with 0
failures. The actual VS Code 1.147.0 Linux x64 host check passed activation,
commands, multiplexer view open without launch, diagnostics, attachments, native
verification and ZIP export. It does not exercise file opening in the installed
editor host.


## Multiplexer per-task usage telemetry — 2026-12-02

Built-in tasks now persist model attempts, failures, retries, reported token
counts and elapsed request time. Task cards show the saved totals, and saved
sessions continue accumulating telemetry after resume. Missing or overflowed
token reports are shown as unavailable rather than zero. This is provider-
reported request usage, not a billing ledger; CLI usage is outside this counter.

Observed verification: focused multiplexer model/view tests passed 36 tests,
including persisted retry/token counters. The Chromium multiplexer fixture
passed task-card telemetry rendering along with file-browser open messaging,
configuration and 390 px layout. JavaScript syntax and focused `git diff
--check` passed.
`node scripts/verify-configmanager.cjs` passed 58 tests after reviewing and
refreshing 185 inventory sources. `node scripts/verify-suite.cjs --report
/tmp/verify-suite-multiplexer-telemetry.json` passed 176 checks with 0 failures.


## Multiplexer eight-task CLI fan-out — 2026-12-02

Raised the opt-in external CLI batch ceiling from three to eight concurrent
tasks, matching wmux's documented Multi Task fan-out. Every batch still requires
distinct clean prepared worktrees and collects all task approvals before launch.
Per-task cancellation, sibling cancellation on failure, and queue stop after a
failed batch remain in place. Built-in Coding Agent runs are still serialized
because their controller and provider state are shared with the Chat view.

Observed verification: `node --test
codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 36 tests. The
multiplexer Chromium fixture passed. `node --check` passed for
`codingagentlib/vscode/src/multiplexer-view.cjs` and
`codingagentlib/vscode/media/multiplexer.js`; `git diff --check` passed. A
temporary VSIX packaged successfully and installed into a disposable VS Code
profile, but the extension-host harness did not produce its result file when
launched through this environment's Snap wrapper, so this slice is not qualified
in the installed editor runtime.


## Multiplexer graph dependency editing — 2026-12-02

The task board graph now edits prerequisite edges directly: pointer users connect
an output port to an input port, keyboard users activate the same ports with
Enter, and selected edges can be removed with Enter or Delete. Task nodes continue
to open the full editor for model/provider, agent, skills, runtime, permissions,
timeout and typed schemas. Updates go through board DAG validation. A regression
found and fixed non-transactional in-memory mutation when cycle validation failed;
rejected dependency updates now leave current and persisted state unchanged. Node
placement remains automatically layered, without freeform positioning or zoom.

Observed verification: `node --test
codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 37 tests, including
validated graph connector persistence and cycle rejection. The Chromium fixture
passed pointer and keyboard edge creation/removal and 390 px layout. JavaScript syntax checks
and `git diff --check` passed.


## Multiplexer movable task canvas — 2026-12-02

Added optional per-task canvas coordinates bounded to integer x/y values from 0
through 10,000. Tasks without positions retain automatic DAG layering; dragging a
node persists its position and updates connected edges live. Canvas zoom controls
and background panning support wider and taller task flows. These coordinates are
board-local metadata and do not affect task execution or permissions.

Observed verification: focused multiplexer model/view tests passed 38 tests,
including bounds, persistence, invalid-position rejection and unchanged state
after rejection. The Chromium fixture passed node movement, zoom, panning,
pointer/keyboard edge creation and edge removal, as well as 390 px layout.
JavaScript syntax checks and `git diff --check` passed. The full VS Code
extension `npm test` suite passed 370 tests with 0 failures.


## Multiplexer movable task canvas — 2026-12-02

Added optional per-task canvas coordinates bounded to integer x/y values from 0
through 10,000. Tasks without positions retain automatic DAG layering; dragging a
node persists its position and updates connected edges live. Canvas zoom controls
and background panning support wider and taller task flows. These coordinates are
board-local metadata and do not affect task execution or permissions.

Observed verification: focused multiplexer model/view tests passed 38 tests,
including bounds, persistence, invalid-position rejection and unchanged state
after rejection. The Chromium fixture passed node movement, zoom, panning,
pointer/keyboard edge creation and edge removal, as well as 390 px layout.
JavaScript syntax checks and `git diff --check` passed. The full VS Code
extension `npm test` suite passed 370 tests with 0 failures.

Packaged runtime qualification refresh for the canvas build: `node
scripts/check-binary.cjs && npx vsce package --out
/tmp/rabbithole-multiplexer-canvas.vsix` succeeded. The VS Code 1.147.0 Linux x64
editor-host test installed that VSIX into a disposable profile and passed
activation, command registration, multiplexer view open without task launch,
diagnostics, attachments, native verification and ZIP export. This host fixture
checks package activation and editor integration; graph editing remains covered
by the Chromium fixture above. The earlier Snap-wrapper failure is superseded by
this direct Snap-mounted executable run.

## Relay inference provider activation — 2026-12-02

The `/relay` provider list now shows enabled/inactive state and the default
provider. Saved local or remote profiles can be deactivated and reactivated
without removing credentials or endpoint settings. Disabled providers cannot be
used through direct profile requests, handoff/collaboration discovery, or saved
model routes; sessions detect provider-state changes through profile revisions.

Observed verification: `python3 -m unittest server.model_hosting_test
server.model_routing_test server.collaboration_test server.handoff_test` passed
17 tests. `PYTHONPATH=scripts python3 -m unittest scripts.test_configmanager
scripts.test_localrelayinference scripts.test_configrabbithole
scripts.test_rabbithole_config_backend` passed 58 tests. `node --check architex/relay-ui.js` passed. `node scripts/verify-configmanager.cjs` and
`python3 scripts/configmanager.py check-inventory` remain blocked by existing
source digest mismatches in `codingagentlib/vscode/src/extension.cjs` and
`codingagentlib/vscode/src/multiplexer-view.cjs`; those files are outside this
relay change. The model-hosting browser verifier could not start because
`playwright-core` is not installed. No live remote provider request was made.

## Lighter hosting in the Local provider profile — 2026-12-02

Moved the hosted-model catalogue, start/stop status, and model-routing controls
into the `Lighter local hosting` provider editor. Selecting that provider now
resolves explicit relay profile requests to the configured Lighter model; the
separate bottom-of-page hosting panel is removed.

Observed verification: `python3 -m unittest server.model_hosting_test
server.model_routing_test server.model_hosting_api_test` passed 16 tests, including
an explicit Local profile request routed to a hosted-model endpoint using a
synthetic upstream. `node --check` passed for the relay UI, model-hosting UI and
updated browser fixture; `python3 -m py_compile` passed for the relay, hosting
backend and API fixture; scoped `git diff --check` passed. The updated browser
fixture could not run because `playwright-core` is not installed. This did not
exercise actual Lighter inference or a live model download.

## VS Code task native tool allowlists — 2026-12-02

Added explicit local native tool discovery and bounded per-task allowlists for
built-in Coding Agent tasks. Discovery starts a temporary native worker to read
the available tool catalog without making a model request. A selected list only
narrows tools that remain available after host permissions, plan mode and runtime
filters; unknown or unavailable names fail closed. No task allowlist is applied
to external CLI processes. Updated the graphical task editor, browser fixture,
model/view tests, VS Code guide, multiplexer spec and complete SDK source index.

Observed verification: `npm test` in `codingagentlib/vscode/` passed 373 tests
with 0 failures, including the task-board archive round-trip regression. Focused multiplexer model/view tests passed 41 tests with 0
failures; the Chromium fixture passed tool discovery messaging, selection
persistence, canvas interactions and the 390 px layout. `python3
codingagentlib/scripts/check_docs_index.py` reported 450 indexed SDK files and 0
broken relative links. `node scripts/check-binary.cjs && npx vsce package --out
/tmp/rabbithole-multiplexer-tools.vsix` packaged 246 files (5.39 MB). The
VS Code 1.147.0 Linux x64 editor-host check installed those VSIX files into a
disposable profile and passed activation, commands, multiplexer open without a
task launch, diagnostics, attachments, native verification and ZIP export.
`node --test codingagentlib/vscode/test/configmanager.test.cjs` passed 8 tests, including task tool selection archive round-trip. `./configmanager.sh check-inventory` and `node scripts/verify-configmanager.cjs` remain blocked by existing source-signature mismatches in `codingagentlib/vscode/src/extension.cjs` and `codingagentlib/vscode/src/multiplexer-view.cjs`; I reviewed the task-board memento path and recorded that `toolNames` remains covered by the generic archive bridge without refreshing those baselines. `git diff --check` passed for the changed multiplexer and documentation files. This does not qualify live model behavior, other host platforms, OS sandboxing
for external CLIs, or all remaining wmux features; broader production readiness
is still in progress.


## Multiplexer graph group arrangement — 2026-12-02

Extended the task canvas with Shift-click/Shift+Enter multi-selection, group
dragging, align-left/top, horizontal distribution, and automatic DAG layout
reset. Group arrangements use one bounded host batch; the host validates every
position before mutating or saving any task, so invalid batches are atomic. The
UI communicates the selection count and disables arrangement controls during
runs. Updated the multiplexer spec and editor guides. A minimap and selection
marquee remain unimplemented.

Observed verification: focused multiplexer model/view tests passed 42 tests with
0 failures, including host batch persistence and rejection atomicity. The
Chromium fixture passed multi-selection, group alignment, equal horizontal
distribution, auto layout, task graph connections/movement, zoom/pan, tool
configuration, and 390 px layout. The full extension suite passed 374 tests with
0 failures. `node scripts/check-binary.cjs && npx vsce package --out
/tmp/rabbithole-multiplexer-arrangement.vsix` packaged 246 files (5.39 MB), and
the VS Code 1.147.0 Linux x64 editor-host check installed the VSIX in a disposable
profile and passed activation, commands, multiplexer open without task launch,
diagnostics, attachments, native verification and ZIP export. `git diff --check`
and the SDK docs index check passed.


## Multiplexer subgraph duplication — 2026-12-02

Added a Duplicate action for selected graph nodes. The host generates fresh task
IDs and creates drafts only, preserving model/provider, agent, skills, tool
allowlist, permissions and node schemas. Internal prerequisite edges are
rewired to duplicate IDs; external prerequisites remain attached to their
original nodes, and typed input schema keys follow the rewired edges. Sessions,
results, receipts and worktree state are not copied. Also changed schema
normalization to safely retain special property names such as `__proto__` as
ordinary data fields.

Observed verification: focused multiplexer model/view tests passed 44 tests with
0 failures, including subgraph config/edge mapping, duplicate rejection and batch
position atomicity. The Chromium fixture passed duplicate selection messaging,
active selection of newly created draft nodes, multi-select, alignment,
distribution, auto layout, zoom/pan, tool configuration and 390 px layout.
The full extension suite passed 376 tests with 0 failures. `node scripts/check-binary.cjs && npx vsce package --out /tmp/rabbithole-multiplexer-subgraph.vsix` packaged 246 files (5.39 MB), and the VS Code 1.147.0 Linux x64 editor-host check installed the VSIX in a disposable profile and passed activation, commands, multiplexer open without task launch, diagnostics, attachments, native verification and ZIP export. `git diff --check` and the SDK documentation index check passed.
Rechecked `./configmanager.sh check-inventory` and `node scripts/verify-configmanager.cjs`; both remain blocked by existing source-signature mismatches in `codingagentlib/vscode/src/extension.cjs`, `codingagentlib/vscode/src/multiplexer-view.cjs`, `server/model_hosting.py`, `server/relay.py` and `server/relay_config.py`. The task board remains in the generic workspaceState memento archive path; I did not refresh those baselines.


## Multiplexer graph minimap and drag performance — 2026-12-02

Added a compact task-graph minimap with node and dependency marks plus a current
viewport rectangle. Clicking it jumps the main canvas to that location; when the
minimap has focus, arrow keys move the viewport. The viewport updates on canvas
scroll and host resize. Node group drag now batches pointer positions into one
requestAnimationFrame update and flushes the latest position on pointer-up;
pointer-cancel restores the original coordinates without saving.

Observed verification: the multiplexer Chromium fixture passed minimap node/edge
rendering, viewport display, click navigation, keyboard navigation, group-drag
persistence, existing graph configuration and tool-selection flows, and 390 px
layout. The full VS Code extension suite passed 376 tests with 0 failures. `node
scripts/check-binary.cjs && npx vsce package --out
/tmp/rabbithole-multiplexer-minimap.vsix` packaged 246 files (5.39 MB), and the
VS Code 1.147.0 Linux x64 editor-host check installed the VSIX in a disposable
profile and passed activation, commands, multiplexer open without task launch,
diagnostics, attachments, native verification and ZIP export. JavaScript syntax
checks, `git diff --check` and the SDK documentation index check passed. No
performance benchmark or other-platform visual check has been run.


## Multiplexer canvas selection marquee — 2026-12-02

Added Shift-drag box selection over task nodes, Ctrl/Cmd+Shift-drag additive
selection, and Shift+Enter to add a focused node. Selection is transient and
does not change tasks until a separate arrangement action is chosen. Ordinary
background drag continues to pan the canvas. Updated the multiplexer spec and
editor guides.

Observed verification: the Chromium fixture passed box selection of intersecting
nodes, Shift+Enter selection, ordinary panning, minimap navigation, connection
editing, node and group movement, duplication, configuration, and 390 px layout.
The full extension suite passed 376 tests with 0 failures. `node
scripts/check-binary.cjs && npx vsce package --out
/tmp/rabbithole-multiplexer-marquee.vsix` packaged 246 files (5.39 MB), and the
VS Code 1.147.0 Linux x64 editor-host check installed the VSIX in a disposable
profile and passed activation, commands, multiplexer open without task launch,
diagnostics, attachments, native verification and ZIP export. JavaScript syntax
checks, `git diff --check` and the SDK documentation index check passed.


## Flow designer bounded HTTP concurrency — 2026-12-02

HTTP and Web nodes now expose a saved concurrency setting bounded from 1 to 8.
The compatibility default is 1. Raised concurrency preserves input result order;
on failure, no queued item starts and already-running requests settle before the
workflow fails. Per-request timeouts, run cancellation and the run-wide call
budget still apply. The generated JSON Schema, editor guide, SDK app summary and
flow specification describe the setting. The existing browser archive captures
the unchanged `automatextix-workflow` local-storage record; the two reviewed app
source digests were updated in the inventory.

Observed verification: `node webapps/automatextiX/contract-test.cjs`,
`node webapps/automatextiX/engine-test.cjs` and
`node webapps/automatextiX/task-configuration-test.cjs` passed. The Playwright browser
fixture passed with a disposable runtime dependency path; it covers the default,
editing and persistence of concurrency along with canvas and run behavior.
`python3 codingagentlib/scripts/check_docs_index.py` reported 450 indexed SDK
files and 0 broken relative links. `node scripts/verify-suite.cjs` completed 176
checks with 1 failure: `scripts/verify-configmanager.cjs` reports six remaining
source-signature mismatches in extension/multiplexer and relay files outside the
workflow persistence owner. `./configmanager.sh check-inventory` reports the
same six files. No unrelated signatures were refreshed. `git diff --check`
passed for the changed workflow, spec, documentation and inventory files.


## Multiplexer CLI output stream safety — 2026-12-02

CLI task output now uses incremental UTF-8 decoding and retains possible
credential fragments across OS pipe chunks before applying redaction. Private-key
blocks are held until their closing marker is available, so chunk boundaries do
not expose an unredacted portion. Output remains bounded by the existing 1 MiB
capture limit.

Observed verification: `node --test
codingagentlib/vscode/test/multiplexer-cli.test.cjs` passed 5 tests with 0
failures, including a credential and multibyte character split across writes.
`npm test` in `codingagentlib/vscode` passed 377 tests with 0 failures.
`git diff --check` passed for the implementation and test files. No latency
benchmark or native desktop qualification was run for this output change.


## Flow designer per-connection field mapping — 2026-12-02

Connections can now map each incoming item to a new JSON object using constant
values and typed `{{ item.path }}` expressions. Blank mapping keeps pass-through
behavior. Each branch maps its own copy; imported and edited mappings reject
unsafe field names, invalid template syntax, non-JSON values, more than 64 top
level fields, values deeper than four levels or data above 8 KB. The connection
inspector saves mappings, the graph announces mapped connections accessibly, and
the workflow design assistant prompt, generated schema, guide and flow spec
describe the mapping syntax and bounds. Existing edges
without mappings remain valid. Data stays in the existing workflow local-storage
record and archive owner.

Observed verification: `node webapps/automatextiX/contract-test.cjs` and
`node webapps/automatextiX/engine-test.cjs` passed. The browser fixture passed connection
mapping edit/save/persistence and assistant mapping guidance alongside graph and run flows. The engine test
confirmed independent branch outputs, unchanged upstream data, unsafe-key/path
rejection and unchanged pass-through behavior. `node scripts/verify-suite.cjs`
completed 176 checks with 1 failure: config-manager inventory verification found
10 source-signature mismatches in extension, multiplexer and relay/config files;
the automatextiX app/engine signatures were absent from the reported mismatches.
No unrelated signatures were refreshed. `git diff --check` and the SDK docs
index check passed; the index reported 450 files and no broken relative links.


## VS Code multiplexer typed dataflow preflight — 2026-12-02

Added graph-level compatibility checks for task input/output schemas. On edits,
queue, schedule and run, input properties must refer to selected prerequisite
IDs; required data must have a producer output schema; and producer types and
guaranteed required fields must satisfy consumer contracts. Existing saved
boards still load for review, while invalid dataflow is rejected before a new
task launch. Rejected edit attempts preserve both in-memory and persisted board
state.

Observed verification: `node --test
codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 51 tests with 0
failures, including incompatible schema rejection and persistence atomicity.
`git diff --check` passed for the implementation, tests and documentation.
Live model compliance with output prompts and full wmux process/pane parity
remain unqualified.


## Multiplexer graph drag update scaling — 2026-12-02

Changed canvas drag updates to follow incident-edge indexes. Moving one task
updates only its node, connected task edges and minimap markers; group movement
uses the union of incident edges for the selected nodes. The browser stress
fixture builds 100 tasks and 2,672 prerequisite edges, instruments SVG writes,
and checks that a single-node move updates fewer connectors than the graph's
total edge count and fewer than all minimap nodes.

Observed verification: `npm test` in `codingagentlib/vscode` passed 388 tests
with 0 failures. `NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node test/multiplexer-browser.cjs` passed the 100-node/2,672-edge drag instrumentation plus existing graph and narrow-layout checks. `python3 ../../codingagentlib/scripts/check_docs_index.py` from `codingagentlib/vscode` reported 450 indexed SDK files and 0 broken links. This measures bounded DOM updates, not frame latency on all VS Code hosts; no timing benchmark or macOS/Windows editor host run was performed.


## Multiplexer canvas position transaction recovery — 2026-12-02

Single-node and group moves now use one serialized position-save transaction.
It accepts a one-node update, preserves concurrent moves in order, and rolls
back the in-memory board if workspace-state persistence rejects a write. The
webview message bridge publishes the canonical board after a rejected save;
workspace switching is refused while saves are pending, and extension shutdown
waits for the position queue to drain.

Observed verification: focused model/view tests passed 51 tests with 0 failures,
including overlapping moves, failed-storage rollback, rejected-save refresh,
workspace-switch rejection and shutdown drain. `npm test` in
`codingagentlib/vscode` passed 388 tests with 0 failures.
`NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node test/multiplexer-browser.cjs` passed the rejected-save canonical-position refresh and the 100-node/2,672-edge drag case. `node --check media/multiplexer.js` and `python3 ../../codingagentlib/scripts/check_docs_index.py` passed; the index reported 450 files and 0 broken links. This does not qualify every concurrent board mutation or every VS Code platform.


## VS Code multiplexer task-local live CLI output — 2026-12-02

Each task card now shows a disclosure pane for the task's existing redacted CLI
stream. The webview retains at most a 12,000-character tail and clears it when a
task is removed or the selected workspace changes. The stream is view-local,
does not survive webview recreation, and is omitted from task-board persistence
and portable exports.

Observed verification: `NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the live-output tail, re-render, graph, narrow-layout and interaction scenarios, including a 100-node/2,672-edge graph. `node --check codingagentlib/vscode/media/multiplexer.js` and `git diff --check` passed. This does not qualify output recovery across webview/extension restarts or native CLI lifetime beyond the existing extension stream.


## VS Code multiplexer CLI stream burst rendering — 2026-12-02

Per-task CLI output retains all incoming chunks in its 12,000-character tail,
while deferring pane DOM updates to one animation-frame callback per burst. This
avoids rewriting the output element and status line for every process chunk.

Observed verification: `NODE_PATH=/home/dirk/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules CHROMIUM_PATH=/usr/bin/google-chrome node codingagentlib/vscode/test/multiplexer-browser.cjs` passed, including a 50-chunk burst whose output tail contains the latest chunk, pane DOM observer records at most two text mutations, and status-line observer records at most one mutation. `node --check codingagentlib/vscode/media/multiplexer.js` and focused `git diff --check` passed. This bounds DOM work by rendered frames; it is not a CLI throughput benchmark.


## VS Code multiplexer accept-and-run handoff — 2026-12-02

Task inboxes now offer **Accept and run task** for a pending handoff. The
recipient must be queued, paused or failed and non-archived; after the explicit
click, the task enters the existing run path, preserving built-in approval and
CLI worktree/launch confirmations. Handoff content remains untrusted context.

Observed verification: focused multiplexer model/view tests passed 51 tests
with 0 failures, including cross-workspace message persistence, recipient
acceptance, run-context delivery and refusal to self-message. The Chromium
multiplexer fixture passed the new inbox action, graph, narrow-layout and
interaction checks, including the 100-node/2,672-edge drag instrumentation.
`node --check` passed for the webview and host view sources; focused
`git diff --check` passed. This does not add phone approvals or launch a
recipient without the user's explicit action and existing run approvals.


## VS Code multiplexer provider quota resume — 2026-12-02

The local relay now preserves a validated upstream `Retry-After` delay in its
sanitized provider error envelope. After normal bounded provider retries are
exhausted, the multiplexer schedules only a failed built-in task that has a
saved native session, and no earlier than the reported reset (with the existing
one-minute minimum and one-year maximum). When due, the task resumes its saved
session through the ordinary VS Code run approval. Missing/invalid reset data,
external CLI failures and over-bound waits remain failed for manual review.
The persisted resume marker remains in the existing workspace-scoped board;
the config archive already captures that memento and its regression fixture now
checks the new field.

Observed verification: focused multiplexer/provider tests passed 69 tests with
0 failures; `node --test codingagentlib/vscode/test/configmanager.test.cjs`
passed 8 tests; `python3 -m unittest server.relay_errors_test` passed 2 tests.
`node scripts/verify-configmanager.cjs` passed its inventory check over 185
sources and all 58 tests after five profile-count assertions were updated to
include the existing local Lighter preset. `node --check` passed for the
multiplexer model/view and provider sources, `python3 -m py_compile
server/relay.py` passed, and focused `git diff --check` passed. No live provider
quota reset or production account switching was tested.
`node scripts/verify-suite.cjs` passed 176 checks with 0 failures, including the
configmanager verifier and multiplexer host/model gates. This does not constitute
live provider quota or packaged VSIX qualification.


## VS Code multiplexer canvas configuration — 2026-12-02

Task graph nodes now display their provider, selected skill count and native-tool
policy. A selection of multiple nodes can apply agent/provider settings together,
or apply skills and native tool allowlists to built-in tasks. The host validates
the complete candidate board before persistence and restores its previous state
if storage fails; tool selection cannot grant permissions.

Observed verification: `node --test
codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 54 tests with 0
failures. `CHROMIUM_PATH=/usr/bin/google-chrome
NODE_PATH=codingagentlib/vscode/node_modules node
codingagentlib/vscode/test/multiplexer-browser.cjs` passed the canvas flow,
selected model/skill/tool updates and 100-node/2,672-edge performance fixture.
`./configmanager.sh refresh-inventory` and `./configmanager.sh check-inventory`
reported 185 sources; `node scripts/verify-configmanager.cjs` passed all 58
tests. `node scripts/verify-suite.cjs` passed 176 checks with 0 failures. This
remains a tested VS Code source implementation slice; it does not qualify
packaged VSIX behavior, all wmux process/pane behavior or full production
readiness.


## VS Code multiplexer persisted CLI output — 2026-12-02

Per-task CLI panes now restore a redacted UTF-8 output tail (maximum 12 KB) from
the existing workspace task board. Active output is checkpointed on a 350 ms
debounce and flushed on extension shutdown. The generic editor configuration
archive retains this task-board field; muxiX portable board export omits the
output receipt. Restarted CLI processes remain interrupted and are not replayed.

Observed verification: focused model, view and configmanager tests passed 63
tests with 0 failures. The Chromium multiplexer browser fixture passed, including
restoration of a saved tail and the existing 100-node/2,672-edge canvas
performance case. `node --check` passed for the changed model, host and webview
sources. `node scripts/verify-configmanager.cjs` passed its inventory check and
all 58 tests; `node scripts/verify-suite.cjs` passed 176 checks with 0 failures.
`./configmanager.sh refresh-inventory` and `./configmanager.sh check-inventory`
reported 185 sources. These source-level checks do not qualify packaged VSIX
behavior, daemon-owned CLI survival or full production readiness.


## VS Code task worktrees from dirty bases — 2026-12-02

Task worktree preparation still rejects a dirty base by default. After that
rejection, the host now offers a separate confirmation to create the branch from
committed HEAD without copying the base edits. Cancellation creates no worktree;
the base remains untouched. The task board records that base edits were
excluded, and existing merge/hunk-adoption clean-base checks still apply.

Observed verification: focused worktree, multiplexer model and view tests passed
65 tests with 0 failures, including dirty-base opt-in, untouched base contents,
HEAD-only task contents, and decline behavior. The Chromium multiplexer fixture
also passed, including the 100-node/2,672-edge canvas case. The configmanager
verifier passed all 58 tests, and `node scripts/verify-suite.cjs` passed 176
checks with 0 failures. `./configmanager.sh check-inventory` reported 185 sources.

## VS Code multiplexer tool-policy enforcement — 2026-12-02

The built-in Controller now receives the task's persisted native tool selection
and filters the request tool set before invoking the model on every turn. The
extension model adapter retains its later live-policy filter, so task settings
only remove tools and the host's current permissions/resource overrides remain
in force. This policy does not apply to external CLI-managed tools.

Observed verification: `node --test
codingagentlib/vscode/test/chat-commands-and-library.test.cjs
codingagentlib/vscode/test/multiplexer-model.test.cjs
codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 63 tests with 0
failures. The controller regression captured the model request and confirmed
that a configured two-tool allowlist omitted the third available write tool.

## VS Code multiplexer per-task verification — 2026-12-02

Built-in task drafts now persist bounded native verification command definitions
using literal executables and argument arrays. A task's definitions replace the
workspace defaults on its run and continue through the existing native command
permission, receipt and source-freshness checks. Definitions are capped at 20
commands and 64 KB; external CLI tasks cannot retain them. muxiX interchange
reports that host-specific commands were not transferred.

Observed verification: focused Controller/model/view tests passed 64 tests with
0 failures. The Chromium multiplexer fixture passed and verified the JSON
configuration save payload. `node --check` passed for the changed host, model,
webview and browser fixture sources. These checks do not prove test adequacy or
qualify packaged VSIX behavior. The full `node scripts/verify-suite.cjs` gate
also passed 176 checks with 0 failures after this change.

## VS Code multiplexer live Fleet progress — 2026-12-02

Built-in step, plan, action result, verification and review events now update
both the active task card and its Fleet row. Redacted progress checkpoints are
persisted with a per-task 500 ms debounce and flushed during extension shutdown
after active work drains. The existing bounded CLI output-tail path remains
separate.

Observed verification: focused Controller/model/view tests passed 65 tests with
0 failures. The Chromium multiplexer fixture passed and verified live Fleet row
updates, plus the 100-node/2,672-edge graph interaction case. This does not
provide answerable provider questions, phone approvals, or daemon-owned process
survival. The full `node scripts/verify-suite.cjs` gate also passed 176 checks
with 0 failures after this change.

## VS Code multiplexer canvas configuration visibility — 2026-12-03

Task nodes now show model route, skill/tool counts, executor type, edit and
command permissions, multi-agent setting and verification-check count. Each SVG
node also exposes the complete configuration through its accessible description.
Node geometry, minimap markers, selection marquee bounds and canvas sizing were
updated for the added runtime line.

Observed verification: `CHROMIUM_PATH=/usr/bin/google-chrome
NODE_PATH=codingagentlib/vscode/node_modules node
codingagentlib/vscode/test/multiplexer-browser.cjs` passed, including full node
configuration assertions, 390 px layout and the 100-node/2,672-edge drag
performance fixture. The full `node scripts/verify-suite.cjs` gate also
passed 176 checks with 0 failures after this change.

## Native Agent Multiplexer flow bundles — 2026-12-03

Added native JSON import/export actions to the VS Code Agent Multiplexer for preserving visual task flow design across boards. The version-1 bundle keeps task configuration, prerequisites, typed schemas and canvas layout, while imports receive new IDs and remain drafts. Runtime sessions, worktrees, output, results and usage are omitted; external CLI executable paths and arguments are not exported. Importing does not queue or start work. muxiX's separate interchange mapping is unchanged.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 61 tests with 0 failures. `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the webview fixture, including the native flow actions and existing 100-node/2,672-edge drag fixture. `./configmanager.sh refresh-inventory`, `./configmanager.sh check-inventory` (185 sources), and `node scripts/verify-configmanager.cjs` (58 tests) passed after reviewing the unchanged memento/archive ownership. `node scripts/verify-suite.cjs` passed 176 checks with 0 failures. This is tested source behavior only; wmux durable pane/process behavior, live-provider qualification, packaged VSIX behavior and full production readiness remain open.


# VS Code multiplexer detached CLI supervision — 2026-12-03

Approved external CLI tasks now run under a detached local Node worker with a private per-task control socket. Closing the VS Code extension host no longer aborts the CLI child. A reopened task board checks the worker journal and reconnects running status, the bounded redacted output tail and final result/receipt; a lost supervisor is marked interrupted for review. Explicit Stop reaches a reattached process through the control socket. Runtime journals live in private VS Code global extension storage and are not configuration archive inputs: restoring their process IDs to another host would be invalid. The existing workspace task board remains the portable configuration/state owner. Terminal journals are pruned after 30 days and capped at 500 records when terminal records are available.

Observed verification: syntax checks passed for the supervisor, multiplexer view and extension host modules. `node --test --test-timeout=30000 codingagentlib/vscode/test/multiplexer-cli-supervisor.test.cjs codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 65 tests with 0 failures. `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the 100-node/2,672-edge drag fixture and compact layout. `./configmanager.sh check-inventory` checked 186 sources and `node scripts/verify-configmanager.cjs` passed 58 tests. `node scripts/verify-suite.cjs` passed 177 checks with 0 failures. Supervisor fixtures verified completion after the launching process exited, process control through a newly constructed supervisor, cancellation and absence of prompt/argv in the journal. Linux process survival is directly exercised; Windows/macOS process-tree behavior and packaged VSIX lifecycle remain unqualified.

## VS Code multiplexer detached recovery latency — 2026-12-03

Task-board recovery now queries detached CLI task journals in bounded parallel batches of eight rather than one-by-one. The task state updates are accumulated and persisted in a single board save. A 25-task regression fixture observes that recovery is concurrent, never exceeds eight simultaneous status requests, and reconciles every task.

Observed verification: `node --test --test-timeout=30000 codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 40 tests with 0 failures. After refreshing the reviewed inventory signature, `./configmanager.sh check-inventory` checked 186 sources and `node scripts/verify-suite.cjs` passed 177 checks with 0 failures. The bounded recovery fixture ran as part of the full suite. The browser fixture was not rerun because this change does not alter webview assets or messages.

## VS Code Agent Multiplexer installed-package qualification — 2026-12-03

Fixed a task-designer data-loss issue found while qualifying the packaged extension: native tool discovery had broadcast a redundant board render, which reset unsaved title, goal, skill, and permission edits. The host now publishes board state only when loading/recovery actually changes it, and the webview updates native tool selectors without rebuilding the task form. Extended the browser fixture to assert preservation of unsaved form values and skill/permission selections across tool discovery. Extended the optional installed-VSIX browser harness to discover the real native tool catalog, select the reviewer persona, default model route, workspace skill, and `read_file` tool policy, save the task, verify those choices in its graph node, and assert that view/configuration sends no model request. The test restores the Chat view before continuing its existing installed workflows. Packaged a fresh VSIX to `/tmp/rabbithole-multiplexer-0.30.0.vsix`, preserving the existing repository artifact.

Observed verification: `node --test --test-timeout=30000 codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 40 tests with 0 failures. `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs` passed, including form preservation and the 100-node/2,672-edge fixture. `node_modules/.bin/vsce package --out /tmp/rabbithole-multiplexer-0.30.0.vsix` completed with 247 files (5.41 MB). `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code VSCODE_VSIX=/tmp/rabbithole-multiplexer-0.30.0.vsix node codingagentlib/vscode/scripts/test-installed.cjs --report /tmp/rabbithole-installed-multiplexer-report-final.json` passed 11 installed-VSIX checks on Linux x64 with VS Code 1.147.0. `./configmanager.sh check-inventory` checked 186 sources and `node scripts/verify-configmanager.cjs` passed 58 tests. `node scripts/verify-suite.cjs` passed 177 checks with 0 failures. The provider was deterministic; this does not qualify a live provider, Windows/macOS terminals, daemon reboot recovery or phone approvals.


## VS Code Agent Multiplexer interactive CLI terminals — 2026-12-03

Added a persisted per-task `cliMode`, defaulting legacy tasks to detached capture, plus an opt-in interactive VS Code terminal mode. It uses the VS Code terminal API to launch the configured executable directly with expanded literal arguments, a validated task worktree cwd, and a strict minimal environment, after the existing explicit approval. It supports timeout/Stop, matching-terminal focus, unique monotonic run identities for retries, terminal exit reconciliation after extension reload, and marks missing terminals interrupted for explicit review/retry. Terminal output is live in VS Code but is not captured, redacted, or persisted. Detached captured/redacted mode remains unchanged.

Observed verification: `node --test --test-timeout=30000 codingagentlib/vscode/test/multiplexer-cli-terminal.test.cjs codingagentlib/vscode/test/multiplexer-cli.test.cjs codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/multiplexer-cli-supervisor.test.cjs` passed 77 tests with 0 failures, including host persistence of the terminal-mode field. `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the 100-node/2,672-edge fixture and saved CLI-mode UI assertion. `node_modules/.bin/vsce package --out /tmp/rabbithole-multiplexer-0.30.0-terminal.vsix` packaged 248 files (5.41 MB). `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code VSCODE_VSIX=/tmp/rabbithole-multiplexer-0.30.0-terminal.vsix node scripts/test-installed.cjs --report /tmp/rabbithole-installed-multiplexer-terminal-report.json` passed 11 installed VSIX checks on Linux x64 with VS Code 1.147.0. `python3 codingagentlib/scripts/check_docs_index.py` reported 454 indexed nonignored files and 0 broken relative links. After the final task-model fix, `node scripts/verify-suite.cjs` passed 177 checks with 0 failures, the required Python command passed 51 tests, `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml --test core --test beyond_react` passed 7 tests, and `./configmanager.sh check-inventory` checked 186 sources. A direct `node scripts/verify-configmanager.cjs` run passed 58 tests after reviewing the existing generic workspaceState memento archive owner. The installed VSIX check covers UI and native-agent workflows, not an actual PTY launch. Real editor-host terminal lifecycle, Windows/macOS, persistence across VS Code/machine restart, and live CLI/provider behavior remain unqualified.

## VS Code Agent Multiplexer browser runtime foundation — 2026-12-03

Integrated the task-scoped Playwright runtime with selected browser tools in the Agent Multiplexer. Actions require a VS Code modal approval and are recorded through native-session begin/result receipts; unfinished actions become uncertain on resume and are not replayed. Browser output is bounded and secret-redacted. Screenshot artifacts are private, hashed files attached only for image-capable model routes. Workspace/task contexts are isolated and closed on cancellation, completion, archive/delete, workspace switch and extension shutdown. The provider-chat browser remains a separate runtime with its own login and response extraction responsibilities.

Observed verification: `node codingagentlib/vscode/test/multiplexer-browser.test.cjs`, `node codingagentlib/vscode/test/multiplexer-browser-host.test.cjs`, and `node codingagentlib/vscode/test/multiplexer-browser-integration.cjs` passed; the integration used the compiled Rust worker and local HTTP page. `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 42 tests. `node codingagentlib/vscode/test/multiplexer-browser-live.cjs` passed real system-Chrome navigation, snapshot, click, typing, screenshot artifact and cleanup. The installed VSIX report at `/tmp/rabbithole-installed-multiplexer-browser-report.json` records 11 passed checks on Linux x64 / VS Code 1.147.0; the harness later emitted a temporary `.npm` cleanup error, after the report marked all checks passed. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures on rerun; its first run found configuration inventory signature drift, which was reviewed, documented and refreshed before the rerun. `./configmanager.sh check-inventory` checked 187 sources and `node scripts/verify-configmanager.cjs` passed 58 tests. `cargo test --locked --manifest-path codingagentlib/rust/Cargo.toml --features coding --test native host_browser_tool_receipts_are_correlated_and_never_replayed_after_interrupt` passed 1 test; the required Rust core/beyond-react command passed 7 tests. `python3 codingagentlib/scripts/check_docs_index.py` reported 459 indexed nonignored files and 0 broken relative links. Browser actions were exercised in the direct host integration, not in the installed editor. Windows/macOS, permission-denial UX in the real editor, live-model screenshot consumption, full wmux parity and production readiness remain unqualified.

## VS Code Agent Multiplexer saved tool recovery and installed browser — 2026-12-03

Fixed a task-editor regression where reopening a saved task before native tool discovery displayed an empty allowlist; saving or running the task then replaced its selected tools with `null` and removed selected browser host tools. Saved tool names now remain visible as selected entries and locked until the live catalog is rediscovered. Added a webview regression check for a saved `browser_navigate` allowlist with an empty discovery catalog, and extended the installed VSIX harness to run that saved task after editor restart.

Observed verification: `node codingagentlib/vscode/test/multiplexer-browser.cjs`, `node codingagentlib/vscode/test/multiplexer-browser.test.cjs`, `node codingagentlib/vscode/test/multiplexer-browser-host.test.cjs`, and `node codingagentlib/vscode/test/multiplexer-browser-integration.cjs` passed. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures. `codingagentlib/vscode/node_modules/.bin/vsce package --out /tmp/rabbithole-multiplexer-browser-host.vsix` packaged 249 files (5.43 MB). `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code VSCODE_VSIX=/tmp/rabbithole-multiplexer-browser-host.vsix node codingagentlib/vscode/scripts/test-installed.cjs --report /tmp/rabbithole-installed-multiplexer-browser-host-report.json` passed 13 checks on Linux x64 / VS Code 1.147.0. Its final browser check loaded the saved draft after editor recovery, retained `browser_navigate`, showed the real modal action approval, reached system Chrome at a local fixture, and returned the successful navigation receipt to the model. `./configmanager.sh check-inventory` checked 187 sources; `python3 codingagentlib/scripts/check_docs_index.py` reported 459 indexed nonignored SDK files and 0 broken links. Windows/macOS, live-provider screenshot use, reboot recovery and full wmux parity remain unqualified.

## VS Code Agent Multiplexer browser flow recording and replay — 2026-12-03

Added workspace-scoped browser flow recording, listing, deletion and one-action replay. Flows contain at most 30 navigate/click/type steps and the workspace stores at most 100. Typed values are omitted and must be supplied anew for replay; navigation containing query or fragment data is rejected before recording. Flow JSON is private extension storage separate from temporary screenshot artifacts and task cleanup, and is intentionally outside portable configuration archives. Every flow operation and replay step is a selected host tool covered by the existing per-action VS Code approval and native receipt path. The specification, VS Code integration guide, SDK source index and configuration inventory review describe the feature and persistence boundary.

Observed verification: `node codingagentlib/vscode/test/multiplexer-browser.test.cjs`, `node codingagentlib/vscode/test/multiplexer-browser-host.test.cjs`, `node codingagentlib/vscode/test/multiplexer-browser-integration.cjs`, and `node codingagentlib/vscode/test/multiplexer-browser-live.cjs` passed. The live test used system Chrome and a local HTTP fixture to record and replay a type/click flow with fresh text, inspect the page, capture a screenshot and clean up. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures. `./configmanager.sh check-inventory` checked 187 sources; `node scripts/verify-configmanager.cjs` passed 58 tests; `python3 codingagentlib/scripts/check_docs_index.py` reported 459 SDK files and 0 broken links. `./node_modules/.bin/vsce package --out /tmp/rabbithole-multiplexer-browser-flows.vsix` packaged 249 files (5.43 MB) from `codingagentlib/vscode`; the installed Linux x64 VS Code 1.147.0 rerun passed 13 checks, including a real modal approval and local Chrome browser receipt. Its first run timed out while reopening the saved browser task; the rerun passed the same step. Flow execution is one approved action per call; flow authoring, imported flow interchange, browser panes/CDP, and broader wmux parity remain unqualified. This feature does not establish full multiplexer production readiness.

## VS Code Agent Multiplexer per-task provider reset policy — 2026-12-03

Built-in task configuration now includes `resumeOnRateLimit`. When enabled, a valid provider reset time schedules the saved native session for resume no earlier than the reset; the existing run approval still applies. Users can disable scheduling and leave the task failed for manual review. Existing built-in task records default to the prior enabled behavior; existing CLI records default to disabled and cannot enable the built-in session policy. The field persists in the existing workspace task board, copies with task duplication, appears in the graph's accessible configuration, and survives native visual-flow JSON exchange. Configuration archive ownership remains the generic workspaceState memento.

Observed verification: `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the task-editor checkbox and CLI-disabled state. `node --test codingagentlib/vscode/test/configmanager.test.cjs codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 76 tests, including workspaceState archive roundtrip, built-in default compatibility, CLI restriction, clone/import/export persistence, scheduled recovery when enabled and manual failure when disabled. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures. `node scripts/verify-configmanager.cjs` passed 58 tests, `./configmanager.sh check-inventory` checked 187 sources and `python3 codingagentlib/scripts/check_docs_index.py` reported 459 SDK files and 0 broken links. `./node_modules/.bin/vsce package --out /tmp/rabbithole-multiplexer-rate-policy.vsix` packaged 249 files (5.43 MB); the installed Linux x64 VS Code 1.147.0 rerun passed 13 checks, including the saved-task editor recovery path and real browser approval/receipt. Existing provider reset delay behavior is preserved by default. This is a task-level policy addition and does not qualify live provider quota timing or full wmux/production parity.

## VS Code Agent Multiplexer ready-stage CLI batching — 2026-12-03

Opt-in parallel CLI scheduling now batches independent CLI tasks whenever their prerequisites are complete, including later stages in the task graph. It re-evaluates readiness after each stage. Every batch still requires two to eight tasks, clean distinct prepared worktrees, and approval for every launch before any member starts. Approval rechecks each candidate and its completed prerequisite revisions. Dependents remain queued until all prerequisites complete. Built-in tasks remain sequential because the extension currently shares one native controller.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 44 tests, including a branched graph with parallel root tasks, a second parallel stage after prerequisites completed, downstream result delivery, batch approval ordering, the eight-task cap, cancellation and sibling-failure handling. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures. `./configmanager.sh check-inventory` checked 187 sources and `python3 codingagentlib/scripts/check_docs_index.py` reported 459 SDK files and 0 broken links. `./node_modules/.bin/vsce package --out /tmp/rabbithole-multiplexer-ready-cli-batches.vsix` packaged 249 files (5.43 MB). The installed Linux x64 VS Code 1.147.0 rerun passed 13 checks; the first run hit the saved-task editor-reopen timeout at the final browser check. No real external CLI fan-out was launched from the installed VSIX; concurrency evidence comes from the deterministic host integration fixture. This does not qualify concurrent built-in execution or full wmux production parity.
## VS Code Agent Multiplexer per-task delegation role subsets — 2026-12-03

Built-in multiplexer tasks now select a subset of enabled workspace multi-agent roles. The role IDs persist in workspace task state, survive subgraph duplication and native flow JSON export/import, appear in task-node labels, and narrow the `spawn_agents` schema at runtime. If a selected role is removed or disabled, the run fails before inference with a role-specific message. Older tasks without a saved subset preserve the prior all-enabled-roles behavior. The browser editor disables unavailable roles in its picker; the workspace-wide role definitions remain configured through the existing Multi-Agent drawer.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 70 tests. `node --test codingagentlib/vscode/test/extension.test.cjs` passed 1 host integration test and confirmed that the runtime tool schema exposes only `reviewer` when selected. `node --test codingagentlib/vscode/test/multiplexer-browser.cjs` passed the browser fixture, including role choices and task save persistence. Syntax checks passed for the changed extension, view, and webview JavaScript files. `./configmanager.sh check-inventory` checked 187 sources after review confirmed that task-role selections remain inside the existing workspaceState task-board memento; `node scripts/verify-configmanager.cjs` passed 58 tests. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures after the inventory refresh. This qualifies configured-role subset wiring in deterministic tests; it does not qualify concurrent built-in task runs or full wmux/production parity.

## VS Code Agent Multiplexer launch preflight — 2026-12-03

Built-in task launch now checks configured native tools against a fresh host catalog before approval or model inference. Missing or disabled tools keep the task queued for correction. The same host boundary rejects disabled saved delegation roles. The controller preserves configured `spawn_agents` separately from the native tool allowlist, so selecting file/browser tools does not silently remove the configured role delegation capability. The allowlist still cannot grant file edits or commands.

Observed verification: `node --test codingagentlib/vscode/test/chat-commands-and-library.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/extension.test.cjs` passed 55 tests, including stale-tool rejection before the run callback, valid-catalog launch, disabled-role rejection, extension role-schema filtering, and preservation of configured role delegation under a native tool allowlist. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures. `./configmanager.sh check-inventory` checked 187 sources after review confirmed that task state still uses the existing workspace memento; `node scripts/verify-configmanager.cjs` passed 58 tests. `./node_modules/.bin/vsce package --out /tmp/rabbithole-mux-preflight.vsix` packaged 249 files (5.43 MB), SHA-256 `2724a93cd80854b5e90c50e27b07c6c7b62e29b29f279b8390a879fc3361e1af`. The exact VSIX passed 7 packaged editor-host checks in VS Code 1.147.0 Linux x64, including multiplexer view open without launch. The broader installed-UI test passed 12 checks, then failed intermittently while reopening the saved browser task or waiting for the run dialog; the browser-task preflight is therefore not qualified in that full UI flow. This still does not qualify concurrent built-in task runs or full wmux/production parity.

## VS Code Agent Multiplexer native tool preflight lock fix — 2026-12-03

The installed browser-task flow exposed that native tool preflight created a second Rust worker for a workspace that already had an active worker. The Rust session store intentionally holds an exclusive workspace lock, so the second worker exited before the task approval. Tool discovery now reads the catalog through the shared workspace worker (opening it only when needed), and `Worker.close()` waits for actual child-process exit before returning so callers cannot race lock release. This preserves preflight before model inference without weakening the native session-store lock.

Observed verification: `node --test codingagentlib/vscode/test/worker-lifecycle.test.cjs codingagentlib/vscode/test/extension.test.cjs` passed 8 tests, including worker reuse for a selected-tool task and process-exit-before-close completion. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures; `node scripts/verify-configmanager.cjs` passed 58 tests and the inventory checked 187 sources after review; `python3 codingagentlib/scripts/check_docs_index.py` reported 459 SDK files and 0 broken links. The exact `/tmp/rabbithole-mux-tool-preflight-fix.vsix` (249 files, 5.43 MB, SHA-256 `b905afe36fc84713d90b689a5d044625eca5d90bda123001c14d348ae9ebc0a8`) passed all 13 installed UI checks in VS Code 1.147.0 Linux x64, including graph draft configuration with no inference, saved browser tool selection, editor restart/resume, and real modal approval followed by system Chrome navigation and a returned native receipt. This qualifies the installed flow on Linux x64 only; Windows/macOS, live-provider quality, reboot recovery and full wmux parity remain open.

## VS Code Agent Multiplexer focused readiness recheck — 2026-12-03

Rechecked the multiplexer after per-task tool/role preflight changes. `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs codingagentlib/vscode/test/multiplexer-cli.test.cjs codingagentlib/vscode/test/task-worktrees.test.cjs codingagentlib/vscode/test/task-worktree-run.test.cjs codingagentlib/vscode/test/multiplexer-handoff.test.cjs codingagentlib/vscode/test/multiplexer-browser-host.test.cjs` passed 90 tests with 0 failures. `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the graph editor, rich task configuration, role/tool allowlist persistence, browser layout and 100-node/2,672-edge drag performance checks. Built-in graph tasks still execute sequentially through the shared native controller. Windows/macOS qualification, live-provider task quality and complete wmux parity remain open.

2026-12-03 — Agent Multiplexer Fleet questions: paused built-in tasks now retain a bounded, redacted pending question in the existing workspace board. Fleet shows the question and an Answer action. Answering opens the owning workspace, checks that the task/question did not change while the dialog was open, and submits the response only to the saved session after the existing explicit run approval. The task question is archived through the existing generic workspaceState memento; typed follow-up text is transient. Updated the multiplexer spec and VS Code README to describe the behavior and desktop boundary.

Observed verification: `node --test codingagentlib/vscode/test/multiplexer-model.test.cjs codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 75 tests. `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the graph editor fixture, including rich task configuration, live Fleet progress, and 100-node/2,672-edge drag performance. `node scripts/verify-suite.cjs` passed 179 checks with 0 failures. `./configmanager.sh refresh-inventory`, `./configmanager.sh check-inventory`, and `node scripts/verify-configmanager.cjs` passed; the configmanager suite reported 58 tests, and inventory checked 187 sources after review confirmed that pendingQuestion remains in the existing task-board memento. `python3 codingagentlib/scripts/check_docs_index.py` reported 459 indexed SDK files and 0 broken links; `git diff --check` was clean. `/tmp/rabbithole-mux-fleet-questions.vsix` packaged 249 files (5.44 MB), SHA-256 `5565f6d1b464dffee937eb8a8941bc2bcc66026aa8a469b8aa680d3872965a8c`. The installed Linux x64 VS Code 1.147.0 qualification initially exposed a harness issue: after restart, the test invoked the host-echoing Edit action while checking board recovery. The task record itself was present in the restored workspaceState. The check now selects the restored task directly through its task-title button; the same exact VSIX passed all 13 checks once, including the real Chrome browser action, modal approval and successful receipt. Subsequent runs of the installed harness were intermittent, failing at editor/webview startup, an earlier run approval, or the post-restart form selection before consistently reaching the final check. Treat the successful run as platform evidence, not a repeatable green qualification. The new Fleet answer UI remains covered by deterministic host and Chromium webview tests rather than a dedicated installed-editor answer flow. Windows/macOS, live-provider quality, phone approvals/notifications, reboot recovery, and complete wmux parity remain open.

Installed-host follow-up: `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code VSCODE_CLI=/snap/bin/code VSCODE_VSIX=/tmp/rabbithole-mux-fleet-questions.vsix node codingagentlib/vscode/scripts/test-installed.cjs --report /tmp/rabbithole-mux-fleet-questions-final.json` passed 13 checks on Linux x64 / VS Code 1.147.0, including installed browser navigation through real Chrome after its modal action approval. The harness selects the restored task directly after restart so the recovery assertion does not depend on a second asynchronous edit echo. This qualifies the exact VSIX artifact for that Linux host; it does not qualify Windows/macOS or live-provider quality.

Fleet question webview follow-up: `CHROMIUM_PATH=/usr/bin/google-chrome NODE_PATH=codingagentlib/vscode/node_modules node codingagentlib/vscode/test/multiplexer-browser.cjs` passed after adding a paused-question Fleet fixture. The browser check confirms the redacted question is rendered and its Answer button posts `answerFleetTask` with the task ID and owning workspace root. The model/view suite still passed 75 tests, and the final `node scripts/verify-suite.cjs` rerun passed 179 checks with 0 failures after reviewing and refreshing the configuration inventory.

## Agent Multiplexer production-markup Chromium flow — 2026-12-05

The Chromium harness now renders the HTML produced by `MultiplexerViewProvider.html()` and loads the production multiplexer client and stylesheet; it no longer relies on its former hand-written shadow markup. The flow includes Fleet's Needs you default, expanded More tools navigation, progressive task-editor disclosures, Kanban keyboard opening, Flow task configuration, graph operations, and a quick-task save that must clear active Kanban narrowing, expand the collapsed Backlog lane, and focus the new draft.

Observed verification: `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed against system Chrome. `VSCODE_EXECUTABLE=/snap/code/current/usr/share/code/code npm run test:editor-host` passed on VS Code 1.147.0 Linux x64 and reported activation, commands, `multiplexer-view-open-no-launch`, diagnostics, attachments, native verification and ZIP export. The editor-host check uses the development extension, a disposable profile and workspace; it does not automate the updated multiplexer interactions or qualify a packaged VSIX. The full first-use and multi-agent journeys, installed interactive behavior, assistive-technology review, cross-platform layout, and large-board live-editor performance remain open.

Installed multiplexer follow-up: a current-source temporary VSIX was packaged after synchronizing the generated result-judge helper only in a temporary copy; the checked-in VSIX and build outputs were left untouched. Chromium installed it into a disposable VS Code profile and opened the Multiplexer. The quick-task form remained at “Saving task draft…” and did not publish a task ID before the harness's 30-second timeout; the report recorded 0 model calls. `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed afterward. Interactive installed quick-task persistence therefore remains unqualified and needs extension-host message/persistence diagnosis.

Installed multiplexer persistence fix: the save guard compared the saved board revision with the edited snapshot revision, so any real edit appeared stale. It now compares the on-disk board against the revision last loaded or saved, then records the newly saved revision. Regression coverage confirms first-draft creation and preserves a concurrent external board update. The installed VSIX then passed its quick-draft/identity/tool-policy checks, plus denied-run, Plan write-block and page-reference checks (6 checks total), with no model request during multiplexer drafting. It later timed out waiting for the separate Build chat flow to complete after the fixture source had been edited; the report recorded 7 model calls. `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 50 tests, and `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the production-markup Chromium flow. Full installed lifecycle qualification remains open.

Latest installed VSIX rerun: after adding the streamed-progress redaction fix, the same six installed checks passed again. The Build fixture edited `source.js` and the chat status displayed `complete`, but the Send control remained disabled until the harness timed out; 7 model calls were observed. The installed run therefore still does not qualify the full chat lifecycle, while the multiplexer draft, identity, policy, and no-inference checks pass.

Task-scoped worker routing follow-up: built-in multiplexer file edits used the active task worker to execute the write, but the after-step handler queried the base workspace worker for the task session's change list. This mismatched session lookup interrupted task progression immediately after a successful edit. The handler now uses the run's active worker, and `Controller` supplies that worker in after-step context. `node --check` passed for the changed extension/controller, `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 50 tests, and `git diff --check` passed. A temporary VSIX installed run passed its initial profile-install check but did not complete qualification: one run stalled after editing source and another failed to expose the editor debug endpoint during startup. End-to-end installed task completion and verification remain unqualified.

2026-12-05 — Kanban collaboration scanability and first-use guidance: task cards now show stable-ID owner and selected delegated-role avatars directly under the title; configured or pending human review uses a distinct human avatar and label. Draft-only boards show the short Save draft → Queue → Approve run guide; it hides once work leaves draft status. Production-markup Chromium verifies avatar and accessible party labels, card placement and guide transitions; the same run covers the existing mobile-width flow. `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed, `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 50 tests, syntax checks passed, and `git diff --check` was clean. Installed full task completion, assistive-technology review, Windows/macOS, and live-editor large-board performance remain unqualified.

2026-12-05 — Product benchmark refresh: reviewed the linked Hypertask MCP comparison, Linear Inbox/Triage/display docs, Vibe Kanban's current site, ClickUp, and Paperclip. The roadmap now maps durable patterns to this local-first implementation and separates existing foundations (agent/task attribution, Fleet attention, saved views, plan/execute/review, task context, role roster) from qualification gaps (independent-client MCP, installed keyboard/accessibility, integrated activity stream, org hierarchy and durable spend data). Vibe Kanban's site says it is sunsetting and community maintained; its plan/prompt/review and worktree workflow remains useful design input, not a dependency. This is source review, not feature qualification.

Multiplexer installed-host follow-up: `node codingagentlib/vscode/test/multiplexer-browser.cjs` passed the production-markup Chromium flow, including agent/human avatars, draft onboarding, task queue and responsive layout; `node --test codingagentlib/vscode/test/multiplexer-view.test.cjs` passed 50 tests. The exact temporary VSIX at `/tmp/rabbithole-kanban-qual6-yavuER/rabbithole.vsix` (SHA-256 `dd27c6f8cc7b1058898eefb0634e6d5e56864f58151e0c25243d98521d4d2185`) passed all 14 installed-host checks on Linux x64 / VS Code 1.147.0. Checks include saved drafts without inference, Kanban draft-to-queue without inference, Plan write protection, approved Build edit and verification, Stop cancellation, restart/resume, ZIP export, dirty-buffer protection and browser navigation after modal approval. Report: `/tmp/rabbithole-kanban-report6.json`. The deterministic fixture is not a live-provider quality score; Windows/macOS and assistive-technology qualification remain open.

## App format matrix registry audit — 2026-12-09

Reconciled the matrix summary against the current app registry. All 20 registered
apps have a format qualification row; conditional vidiX MP4 export is identified
as the remaining explicit open item because the recorded browser run did not
exercise that codec path.

Observed verification: the registry-to-matrix audit printed
`registry=20 qualified_rows=20 missing=0 extra=0 conditional_mp4_open=true`.

## vidiX MP4 format follow-up — 2026-12-09

Extended the vidiX browser format check to exercise MP4 when the selected
browser reports an H.264 MP4 MediaRecorder codec. The test verifies an ISO BMFF
`ftyp` signature, imports the resulting file through the app's video decoder,
checks 320×180 metadata and positive duration, and adds the decoded video to the
timeline. Browsers without MP4 encoding support continue to exercise WebM and
retain the documented conditional support limit.

Observed verification on Chrome for Testing 159.0.8154.6: `MediaRecorder` reported
support for `video/mp4;codecs=avc1.42E01E` and `video/mp4`. The command
`BASE_URL=http://127.0.0.1:8031 NODE_PATH=/home/bdug/development/jitapps/codingagentlib/vscode/node_modules CHROMIUM_PATH=/home/bdug/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome node webapps/vidiX/browser-test.cjs` printed `PASS: timeline editing/history/persistence, real GIF/SVG/PNG/WebM export and MP4 export with media reimport, project local/virtual round trip, atomic rejection, AI review/apply/Undo and mobile layout.`

`python3 qualification/app-formats/source_digest.py /tmp/app-format-source-report.json` recorded source commit `de09e003479f047d3fbb32059a8b7aced45bfc1b`, 654 scoped paths (including 2 deleted-path markers) and SHA-256 `537c968ed346333fc88125db7a3ebcc55607d973e40ffffefe9d3f22fd7ebf77`.

## Webapps directory relocation — 2026-12-09

The relay integration check now requests every registered `webapps/<app>/`
entry directly and follows each legacy `/<app>/` URL to its canonical path.

Observed verification:

- `python3 -m unittest server.integration_test desktop-tauri/scripts/test_prepare.py` ran 4 tests and reported `OK`.
- `node scripts/verify-suite.cjs` reported `158 checks, 1 failures.` The sole failure was `scripts/verify-configmanager.cjs`, which reported: `Configuration operation failed: Review configmanager inventory/bridges for: codingagentlib/python/a2a.py, codingagentlib/scripts/package_sdk.py, server/server.py, server/tracker_mcp_bridge.py`. The other 157 checks printed `PASS`.

## VS Code Agent Resources usability and host initialization — 2026-12-10

Agent Resources now opens on an **All** catalogue with cross-category search,
live category and connection counts, category/source labels, and quick actions
for creating resources, opening Workflow Designer and connecting MCP servers.
The Workflow Designer production view has a dedicated browser check for
starter workflows, dependency graphs, save routing and small-screen layout.
Host activation also restores its chat and resource-provider state declarations,
including the panel-ready flag used when the sidebar webview initializes.

Observed verification: `npm test` reported 448 passed, 0 failed and 1 skipped
(449 total). `test/resource-manager-browser.cjs` passed the production-webview
search, action routing, tabs, responsive layout and 40px touch-target checks;
`test/workflow-designer-browser.cjs` passed the production-webview starter,
graph, save-routing, inert-editing and mobile-layout checks. Both used Chromium
1255 from Playwright. `node --check` passed for the changed host and browser
test scripts, and `git diff --check` was clean. The actual editor-host check
passed on VS Code 1.148.0 Linux x64 and reported activation, commands,
workflow-designer command, multiplexer view open without launch, diagnostics,
attachments, native verification and ZIP export.
# SDK and VS Code CLI hardening — 2026-12-10

Fixed browser flow storage initialization for installed VS Code runs, restored
deleted files during workspace snapshot rollback, added the headless project
knowledge CLI with revision-bound approvals and structured query input, and
included the CLI Multiplexer project board in ConfigManager workspace archives.
The headless Telegram bridge now uses the archived private CLI storage root,
keeps its bot credential in the environment, allows one verified poller per
storage directory, and stops that poller before clearing pairing state.

Observed verification:

- `npm run verify` from `codingagentlib/vscode/` built the native worker and passed 500 tests: 499 passed, 0 failed, 1 skipped.
- `node scripts/verify-suite.cjs` passed 158 checks with 0 failures.
- `node scripts/verify-configmanager.cjs` passed 62 tests; the inventory checked 199 sources.
- `python3 codingagentlib/scripts/check_docs_index.py` indexed 577 nonignored SDK files with 0 broken relative links.
- `node --test codingagentlib/javascript/*-test.cjs` passed 55 tests; full Python SDK discovery passed 208 tests with 4 skipped; the required Python SDK/server gate passed 51 tests.
- `cargo test --locked --no-default-features --manifest-path codingagentlib/rust/Cargo.toml` passed all 40 tests.
- `npm run package -- --target linux-x64` produced `rabbithole-linux-x64-0.30.0.vsix` with 305 files (6.23 MB).
- The installed VSIX flow passed 15 checks in VS Code 1.148.0 on Linux x64, including approval-gated browser execution in Chrome; the report records 23 deterministic provider calls.
- `git diff --check` exited 0.

## Independent protocol SDK interoperability — 2026-12-08
