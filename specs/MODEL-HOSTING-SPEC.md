# Optional local model hosting and input routing

## Requested outcome

The suite server optionally manages local Hugging Face model hosting using BDUG
Lighter. The suite server `/relay/` page selects models and controls their lifecycle.
The dedicated VS Code Model Hosting view, command and server-URL setting were
removed at user request; normal editor provider selection remains available. Default model selection may be local or remote; text/image/audio/video/
file inputs each have independent optional overrides. Unset entries inherit the
default. Existing explicit provider/purpose settings remain supported.

## Contract and invariants

- Disabled by default. Host-owned configuration pins the Lighter executable,
  approved model entries, revision/cache paths and bounded process settings.
  Requests cannot supply executables, shell fragments or arbitrary launch flags.
- Starting/downloading is explicit. Saving selections never downloads weights or
  starts inference. Child processes use literal argv, loopback binds, bounded
  logs/readiness deadlines and owned shutdown/reaping. Provider keys never enter
  webviews, model prompts or logs.
- The server exposes protected localhost management endpoints for catalogue,
  status/start/stop and routing configuration. No permissive CORS or imported
  workspace configuration can launch a process.
- Routes choose named approved remote provider profiles or local model entries.
  Each input-type override is optional; a default is the fallback. Actual message
  content determines required input types. A chosen model must support all inputs;
  mixed conflicting overrides fail clearly instead of dropping content or
  silently sending it to another provider. Output modalities remain separate.
- Explicit profile/revision requests retain their current semantics. Route
  configuration is persisted atomically and validated against saved entries.
- Local model capability declarations cannot imply unsupported inference. Lighter
  at inspected commit 59998944438739ca6757e006ce49888fa08c8d21 hosts native text
  decoders, but did not implement LFM3. The required extension is now merged in
  [PR #16](https://github.com/BDUG/Lighter/pull/16), with numerical and actual pinned
  checkpoint inference evidence. Managed Lighter models remain text-only; saved
  provider profiles may point to separately running local multimodal services.

## Acceptance

Deterministic route validation/default/override/mixed-input/capability tests;
managed process start/readiness/failure/timeout/stop/restart tests; real HTTP relay
integration; server management UI and lifecycle tests; isolated
packaging and required repository gates. Separately qualify actual Lighter model
inference and any upstream PR. Report model/revision, hardware, commands and
limitations. No synthetic response may stand in for actual model inference.

## Relay management view

`/relay` exposes a separate Local model hosting section backed by the existing
localhost-only `/api/model-hosting` API. Users can add/edit/remove pinned catalogue
entries, save default and per-input routes, inspect status and bounded process
logs, refresh status without discarding unsaved edits, and explicitly start/stop
saved models. Disabled hosting explains the trusted server executable flag.
API errors remain visible; all model names and logs render as text. Saving never
starts or downloads models. The current host supports text input only.


## Implementation and qualification

Server routing/lifecycle/admin endpoints remain present. The editor view is removed;
the editor qualification below records historical evidence.
See the latest APPS-STATUS-REPORT entry for executed checks. Upstream native LFM3
decoding, revision CLI and chat formatting are merged in PR #16. Independent
NumPy logits, actual pinned-weight generation and the protected suite HTTP
save/start/default-route/chat/stop path passed. The actual VS Code view and route
settings passed after removing inherited Snap updater variables from its
disposable test process. Browser checks cover Default and each input selector;
fixtures remain labelled separately from real inference.

Managed model input limits admit up to 262144 tokens. The inference backend
enforces each loaded model’s actual combined input/output context capacity. The
pinned LFM3 launcher reserves output within its 262144-token model window.
