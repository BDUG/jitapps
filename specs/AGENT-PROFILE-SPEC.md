# Agent Harness Profile Specification

## Purpose

RabbitHole's Agent Profile is a versioned, editable contract for the whole VS Code
agent harness. It lets a team define a shared ontology, describe the intended
work stages and transitions, record constraints, and optionally bundle
non-secret Coding Agent settings. One profile can be active per workspace and is
used by RabbitHole and Agent Multiplexer model turns.

## Contract

- The portable file format is `rabbithole-agent-profile/v1`, stored as UTF-8
  JSON. Profiles are limited to 256 KiB.
- Optional `runDefaults` contains booleans `allowEdits` and `allowCommands` for
  new Build runs. Missing fields default to `true`, including when loading an
  older v1 profile. These values preselect the normal run controls; they are not
  action authorization. RabbitHole still requires the ordinary run
  confirmation, commands remain subject to the configured executable allowlist
  and approval checks, and Plan mode remains read-only. Other hosts may retain
  their own explicit permission flags.
- `ontology.terms` maps a stable concept ID and preferred term to zero or more
  aliases and a definition. A term label may not map to multiple concepts.
- `workflow.stages` describe stage intent and completion evidence.
  `workflow.transitions` refer to existing stage IDs and describe when planning
  may move between them. The workflow is semantic context, not an executable
  workflow definition.
- `constraints` contain stable IDs, `must` or `should` strength, scope, rule and
  optional rationale. They are sent as model guidance. Natural-language rules
  are not deterministic host enforcement.
- Optional `configuration.settings` contains a bounded snapshot of registered
  `codingagent.*` settings. Credential-bearing settings and inline URL
  credentials are omitted. Edit/command settings, command allowlists, command
  approval mode and shared-store settings are excluded from this snapshot.
  `runDefaults` is a separate profile preference and is never applied as a VS
  Code setting.
- Optional `resources` contains resource ID arrays for `skills`, `workflows`,
  `agents` and `tools`, capped at 8, 8, 4 and 20 references respectively.
  These are preferences for currently available resources, not enablement or
  permission grants. During a run, selected skills are added within existing
  skill limits and a selected agent is a fallback when no task/session agent is
  already chosen. Workflow and tool references are model guidance; their
  existing availability, enablement and approval rules remain in force.
- Opening a profile validates and activates it for the selected workspace.
  Saving writes the profile JSON and activates that copy. The active profile is
  retained in the extension's existing workspace-state memento, which is
  already covered by the generic configuration archive bridge.
- Included settings are not applied by loading the profile. The editor offers a
  separate reviewed action to apply supported settings to VS Code User or
  workspace settings. It cannot change excluded permission or approval values.
- The active profile's ontology, workflow and constraints are added to model
  context for both RabbitHole and Multiplexer runs. `runDefaults` preselects
  only RabbitHole's standard new-run controls; Multiplexer tasks retain their
  task-level permission settings. The extension does not run profile content,
  and the profile does not grant tool, file, command, network, or database
  capabilities. Permission defaults remain subject to ordinary host checks.
- Agent Resources provides a multi-turn AI chat to create and refine profiles
  from an intent. The tool-free model request receives bounded chat/current
  draft data and bounded metadata for enabled resources; returned resource IDs
  are validated against that catalog. The generated profile opens as an
  unsaved draft in Agent Profile and activates only after the user saves it.

## Editor and persistence

- A dedicated **Agent Profile** Activity Bar container hosts the ontology and
  harness profile editor.
- The editor supports new, load, save, save-as, term mapping, semantic stages,
  transitions, constraints, preferred resource references, and optional
  configuration capture.
- Loading and saving use VS Code file dialogs. A profile loaded from a file may
  be edited and saved back during the same extension session; restored profile
  metadata is not trusted as an implicit write target after extension restart.
- The profile editor is a CSP-restricted webview. All file access, validation,
  setting capture and setting updates remain in the extension host.
- Imported profiles are data. They are not executed, and profile text is only
  sent to the model after the profile is active.

## Acceptance criteria

1. The extension contributes a dedicated Activity Bar view and a Command Palette
   command for opening it.
2. The editor can create and edit ontology aliases, workflow stages/transitions,
   scoped constraints and new-run permission defaults, then save and reload a
   portable JSON profile. A new profile defaults edits and commands to enabled.
3. Validation rejects malformed formats, duplicate IDs, ambiguous aliases,
   dangling workflow transitions, excessive sizes and invalid constraint
   strengths.
4. Loading a profile changes model context for RabbitHole and Multiplexer runs.
   Its run defaults preselect RabbitHole's new-run controls; Multiplexer tasks
   retain task-level permission settings. Defaults do not bypass run confirmation,
   command allowlists, approval checks, role ceilings, or Plan mode's read-only
   policy.
5. Optional configuration snapshots omit credentials and protected settings.
   Applying a snapshot requires a separate modal confirmation.
6. Agent Resources can use AI chat to draft a valid profile and select only
   enabled catalog resources by ID; the user can review and edit it before
   saving. The request has no tools and resource selection does not enable
   resources or grant capabilities.
7. Configuration archive memento exchange retains the active profile without a
   new secret namespace, file inventory entry or external persistence service.
