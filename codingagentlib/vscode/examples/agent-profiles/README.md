# Agent Profile examples

Every profile example sets `runDefaults.allowEdits` and
`runDefaults.allowCommands` to `true`. These defaults select the normal controls
for a new Build run; the usual run approval and executable allowlist still
apply, and Plan mode remains read-only.

## Profiles

| Profile | Capability example |
| --- | --- |
| `default.agent-profile.json` | Portable starter vocabulary and workflow from the Agent Profile editor |
| `nodejs-web-game-developer.agent-profile.json` | Fully populated Node.js browser-game developer with game skills, personas, workflow, and tools |
| `rag-backed-nodejs-game-developer.agent-profile.json` | RAG-grounded feature work that retrieves a brief and acceptance contract before implementing a game checkpoint |
| `python-sdk-maintainer.agent-profile.json` | Cross-language SDK contract, compatibility, runtime, and documentation maintenance |
| `bounded-multi-agent-flow-coordinator.agent-profile.json` | Role boundaries, handoffs, failure behavior, and evidence-based promotion gates |
| `browser-quality-engineer.agent-profile.json` | Browser reproduction, UI/network inspection, and direct acceptance evidence |
| `documentation-api-migration-engineer.agent-profile.json` | Source-backed API guidance, compatibility classification, and consumer migration steps |

Profiles contain ontology terms, semantic workflow stages and transitions,
scoped constraints, resource references, and new-run defaults. A profile
workflow is planning guidance: selecting its ID does not execute the referenced
workflow. Resource IDs are preferences rather than bundled capability grants.
The referenced skills and personas are available under
`codingagentlib/examples/skills/` and `codingagentlib/examples/agents/`; add
the ones you want to use to the target workspace or global Agent Resources
library. The workflow Markdown files are included in `resources/`; copy the
selected file to `.agents/workflows/<workflow-id>.md` in the target workspace.
Native tool IDs are supplied by RabbitHole and unavailable references are
ignored until they are available.

For example, the RAG-backed profile's resource is
`resources/rag-grounded-game-feature.md`. Install it with:

```sh
mkdir -p /path/to/target/.agents/workflows
cp codingagentlib/vscode/examples/agent-profiles/resources/rag-grounded-game-feature.md \
  /path/to/target/.agents/workflows/rag-grounded-game-feature.md
```

## Run the RAG-to-target example

The `rag-backed-game-target/` directory contains a local Qdrant Compose service,
the target brief and acceptance contract, and `run-rag-target.cjs`. The script
starts Qdrant on loopback, creates the vector collection, saves and activates a
private CLI RAG profile, stages and indexes both documents, then starts a
goal-mode CLI run with the RAG-backed game profile.

Prerequisites are Docker Compose, Node.js, a configured RabbitHole CLI model
provider, and an embedding API key. The example defaults to the OpenAI-compatible
`text-embedding-3-small` model and 1536 vector dimensions; set
`OPENAI_API_KEY` before starting. The key is written to a temporary mode-600
file for `rag profiles save`, then the file is removed after the CLI has moved
the key into its private local RAG store. The target brief and acceptance
contract are sent to the configured embedding service during indexing. Retrieved
passages are then supplied to the configured CLI model during the target run.
The vector-size default follows the [OpenAI embeddings guide](https://developers.openai.com/api/docs/guides/embeddings); the container and collection setup follows the [Qdrant local quickstart](https://qdrant.tech/documentation/quick_start/) and [collection API](https://api.qdrant.tech/api-reference/collections/create-collection). The CLI writes the indexed chunks into Qdrant after the displayed indexing approval.

From the repository root:

```sh
export OPENAI_API_KEY='your-embedding-api-key'
node codingagentlib/vscode/examples/agent-profiles/rag-backed-game-target/run-rag-target.cjs \
  /absolute/path/to/your/node-game
```

The script does not use `--yes`. RabbitHole shows each profile, source staging,
indexing, and run approval for review. The target run allows `node` and `npm` by
default; set `RAG_TARGET_ALLOWED_COMMANDS` to a comma-separated list that fits
the target project's checks. Set `RAG_EMBEDDING_ENDPOINT`,
`RAG_EMBEDDING_MODEL`, and `RAG_EMBEDDING_DIMENSIONS` when using a different
OpenAI-compatible embedding service; dimensions must match that service's
returned vector length. The CLI integration does not request custom output
dimensions. `QDRANT_IMAGE` can pin a Qdrant container image, and
`RAG_COLLECTION` changes the example collection name.

Qdrant uses a persistent named volume and remains running after the target run.
Stop it from any directory with:

```sh
docker compose \
  -f codingagentlib/vscode/examples/agent-profiles/rag-backed-game-target/compose.yaml \
  -p rabbithole-profile-rag-example down
```

Add `-v` to `down` only when you also want to remove the example database
volume. The private CLI RAG profile and staged source copies remain under
`~/.config/rabbithole/examples/rag-backed-game-target` unless
`RAG_EXAMPLE_STORAGE` is set.
