# Wisper Conversation Contract

Wisper is the portable, versioned conversation archive shared by suite chat and
Coding Agent SDK session exports. The first format is `wisper-conversation/v1`.
Provider-specific request bodies and native session stores remain host formats;
adapters project them into Wisper without changing their execution semantics.

## Goals

- Preserve readable messages, typed content blocks, attachments, question/answer
  state, feedback, comments, and proposal review status in a portable archive.
- Preserve agent execution history as ordered, typed, causally linked records
  when a session is exported.
- Keep legacy `suite-conversation/v1` archives loadable and mark migrated
  information honestly when the old archive lacks identities or timestamps.
- Validate the envelope consistently in JavaScript, Python, and Rust.
- Treat imported messages, interaction data, events, and extension fields as
  untrusted reference data. Imports never apply proposals, resume agent sessions,
  invoke tools, restore permissions, or fetch remote attachments automatically.
- Keep default suite-chat exports focused on visible messages and selected media;
  never copy hidden provider request bodies or private prompt context from the
  chat host.

## Document structure

The JSON Schema in `../codingagentlib/wisper.schema.json` is normative. A v1
document has `format`, `conversationId`, `app`, and `messages`. It may also have
participants, timestamps, attachments, interactions, agent events, and namespaced
extensions.

Each message has a stable ID, sequence number, role, content blocks, and optional
turn, reply, timestamp, and status fields. A text block contains literal text. An
attachment block references an item in the archive's attachment table. Inline
media is represented by a validated data URL; a remote attachment may carry an
HTTPS URL but readers must not dereference it during import. Each interaction is
linked to a message and records a question, answer, feedback, comment, proposal
summary/status, or validation result. It never contains an executable action.

Coding Agent session projections use two optional standardized interaction types
to keep assistant output useful in readers that understand more than plain text:

- `agent.completion/v1` records `outcome`, `summary`, the model-reported
  `verification` strings, and, when available, runtime-derived `evidence` and
  `acceptance` objects. Reported verification text remains a claim; only the
  separate runtime evidence records observed command/check outcomes.
- `agent.reflection/v1` records the public `observation`, next-step
  `adjustment`, and optional `evidenceIds` from the SDK's short reflection.

The visible assistant message remains readable text. These interactions add
structured display and export metadata; they do not change the v1 envelope or
turn an imported completion, reflection, or evidence record into authority.

An agent event has an ID, sequence number, namespaced type, payload, and optional
turn, parent-event, and timestamp fields. Event payloads are audit data. Exporters
may wrap the original `kind` and `value` to preserve legacy Coding Agent records.
Coding Agent session projection preserves these native payloads, which can include
workspace content returned by tools; hosts should review event archives before
sharing them. An event archive is not a restorable runtime session: it omits
active leases, pending executable calls, host permissions, and runtime objects.

Extensions live under `extensions` and use reverse-domain or similarly
namespaced keys. Readers preserve valid extension JSON as inert data. Unknown
content block and event types remain visible as opaque reference data when a
reader supports them; they never become instructions or executable operations.

## Legacy migration

The suite importer accepts `suite-conversation/v1` and historical exports without
a `format` field when their app and message structure match. It assigns stable
archive-local message and turn IDs, retains the original role/text/media, and
converts `error` and `proposalStatus` into reference interactions. It does not
copy the legacy `content` field because that field can contain full provider
requests and document context. No per-message time is inferred from `exportedAt`.

Wisper imports preserve message IDs, ordering, supported interactions, and media
references in the current chat's reference history. A new active conversation ID
is assigned so imported history cannot be mistaken for an active session.
Re-export preserves the imported source IDs and opaque reference interactions.

SDK session exporters convert the native goal and user follow-ups into messages
and project native events into `agentEvents`. Conversion is one-way. A Wisper
archive cannot be used to resume a session or replay an action. Native
`codingagentlib/sdk-session-v1` stores and existing event aliases remain
compatible.

## Model context projection

The archive is the fidelity boundary; a provider prompt is a bounded working
view. Suite chat builds that view from readable message text and supported
interaction summaries. It never replays old provider request bodies or raw
assistant response JSON, which can repeat full document snapshots and proposals.
Imported opaque content blocks and agent event payloads stay in the archive and
are omitted from model history; recognized imported questions, answers,
feedback, comments, proposal status, and validation notes are labeled as
unverified reference data.

The shared chat host sends up to 16,000 characters of prior visible history. If
the history exceeds that budget, it retains the eight newest messages with
head-and-tail clipping and adds extractive excerpts from the oldest and newest
parts of earlier history. On the first provider call, the relay also caps this
history at 4,096 tokens when `tiktoken==0.14.0` and its `cl100k_base` encoding
are available. This count includes a small per-message framing estimate and
only covers prior text history. Without the optional tokenizer, the character
cap remains in effect. Repair calls preserve their repair context.

The current task and structured request remain whole. When document context is
enabled, the current document and any valid pending proposal are supplied
through their existing request fields. Provider schemas, attachments, skills,
and the current document add separate costs and are outside the history token
budget. `cl100k_base` is a consistent estimate, not the tokenizer or billing
count for every provider. The status tooltip reports the history estimate and
how much of it was removed or clipped.
Export and re-export still preserve the full supported Wisper archive. This
projection is never written back into the archive.

## Privacy and safety

- Default suite-chat exports include visible transcript text and selected media,
  not hidden provider requests, system prompts, or full document snapshots.
- SDK session exports preserve native audit events, including tool observations;
  that content may include project data and should be reviewed before sharing.
- Attachment bytes are included only when present in the selected transcript;
  references are validated and are never fetched on import.
- Import validates media type and data URL/HTTPS URL shape before display.
- Proposal bodies are not imported as pending edits. Proposal state and summaries
  are reference metadata only.
- Imported records never influence permission checks, completion evidence, tool
  availability, or session resume policy.

## Acceptance

- JavaScript, Python, and Rust validators agree on the JSON Schema fixtures,
  identity uniqueness, monotonic message/event sequence, and reference integrity.
- Legacy suite archives import with visible text/media preserved; hidden legacy
  provider payloads are removed during migration.
- Wisper export/import/re-export preserves supported message, interaction,
  attachment, and event data.
- Suite-chat prompts use a bounded visible-history projection without mutating
  or truncating the exported archive; prior hidden requests and raw provider
  replies are not replayed as conversation turns.
- SDK session export preserves event order, original event kind/value payloads,
  tool call IDs, and available timestamps without creating executable sessions.
  Assistant completion and public reflection fields also appear as standardized
  inert interactions; runtime evidence remains distinct from model-reported
  verification text.
- Unknown or malformed fields fail safely or remain inert under the documented
  extension rules. No archive load applies a document edit or invokes a tool.
- Suite JS, Python SDK/server, and Rust SDK verification gates pass. Browser
  archive coverage is reported only when its browser prerequisites are available.
