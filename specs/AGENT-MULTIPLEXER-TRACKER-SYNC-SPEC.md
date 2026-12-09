# VS Code Agent Multiplexer external task source

## Purpose

The VS Code Agent Multiplexer can use an external task system as an optional,
workspace-scoped source for task drafts. A user may import task descriptions and
explicitly publish a local task title and goal through the Rust tracker MCP
server in [`mcp-server`](../mcp-server/README.md).

Supported providers include Jira, Linear, Shortcut, Azure DevOps, GitHub Issues,
GitHub Projects, GitLab, YouTrack, Plane, OpenProject, Redmine, and Taiga.

## Architecture

The VS Code webview sends commands to the extension host. The extension host
calls the local Suite server at `POST /api/trackers`; the bridge launches the
Rust MCP stdio server and forwards one tool call. Requests require a loopback
Suite origin, same-origin request metadata, and `X-Architex-Request: 1`.
Redirects are rejected, responses are bounded, and writes are never retried.

The workspace setting stores provider and project identifiers, API base URL,
and Jira API selection details. It never stores credentials. The extension asks
for a token for each explicit synchronization or publish action.

## Import and refresh

- Sync is a user action. It lists at most 100 records from the selected provider
  and adds previously unlinked records to the current workspace board as drafts.
- Existing tasks are matched by provider, base URL, target, workspace, project,
  and provider issue ID. Sync does not delete tasks or change their Multiplexer
  status, permissions, execution settings, comments, or dependencies.
- A linked task retains the remote key, URL, source status, and field hashes.
  Refreshes can update title and goal when only the remote value changed.
  Local-only edits remain in place. If both sides changed since the last sync,
  neither value is overwritten and the conflict is reported for review.
- External lifecycle values remain descriptive metadata and never queue or run a
  local task.

## Explicit publish

A user may create a remote issue for a saved task or update an issue already
linked to that task. A native confirmation identifies the remote provider and
operation. Only the task title and goal are sent as summary and description.
There is no automatic publish, comment sync, sprint sync, lifecycle mapping, or
write retry. If a timeout or transport failure leaves the remote outcome
uncertain, inspect the provider before retrying.

GitHub Projects creates or links a repository issue and may add it to a Project
V2 board. Project fields can be changed through their separate MCP tools; the
Multiplexer task action does not write those fields.

## Provider details and limits

- Jira Cloud uses REST v3 with the account email and API token; Jira Data Center
  may use REST v2 with a personal access token.
- Azure DevOps uses an organization base URL, project, and work item type.
- GitHub Projects uses a Project V2 node ID and GraphQL; issue creation also
  requires a repository. If the optional workspace repository is blank, the
  Multiplexer asks for `owner/repository` for that publish action only.
- Imports are limited to the first 100 returned records. Pagination and live
  provider qualification are not provided by the local bridge.

## Acceptance requirements

- Configuration is scoped to the open workspace and contains no token.
- Sync works only through the configured same-origin local Suite service.
- Imported records are drafts and do not inherit external lifecycle status.
- Refresh does not replace locally edited fields and reports two-sided conflicts.
- Publish requires a native confirmation and saves the returned issue reference.
- A failed or timed-out write is never silently repeated.
- Board state changes during a remote list request are detected before local
  writes are saved.
