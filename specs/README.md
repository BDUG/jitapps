# Spec-Driven Development (SDD)

This directory tracks formal specifications, acceptance criteria, and live verification status for the TLAL OS suite, its 20 local-first apps, the Coding Agent, and the Python / JavaScript / Rust SDKs.

## Workflow

1. **Specify** (`*-SPEC.md`): Define scope, contracts, invariants, security boundaries, and acceptance criteria before or alongside implementation.
2. **Implement**: Build against the specification without weakening existing invariants or contracts.
3. **Verify**: Execute deterministic unit, integration, and packaging checks (`node scripts/verify-suite.cjs`, `python3 -m unittest ...`, `cargo test ...`).
4. **Report** (`APPS-STATUS-REPORT.md`): Record only directly observed test commands, counts, and outcomes. Unexecuted checks (such as browser suites when Playwright is absent) must be marked explicitly rather than claimed as passing.

## Index

### Suite and app contracts

- [SUITE-SPEC.md](SUITE-SPEC.md) — Suite-wide architecture, security, UX, and app contract invariants across all 20 apps.
- [CNCFIX-SPEC.md](CNCFIX-SPEC.md) — `cncfiX` CNCF Landscape Diagram Builder specification.
- [FLOW-DESIGNER-SPEC.md](FLOW-DESIGNER-SPEC.md) — Visual workflow editing, task configuration, execution boundaries and production acceptance for automatextiX.
- [CONFIGMANAGER-SPEC.md](CONFIGMANAGER-SPEC.md) — Private configuration ZIPs, credential/browser/editor exchange, restore invariants and maintenance gates.
- [DATABASE-SPEC.md](DATABASE-SPEC.md) — SuiteDB document/vector/graph contracts and qualification.
- [REMOTE-WORKSPACE-STORE-SPEC.md](REMOTE-WORKSPACE-STORE-SPEC.md) — RabbitHole and Agent Multiplexer shared database storage, provider schema, migration, and multi-install collaboration.
- [LOCALRELAYINFERENCE-SPEC.md](LOCALRELAYINFERENCE-SPEC.md) — Interactive local relay/LFM3 launch, configuration and screenshot evidence.
- [MODEL-HOSTING-SPEC.md](MODEL-HOSTING-SPEC.md) — Optional Lighter hosting, local inference profiles, per-input routing and relay management.

### Coding Agent and integrations

- [CODING-AGENT-SPEC.md](CODING-AGENT-SPEC.md) — Coding Agent runtime, `ReactAgent`, `uv` Python environments, `ScriptLibrary`, `MemoryManager`, `StructMem`/`egGENT`/`A-MEM`/`MAGMA`/`GAM`, conversation compression, and SDKs.
- [AGENT-PROFILE-SPEC.md](AGENT-PROFILE-SPEC.md) — Portable ontology, semantic workflow, constraints, optional settings snapshot, and VS Code profile editor contract for the agent harness.
- [VSCODE-CLI-SPEC.md](VSCODE-CLI-SPEC.md) — Headless RabbitHole CLI architecture, permission invariants, parity areas and acceptance criteria.
- [WISPER-SPEC.md](WISPER-SPEC.md) — Portable versioned conversation archives across suite chat and Coding Agent SDKs.
- [EXT-SPEC.md](EXT-SPEC.md) — Coding Agent Extension Pack v1.2; [implementation and acceptance map](EXT-IMPLEMENTATION.md).
- [MCP-SERVER-INTEGRATIONS-SPEC.md](MCP-SERVER-INTEGRATIONS-SPEC.md) — Boundary between local Suite MCP servers and provider-hosted integrations, security invariants, and integration acceptance criteria.
- [AGENT-MULTIPLEXER-TRACKER-SYNC-SPEC.md](AGENT-MULTIPLEXER-TRACKER-SYNC-SPEC.md) — Optional VS Code Agent Multiplexer task sources, provider-neutral sync behavior, and explicit MCP publish boundaries.

### Qualification, status, and planning

- [RELEASE-QUALIFICATION-SPEC.md](RELEASE-QUALIFICATION-SPEC.md) — Live reliability, installed-editor, app format, independent protocol, sandbox and CI qualification requirements.
- [APP-FORMAT-MATRIX.md](APP-FORMAT-MATRIX.md) — Advertised app formats and open per-format import/edit/export/reopen qualification.
- [CODING-AGENT-COMPLETION-AUDIT.md](CODING-AGENT-COMPLETION-AUDIT.md) — Requirement-by-requirement evidence and remaining production qualification.
- [CODING-AGENT-GAPS.md](CODING-AGENT-GAPS.md) — Source-backed feature assessment, acceptance requirements and implementation ledger.
- [COMPETITIVE-GAP-ASSESSMENT.md](COMPETITIVE-GAP-ASSESSMENT.md) — Dated qualitative gap comparison against agent frameworks, chat products and local-model tools.
- [APPS-STATUS-REPORT.md](APPS-STATUS-REPORT.md) — Current implementation and test-verification status report for all 20 apps, server, and SDKs.
- [AGENT-MULTIPLEXER-UX-ROADMAP.md](AGENT-MULTIPLEXER-UX-ROADMAP.md) — Product principles, reference-derived capability map, prioritized UX/MCP plan, acceptance gates, and current qualification gaps for the VS Code Agent Multiplexer.

### Related documentation

- [TLAL OS Documentation Book](../docs/BOOK.md) — Guided entry point to maintained guides, SDK references, and specifications.
- [Coding Agent & SDK Handbook](../docs/coding-agent-book/HANDBOOK.md) — Practical cookbooks for Python, JavaScript/TypeScript, Rust, and the CLI.

