# Documentation index

Use this page to find the maintained guide for each task. The repository root
[README](../README.md) is the project overview and quick start; this page routes
to the detailed references without copying their content.

## Start here

| Need | Read |
| --- | --- |
| Understand the project, app suite, and quick start | [Root README](../README.md) |
| Choose a Coding Agent SDK or host integration | [SDK HOWTO and source index](../codingagentlib/README.md#howto) |
| Import or export portable chat and SDK conversations | [Wisper contract](../specs/WISPER-SPEC.md), [SDK archive API](../codingagentlib/SDK.md#wisper-conversation-archives), and [shared chat guide](../shared-ai/README.md) |
| Learn the agent request/action/observation loop | [Coding Agent Handbook](coding-agent-book/README.md) and [ReAct walkthrough](REACT.md) |
| Build local packages | [Build guide](BUILDING.md) |
| Check specifications and current qualification evidence | [Specifications index](../specs/README.md) and [status report](../specs/APPS-STATUS-REPORT.md) |

## Product and engineering guides

- [UI style guide](TLAL-OS-STYLE-GUIDE.md) and [interface reference](UI-STYLE.md)
- [Tools and app integrations](TOOLS.md) and [20-app requirements map](../codingagentlib/apps.md)
- [Coding Agent capabilities](CODING-AGENT-CAPABILITIES.md)
- [Product quality roadmap](PRODUCT-ROADMAP.md)
- [Shared skills catalog](SHARED-SKILLS.md)
- [Button verification](BUTTON-VERIFICATION.md)

## Configuration and operations

- [Configuration archive and restore](CONFIGMANAGER.md)
- [Graphical RabbitHole configuration](CONFIGRABBITHOLE.md)
- [Google sign-in](GOOGLE-SIGN-IN.md)
- [Local relay inference](LOCALRELAYINFERENCE.md)
- [RabbitHole VS Code quick start](VSCODEGETSTARTED.md)
- [Agent Multiplexer concepts](MULTIPLEXER.md)
- [Local server and relay operations](../server/README.md)
- [Shared app shell and workspace](../shared-suite/README.md)
- [RabbitHole VS Code guide](../codingagentlib/vscode/README.md)
- [Tauri desktop guide](../desktop-tauri/README.md)

## Detailed SDK references

The SDK README is the integration selector and complete source-file index. Use
its linked references for specific behavior rather than treating this index as
an independent API contract.

- [Portable SDK contracts and integration guide](../codingagentlib/README.md)
- [SuiteDB protocols and operations](../codingagentlib/DATABASE.md)
- [Feature assessment and integration examples](../codingagentlib/FEATURES.md)
- [Python/Rust/browser/Node how-to book](coding-agent-book/README.md)
- [Worked SVG editing example](coding-agent-book/SVG-EDITING.md)
- [Rust SDK details](../codingagentlib/rust/README.md)
- [Extension Pack](../codingagentlib/extension_pack/README.md)

## Specifications and evidence

Specifications live in [`specs/`](../specs/README.md). Their acceptance criteria
are normative for the behavior they cover; implementation and test claims belong
in the [status report](../specs/APPS-STATUS-REPORT.md) only when directly
observed. App-specific user guides remain beside each app in its `README.md`.
