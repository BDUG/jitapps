# MCP Server Integrations

## Purpose

Provide a clear MCP integration path for task trackers, code hosts, collaboration,
documents, cloud services and observability tools. Use vendor maintained remote
servers through the host MCP client where available, and keep focused local Rust
servers for Suite specific behavior.

## Integration boundary

- The tracker server remains the custom connector for importing and explicitly
  publishing task records. Writes require an explicit user action and are not
  retried automatically.
- The code-host server is a separate, read-only MCP service for GitHub.com and
  GitLab.com. It exposes bounded pull/merge request, CI, repository tree and file
  reads. GitHub Enterprise and GitLab Self-Managed use the upstream provider
  servers.
- Slack, Google Workspace, Notion, Atlassian, AWS, Datadog and Microsoft 365 / Teams
  use official provider MCP servers through the selected MCP host. The repository
  does not proxy their credentials, store their sessions, or duplicate their API
  behavior.
- Discord guild operations and Kubernetes are not advertised as supported
  integrations until a first-party or specifically reviewed server is selected.

## Security and operations

- Remote server endpoints are explicit, provider-owned URLs. OAuth, tenant policy,
  API scopes and data access are controlled by each provider and MCP host.
- Provider configuration examples contain no secrets. Provider-specific OAuth
  client registration and tenant/cloud setup requirements are documented next to
  the endpoint.
- The custom code-host service uses fixed HTTPS API origins, rejects redirects,
  bounds response sizes and exposes GET-only tools. Repository text and metadata
  are untrusted input.
- Tracker writes and the upstream providers' write-capable tools must remain
  visible as external actions with provider authorization and host approval
  behavior intact.

## Acceptance criteria

- The integration guide distinguishes local Suite servers from vendor-hosted
  upstream servers and gives the currently supported endpoint and setup link for
  each provider.
- The guide identifies auth prerequisites and providers that are not integrated.
- No shared MCP configuration contains API tokens, OAuth client secrets or
  workspace credentials.
- The Rust custom code-host binary compiles as a standalone MCP server.
- No claim of live provider interoperability is made without a real authenticated
  tool call against that provider.
