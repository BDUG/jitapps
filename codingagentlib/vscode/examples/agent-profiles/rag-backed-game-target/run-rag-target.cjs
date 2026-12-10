#!/usr/bin/env node
'use strict';

const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const exampleRoot = __dirname;
const profilePath = path.resolve(exampleRoot, '..', 'rag-backed-nodejs-game-developer.agent-profile.json');
const cliPath = path.resolve(exampleRoot, '../../../src/cli.cjs');
const composePath = path.join(exampleRoot, 'compose.yaml');
const workspace = path.resolve(process.argv[2] || '');
const qdrantUrl = 'http://127.0.0.1:6333';
const collection = process.env.RAG_COLLECTION || 'game-target-docs';
const embeddingModel = process.env.RAG_EMBEDDING_MODEL || 'text-embedding-3-small';
const embeddingDimensions = Number(process.env.RAG_EMBEDDING_DIMENSIONS || 1536);
const embeddingEndpoint = process.env.RAG_EMBEDDING_ENDPOINT || 'https://api.openai.com/v1/embeddings';
const apiKey = process.env.OPENAI_API_KEY || '';
const ragStorage = process.env.RAG_EXAMPLE_STORAGE || path.join(os.homedir(), '.config', 'rabbithole', 'examples', 'rag-backed-game-target');
const dockerProject = 'rabbithole-profile-rag-example';

function fail(message) { throw new Error(message); }

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) fail(command + ' ' + args.join(' ') + ' exited with status ' + result.status + '.');
}

function cli(args) {
  run(process.execPath, [cliPath, '--workspace', workspace, '--rag-storage', ragStorage, ...args], { cwd: workspace });
}

async function waitForQdrant() {
  const readyUrl = new URL('/readyz', qdrantUrl);
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(readyUrl, { signal: AbortSignal.timeout(2_000) });
      if (response.ok) return;
    } catch { /* The compose service may still be starting. */ }
    await new Promise(resolve => setTimeout(resolve, 750));
  }
  fail('Qdrant did not become ready at ' + readyUrl.href + '. Check `docker compose logs`.');
}

async function ensureCollection() {
  const collectionUrl = new URL('/collections/' + encodeURIComponent(collection), qdrantUrl);
  const current = await fetch(collectionUrl);
  if (current.ok) {
    const body = await current.json();
    const size = body?.result?.config?.params?.vectors?.size;
    if (size !== embeddingDimensions) fail('Existing Qdrant collection uses vector size ' + size + ', but this example is configured for ' + embeddingDimensions + '. Choose another RAG_COLLECTION or align the embedding dimensions.');
    return;
  }
  if (current.status !== 404) fail('Could not inspect Qdrant collection (HTTP ' + current.status + ').');
  const created = await fetch(collectionUrl, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ vectors: { size: embeddingDimensions, distance: 'Cosine' } }),
  });
  if (!created.ok) fail('Could not create Qdrant collection (HTTP ' + created.status + ').');
}

async function writePrivateProfile(directory) {
  const file = path.join(directory, 'qdrant-profile.json');
  const profile = {
    provider: 'qdrant',
    endpoint: qdrantUrl,
    collection,
    namespace: '',
    searchMode: 'dense',
    topK: 5,
    minScore: 0,
    embeddingEndpoint,
    embeddingModel,
    apiKey: '',
    embeddingApiKey: apiKey,
    contentApiKey: '',
  };
  const handle = await fs.open(file, 'wx', 0o600);
  try { await handle.writeFile(JSON.stringify(profile, null, 2) + '\n', 'utf8'); }
  finally { await handle.close(); }
  return file;
}

async function main() {
  if (process.argv.length < 3 || !process.argv[2]) fail('Usage: node run-rag-target.cjs /absolute/path/to/node-game-workspace');
  if (!apiKey) fail('Set OPENAI_API_KEY for the embedding service before running this example.');
  if (!Number.isInteger(embeddingDimensions) || embeddingDimensions < 1 || embeddingDimensions > 65536) fail('RAG_EMBEDDING_DIMENSIONS must be an integer from 1 to 65536.');
  if (!await fs.stat(workspace).then(stat => stat.isDirectory(), () => false)) fail('Target workspace is not an existing directory: ' + workspace);
  if (!await fs.stat(cliPath).then(stat => stat.isFile(), () => false)) fail('Could not find the repository CLI at ' + cliPath);

  run('docker', ['compose', '-f', composePath, '-p', dockerProject, 'up', '-d']);
  await waitForQdrant();
  await ensureCollection();

  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'rabbithole-rag-profile-'));
  try {
    if (process.platform !== 'win32') await fs.chmod(tempDirectory, 0o700);
    const privateProfile = await writePrivateProfile(tempDirectory);
    cli(['rag', 'profiles', 'save', privateProfile]);
    cli(['rag', 'profiles', 'activate', 'qdrant']);
    cli(['rag', 'tool', 'on']);
    cli(['rag', 'sources', 'add', path.join(exampleRoot, 'target-brief.md'), path.join(exampleRoot, 'acceptance-contract.md')]);
    cli(['rag', 'targets', 'set', 'qdrant']);
    cli(['rag', 'index', 'staged', 'qdrant']);

    const allowedCommands = [...new Set((process.env.RAG_TARGET_ALLOWED_COMMANDS || 'node,npm').split(',').map(value => value.trim()).filter(Boolean))];
    if (!allowedCommands.length) fail('Set RAG_TARGET_ALLOWED_COMMANDS to at least one approved executable name.');
    const runArgs = [
      'run',
      '--profile', profilePath,
      '--rag',
      '--goal-mode',
      '--goal', 'Use rag_search_qdrant to retrieve the game target brief and acceptance contract, inspect this workspace, then implement the saved-checkpoint feature they define. Follow the repository conventions, run relevant declared checks, and report observed evidence.',
    ];
    for (const command of allowedCommands) runArgs.push('--allow-command', command);
    cli(runArgs);
  } finally {
    await fs.rm(tempDirectory, { recursive: true, force: true });
  }

  process.stdout.write('\nTarget run finished. Qdrant remains running with its named volume. Stop it with:\n');
  process.stdout.write('docker compose -f ' + composePath + ' -p ' + dockerProject + ' down\n');
  process.stdout.write('Use `down -v` to also delete the example Qdrant volume.\n');
}

main().catch(error => {
  process.stderr.write('RAG target example failed: ' + String(error?.message || error) + '\n');
  process.exitCode = 1;
});
