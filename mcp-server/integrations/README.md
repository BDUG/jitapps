# Vendor MCP integrations

Use the provider's hosted MCP server through the MCP client in the selected agent
host. This keeps provider OAuth, tenant consent, and API policy in the provider
and host. The Suite does not proxy these requests or keep provider credentials.

## Connect from VS Code

For a Copilot session, select the **Copilot** harness, open **Chat: Open
Customizations**, choose **MCP Servers**, then **Add Server**. Add the provider's
HTTP endpoint from the table below and complete its sign-in flow. Configure the
server in the Copilot user file (`~/.copilot/mcp-config.json`, or
`$COPILOT_HOME/mcp-config.json`) for personal use, or in a workspace-root
`.mcp.json` when workspace MCP configuration is enabled. Both current Copilot
files use the `mcpServers` format. The older `.vscode/mcp.json` `servers` format
belongs to VS Code's deprecated Local harness; see the
[VS Code configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration)
before reusing an existing file.

Add only providers needed for the work. Provider servers may expose tools that
create, update, or delete remote data; review the discovered tools and provider
permissions before use. Configuration alone does not confirm that sign-in and a
tool call work.

## Available upstream servers

| Provider | Endpoint | Authentication and setup |
| --- | --- | --- |
| GitHub | `https://api.githubcopilot.com/mcp/readonly` | Sign in through the MCP client. This endpoint restricts the server to read-only tools. Remove `/readonly` only when write tools are intentionally needed. [Official server](https://github.com/github/github-mcp-server) |
| GitLab | `https://gitlab.com/api/v4/mcp` | OAuth discovery or a scoped GitLab access token. Self-managed instances use their own host. [Setup](https://docs.gitlab.com/user/model_context_protocol/mcp_server/) |
| Slack | `https://mcp.slack.com/mcp` | Requires an approved internal or Marketplace Slack app and its registered OAuth client ID; Slack does not support Dynamic Client Registration. [Setup](https://docs.slack.dev/ai/slack-mcp-server/) |
| Google Drive | `https://drivemcp.googleapis.com/mcp/v1` | Requires a Google Cloud project, enabled MCP service and Drive API, and an AI-agent OAuth client. [Setup](https://developers.google.com/workspace/drive/api/guides/configure-mcp-server) |
| Google Docs | `https://docsmcp.googleapis.com/mcp/v1` | Requires a Google Cloud project, enabled MCP service and Docs API, and an AI-agent OAuth client. [Setup](https://developers.google.com/workspace/docs/api/guides/configure-mcp-server) |
| Notion | `https://mcp.notion.com/mcp` | OAuth; access follows the signed-in user's Notion permissions and workspace admin controls. [Setup](https://www.notion.com/help/notion-mcp) |
| Atlassian Rovo | `https://mcp.atlassian.com/v2/mcp` | OAuth 2.1; exposes supported Jira, Confluence, Bitbucket and Rovo tools according to account access. [Setup](https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server) |
| AWS | Region-specific, such as `https://aws-mcp.eu-central-1.api.aws/mcp` | Hosted OAuth is available; SigV4 is another option through AWS's local proxy. Choose the correct region and least-privilege permissions. [Setup](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/getting-started-aws-mcp-server.html) |
| Datadog | Region/site-specific, for example `https://mcp.datadoghq.com/v1/mcp` | OAuth and a site-specific endpoint. Some sites are not supported. [Setup](https://docs.datadoghq.com/mcp_server/setup/) |
| Microsoft Work IQ (including Teams) | `https://workiq.svc.cloud.microsoft/mcp` | Microsoft Entra sign-in and tenant consent/policy. Work IQ can access Microsoft 365 resources including Teams messages. [Overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/mcp/overview) |

Provider endpoints and setup requirements can change; follow the linked official
documentation when adding a server. Google requires a registered client because
its OAuth server does not support Dynamic Client Registration. For Slack, the
client app must be eligible to use Slack MCP. The default VS Code sign-in flow
cannot create either provider's required app registration for you.

## Local Suite servers

The repository also provides independently hosted stdio MCP servers:

- `tracker-mcp-server`: Jira, Linear, Shortcut, Azure DevOps, GitHub Issues and
  Projects, GitLab, YouTrack, Plane, OpenProject, Redmine and Taiga. Its task
  board bridge is described in the [tracker specification](../../specs/AGENT-MULTIPLEXER-TRACKER-SYNC-SPEC.md).
  Build from its package with
  `cargo build --release --locked --manifest-path mcp-server/tracker/Cargo.toml`;
  the binary is `mcp-server/target/release/tracker-mcp-server` (add `.exe` on
  Windows).
- `service-mcp-server`: read-only GitHub.com and GitLab.com repository, pull/merge
  request and CI visibility. Build with:

  ```sh
  cargo build --release --locked --manifest-path mcp-server/code-hosting/Cargo.toml
  ```

  Add it to an MCP client as a local stdio server and set the command to the
  full path of `mcp-server/target/release/service-mcp-server` (add `.exe`
  on Windows). Its token argument is
  only suitable for a client that collects secret tool arguments outside the
  model conversation; otherwise, use the provider's OAuth server above.

## Not included

- **Discord guild operations:** no first-party operational Discord MCP endpoint
  is documented here. Community servers need a separate review before adoption.
- **Kubernetes:** no first-party hosted Kubernetes MCP endpoint is included.
  Local/community servers require a separate review of kubectl context, RBAC,
  namespace scope, and write-capable tools.

These are catalog gaps, not claims that no third-party MCP servers exist.
