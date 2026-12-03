'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const Cli = require('./multiplexer-cli.cjs');

const KIND = 'rabbithole-multiplexer-cli-runtime';
const VERSION = 1;
const MAX_STATE_BYTES = 384 * 1024;
const MAX_EVENTS = 16;
const MAX_EVENT_BYTES = 2000;
const MAX_RUNTIME_RECORDS = 500;
const RUNTIME_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const POLL_MS = 250;
const TERMINAL = new Set(['complete', 'failed', 'cancelled', 'interrupted']);

function safeId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(value)) throw Error('Invalid detached CLI task ID.');
  return value;
}

function pathsFor(storageRoot, workspaceRoot, taskId) {
  const key = crypto.createHash('sha256').update(path.resolve(storageRoot) + '\0' + path.resolve(workspaceRoot) + '\0' + safeId(taskId)).digest('hex').slice(0, 40);
  const directory = path.join(storageRoot, 'multiplexer-cli-runtime');
  const socketPath = process.platform === 'win32' ? `\\\\.\\pipe\\rabbithole-mux-${key}` : path.join('/tmp', `rhm-${key}.sock`);
  return { key, directory, statePath: path.join(directory, key + '.json'), requestPath: path.join(directory, key + '.request.json'), socketPath };
}

function tailUtf8(previous, text, limit) {
  let buffer = Buffer.concat([Buffer.from(previous || '', 'utf8'), Buffer.from(text, 'utf8')]);
  if (buffer.length > limit) buffer = buffer.subarray(buffer.length - limit);
  while (buffer.length && (buffer[0] & 0xc0) === 0x80) buffer = buffer.subarray(1);
  return buffer.toString('utf8');
}

async function writeAtomic(filePath, value) {
  const temp = filePath + '.tmp-' + process.pid + '-' + crypto.randomBytes(4).toString('hex');
  await fs.writeFile(temp, JSON.stringify(value), { mode: 0o600, flag: 'wx' });
  await fs.rename(temp, filePath);
}

async function ensurePrivateDirectory(directory) {
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  const stat = await fs.lstat(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Detached CLI runtime storage must be a real directory.');
  if (process.platform !== 'win32') await fs.chmod(directory, 0o700);
}

async function readState(statePath) {
  try {
    const stat = await fs.stat(statePath);
    if (!stat.isFile() || stat.size > MAX_STATE_BYTES) return null;
    const raw = JSON.parse(await fs.readFile(statePath, 'utf8'));
    if (!raw || raw.kind !== KIND || raw.version !== VERSION || typeof raw.taskId !== 'string'
      || !['starting', 'running', ...TERMINAL].includes(raw.status)) return null;
    return raw;
  } catch (error) { if (error.code === 'ENOENT') return null; throw Error('Detached CLI runtime state is unreadable.'); }
}

async function pruneRuntimeRecords(directory, keepKey) {
  const files = await fs.readdir(directory, { withFileTypes: true });
  const records = [];
  for (const entry of files) {
    const match = /^([a-f0-9]{40})\.json$/.exec(entry.name);
    if (!entry.isFile() || !match || match[1] === keepKey) continue;
    const filePath = path.join(directory, entry.name);
    const state = await readState(filePath);
    if (!state || !TERMINAL.has(state.status)) continue;
    try { records.push({ key: match[1], mtime: (await fs.stat(filePath)).mtimeMs }); } catch {}
  }
  records.sort((a, b) => a.mtime - b.mtime);
  const remove = new Set(records.filter((item) => Date.now() - item.mtime > RUNTIME_RETENTION_MS).map((item) => item.key));
  const count = files.filter((entry) => entry.isFile() && /^[a-f0-9]{40}\.json$/.test(entry.name)).length;
  let excess = Math.max(0, count - MAX_RUNTIME_RECORDS);
  for (const item of records) if (excess > 0) { remove.add(item.key); excess--; }
  await Promise.all([...remove].map(async (key) => {
    await fs.unlink(path.join(directory, key + '.json')).catch(() => {});
    await fs.unlink(path.join(directory, key + '.request.json')).catch(() => {});
  }));
}

function controlRequest(socketPath, command, timeoutMs = 1000) {
  return new Promise((resolve) => {
    let settled = false, buffer = '';
    const socket = net.createConnection(socketPath);
    const finish = (value) => { if (settled) return; settled = true; clearTimeout(timer); socket.destroy(); resolve(value); };
    const timer = setTimeout(() => finish(null), timeoutMs); timer.unref?.();
    socket.once('connect', () => socket.write(JSON.stringify({ command }) + '\n'));
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      if (buffer.length > 4096) return finish(null);
      const newline = buffer.indexOf('\n');
      if (newline >= 0) { try { finish(JSON.parse(buffer.slice(0, newline))); } catch { finish(null); } }
    });
    socket.once('error', () => finish(null));
    socket.once('close', () => finish(null));
  });
}

class MultiplexerCliSupervisor {
  constructor({ storageRoot, nodePath = process.execPath, workerPath = __filename } = {}) {
    if (typeof storageRoot !== 'string' || !path.isAbsolute(storageRoot)) throw Error('Detached CLI runtime needs an absolute extension storage path.');
    this.storageRoot = storageRoot;
    this.nodePath = nodePath;
    this.workerPath = workerPath;
    this.children = new Map();
  }

  paths(workspaceRoot, taskId) { return pathsFor(this.storageRoot, workspaceRoot, taskId); }

  async inspect(workspaceRoot, taskId) {
    const paths = this.paths(workspaceRoot, taskId);
    let state = await readState(paths.statePath);
    if (!state) return null;
    const control = ['starting', 'running'].includes(state.status) ? await controlRequest(paths.socketPath, 'status', 400) : null;
    if (state.status === 'starting' && !control?.ok && Date.now() - state.updatedAt > 15_000) {
      state = { ...state, status: 'interrupted', reason: 'Detached task supervisor exited before recording a result.', updatedAt: Date.now() };
      await writeAtomic(paths.statePath, state);
      await fs.unlink(paths.requestPath).catch(() => {});
    } else if (state.status === 'running' && !control?.ok && Date.now() - state.updatedAt > 15_000) {
      state = { ...state, status: 'interrupted', reason: 'Detached task supervisor exited; inspect the worktree before retrying.', updatedAt: Date.now() };
      await writeAtomic(paths.statePath, state);
    }
    return state;
  }

  async start(task, { workspaceRoot, timeoutMs = 0, signal } = {}) {
    if (!task || task.executor !== 'cli' || !task.cli) throw Error('Detached CLI runtime requires a configured CLI task.');
    if (typeof workspaceRoot !== 'string' || !path.isAbsolute(workspaceRoot)) throw Error('Detached CLI runtime requires an absolute worktree path.');
    if (signal?.aborted) throw Error('CLI task was cancelled before launch.');
    const config = Cli.normalizeConfig(task.cli);
    const paths = this.paths(workspaceRoot, task.id);
    await ensurePrivateDirectory(paths.directory);
    await pruneRuntimeRecords(paths.directory, paths.key);
    const previous = await this.inspect(workspaceRoot, task.id);
    if (previous?.status === 'running' || previous?.status === 'starting') throw Error('A detached CLI process is already active for this task.');
    if (process.platform !== 'win32') {
      const live = await controlRequest(paths.socketPath, 'status', 250);
      if (live?.ok) throw Error('A detached CLI supervisor is already active for this task.');
      try {
        const socketStat = await fs.lstat(paths.socketPath);
        if (!socketStat.isSocket()) throw Error('Detached CLI control path exists and is not a socket.');
        await fs.unlink(paths.socketPath);
      } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    const request = { kind: KIND, version: VERSION, taskId: task.id, config, goal: String(task.goal || ''), workspaceRoot, timeoutMs };
    if (Buffer.byteLength(JSON.stringify(request), 'utf8') > 64 * 1024) throw Error('Detached CLI launch request exceeds 64 KB.');
    await fs.unlink(paths.requestPath).catch(() => {});
    await fs.writeFile(paths.requestPath, JSON.stringify(request), { mode: 0o600, flag: 'wx' });
    const initial = { kind: KIND, version: VERSION, taskId: task.id, status: 'starting', workerPid: null, startedAt: Date.now(), updatedAt: Date.now(), outputTail: '', outputBytes: 0, outputTruncated: false, events: [], nextEvent: 1, summary: '', reason: '', receipt: null };
    await writeAtomic(paths.statePath, initial);
    const childEnv = {};
    for (const key of ['PATH', 'HOME', 'USERPROFILE', 'TMPDIR', 'TMP', 'TEMP', 'SYSTEMROOT', 'WINDIR', 'LANG', 'LC_ALL', 'TERM']) if (process.env[key]) childEnv[key] = process.env[key];
    childEnv.ELECTRON_RUN_AS_NODE = '1';
    const child = spawn(this.nodePath, [this.workerPath, '--worker', paths.statePath, paths.requestPath, paths.socketPath], {
      detached: true, stdio: 'ignore', windowsHide: true, env: childEnv,
    });
    child.unref();
    this.children.set(paths.key, child);
    child.once('error', (error) => {
      void fs.unlink(paths.requestPath).catch(() => {});
      void readState(paths.statePath).then((state) => state && writeAtomic(paths.statePath, { ...state, status: 'failed', reason: String(error.message || 'Could not start detached CLI supervisor').slice(0, 240), updatedAt: Date.now() })).catch(() => {});
    });
    child.once('close', () => { if (this.children.get(paths.key) === child) this.children.delete(paths.key); });
    const abort = () => { void this.stop(workspaceRoot, task.id); };
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    return { key: paths.key, taskId: task.id, workspaceRoot, statePath: paths.statePath };
  }

  async stop(workspaceRoot, taskId) {
    const paths = this.paths(workspaceRoot, taskId);
    const child = this.children.get(paths.key);
    if (child) { try { child.kill('SIGTERM'); return true; } catch {} }
    const state = await readState(paths.statePath);
    if (!state || !['running', 'starting'].includes(state.status)) return false;
    const response = await controlRequest(paths.socketPath, 'stop');
    return response?.ok === true;
  }

  async wait(job, { signal, onOutput = () => {} } = {}) {
    let cursor = 0;
    for (;;) {
      if (signal?.aborted) { await this.stop(job.workspaceRoot, job.taskId); }
      let state = await readState(job.statePath);
      if (!state) throw Error('Detached CLI task state disappeared.');
      for (const event of state.events || []) {
        if (event.sequence <= cursor) continue;
        cursor = event.sequence;
        try { onOutput({ stream: event.stream, text: event.text }); } catch {}
      }
      if (TERMINAL.has(state.status)) return state;
      // Keep the poll referenced: it is the only handle that can resume this
      // await, so unreferencing it lets the loop drain before the next check.
      await new Promise((resolve) => { setTimeout(resolve, POLL_MS); });
    }
  }

  async run(task, options = {}) {
    const job = await this.start(task, options);
    return this.wait(job, options);
  }
}

async function runWorker(statePath, requestPath, socketPath) {
  const stateResolved = path.resolve(statePath), requestResolved = path.resolve(requestPath);
  if (path.dirname(stateResolved) !== path.dirname(requestResolved) || !stateResolved.endsWith('.json') || !requestResolved.endsWith('.request.json')) throw Error('Invalid detached CLI worker paths.');
  const requestStat = await fs.stat(requestResolved);
  if (!requestStat.isFile() || requestStat.size > 64 * 1024) throw Error('Detached CLI request is invalid or too large.');
  const request = JSON.parse(await fs.readFile(requestResolved, 'utf8'));
  await fs.unlink(requestResolved).catch(() => {});
  if (!request || request.kind !== KIND || request.version !== VERSION || typeof request.taskId !== 'string') throw Error('Detached CLI request has an unsupported format.');
  const prior = await readState(stateResolved);
  if (!prior || prior.taskId !== request.taskId || prior.status !== 'starting') throw Error('Detached CLI task state changed before launch.');
  let state = { ...prior, status: 'starting', workerPid: process.pid, updatedAt: Date.now() };
  let stateWrite = Promise.resolve();
  const persist = () => { state.updatedAt = Date.now(); stateWrite = stateWrite.catch(() => {}).then(() => writeAtomic(stateResolved, state)); return stateWrite; };
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  const controlServer = net.createServer((socket) => {
    let input = '';
    socket.on('data', (chunk) => {
      input += chunk.toString('utf8');
      if (input.length > 4096) { socket.destroy(); return; }
      const newline = input.indexOf('\n');
      if (newline < 0) return;
      let requestMessage;
      try { requestMessage = JSON.parse(input.slice(0, newline)); } catch { socket.end('{"ok":false}\n'); return; }
      if (requestMessage.command === 'stop') { controller.abort(); socket.end('{"ok":true}\n'); }
      else if (requestMessage.command === 'status') socket.end(JSON.stringify({ ok: true, status: state.status }) + '\n');
      else socket.end('{"ok":false}\n');
    });
  });
  await new Promise((resolve, reject) => { controlServer.once('error', reject); controlServer.listen(socketPath, resolve); });
  if (process.platform !== 'win32') await fs.chmod(socketPath, 0o600);
  state.status = 'running';
  await persist();
  const redact = (value) => require('./agent-library.cjs').redactSecrets(String(value));
  let outputWriteTimer = null;
  const appendEvent = (event) => {
    const text = redact(event.text).slice(0, MAX_EVENT_BYTES);
    state.outputTail = tailUtf8(state.outputTail, `[${event.stream}] ${text}\n`, require('./multiplexer-model.cjs').MAX_TASK_OUTPUT_BYTES);
    state.events.push({ sequence: state.nextEvent++, stream: event.stream, text });
    if (state.events.length > MAX_EVENTS) state.events.splice(0, state.events.length - MAX_EVENTS);
    if (!outputWriteTimer) outputWriteTimer = setTimeout(() => { outputWriteTimer = null; void persist(); }, 250);
    outputWriteTimer.unref?.();
  };
  try {
    const result = await Cli.run(request.config, { goal: request.goal, workspaceRoot: request.workspaceRoot, timeoutMs: request.timeoutMs, signal: controller.signal, redact, onOutput: appendEvent });
    if (outputWriteTimer) { clearTimeout(outputWriteTimer); outputWriteTimer = null; }
    state = { ...state, status: result.status === 'complete' ? 'complete' : result.status === 'cancelled' ? 'cancelled' : 'failed', outputTail: tailUtf8(state.outputTail, '', require('./multiplexer-model.cjs').MAX_TASK_OUTPUT_BYTES), outputBytes: result.receipt.outputBytes, outputTruncated: result.receipt.outputTruncated, summary: redact(result.summary || '').slice(-4000), receipt: result.receipt,
      reason: result.status === 'complete' ? 'CLI task completed' : result.receipt.cancelled ? 'CLI task stopped' : result.receipt.timedOut ? 'CLI task timed out' : result.receipt.outputTruncated ? 'CLI output exceeded the 1 MiB limit' : `CLI exited ${result.receipt.exitCode ?? 'without an exit code'}`, updatedAt: Date.now() };
    await persist();
  } catch (error) {
    if (outputWriteTimer) { clearTimeout(outputWriteTimer); outputWriteTimer = null; }
    state = { ...state, status: controller.signal.aborted ? 'cancelled' : 'failed', reason: redact(error.message || 'Detached CLI task failed').slice(0, 240), updatedAt: Date.now() };
    await persist();
  } finally {
    process.removeListener('SIGTERM', stop); process.removeListener('SIGINT', stop);
    await new Promise((resolve) => controlServer.close(resolve));
    if (process.platform !== 'win32') await fs.unlink(socketPath).catch(() => {});
  }
}

if (require.main === module && process.argv[2] === '--worker') {
  runWorker(process.argv[3], process.argv[4], process.argv[5]).catch(async (error) => {
    try {
      const statePath = path.resolve(process.argv[3]);
      const state = await readState(statePath);
      if (state) await writeAtomic(statePath, { ...state, status: 'failed', reason: String(error.message || 'Detached CLI worker failed').slice(0, 240), updatedAt: Date.now() });
    } catch {}
    process.exitCode = 1;
  });
}

module.exports = { MultiplexerCliSupervisor, KIND, VERSION, MAX_STATE_BYTES, MAX_EVENTS, MAX_EVENT_BYTES, pathsFor, readState, runWorker };
