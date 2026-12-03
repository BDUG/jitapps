'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const execFileAsync = promisify(execFile);

const MAX_OUTPUT = 1024 * 1024;
const TIMEOUT = 15000;
const MAX_HUNKS = 200;
const MAX_SELECTED_PATCH = 1024 * 1024;
const MAX_TASK_FILES = 1000;
const MAX_TASK_FILE_SCAN = 5000;
const TASK_FILE_SCAN_CONCURRENCY = 64;
const MAX_TASK_FILE_BYTES = 2 * 1024 * 1024;

function safeId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(value)) throw Error('Invalid task ID for worktree.');
  return value;
}

async function git(root, args, { maxBuffer = MAX_OUTPUT } = {}) {
  const cwd = await fs.realpath(root);
  try {
    const result = await execFileAsync('git', args, { cwd, timeout: TIMEOUT, maxBuffer, windowsHide: true, encoding: 'utf8' });
    // Git's -z modes return NUL-delimited paths, where leading/trailing spaces
    // are valid filename characters. Remove only the ordinary final line
    // ending used by commands such as rev-parse; never trim path data.
    return String(result.stdout || '').replace(/\r?\n$/, '');
  } catch (error) {
    const detail = String(error.stderr || error.message || 'Git operation failed').trim().slice(0, 500);
    throw Error('Git worktree operation failed: ' + detail);
  }
}

async function repository(root) {
  if (typeof root !== 'string' || !root) throw Error('Choose a filesystem workspace first.');
  const top = await git(root, ['rev-parse', '--show-toplevel']);
  const realTop = await fs.realpath(top);
  const stat = await fs.stat(realTop);
  if (!stat.isDirectory()) throw Error('Git repository root is not a directory.');
  return realTop;
}

function worktreePath(repo, id) {
  const digest = crypto.createHash('sha256').update(repo).digest('hex').slice(0, 16);
  return path.join(path.dirname(repo), '.rabbithole-worktrees', digest, safeId(id));
}

async function ensureSafeDestination(repo, target) {
  const parent = path.dirname(target);
  await fs.mkdir(parent, { recursive: true });
  const realParent = await fs.realpath(parent);
  if (realParent !== parent) throw Error('Worktree directory parent resolves through a symlink.');
  const rel = path.relative(path.dirname(repo), target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw Error('Worktree path is outside its expected parent.');
  try { await fs.lstat(target); throw Error('A worktree destination already exists. Inspect it before retrying.'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

async function prepare(root, id, { allowDirtyBase = false } = {}) {
  const repo = await repository(root), target = worktreePath(repo, id);
  const status = await git(repo, ['status', '--porcelain=v1', '-z']);
  const head = await git(repo, ['rev-parse', 'HEAD']);
  const branch = 'rabbithole/' + safeId(id);
  await git(repo, ['check-ref-format', '--branch', branch]);
  if (status && !allowDirtyBase) { const error = Error('The base workspace has uncommitted changes. Confirm creating the task worktree from committed HEAD without those changes.'); error.code = 'dirty_base'; throw error; }
  await ensureSafeDestination(repo, target);
  await git(repo, ['worktree', 'add', '-b', branch, target, head]);
  return { repo, path: target, branch, baseCommit: head, baseBranch: await git(repo, ['branch', '--show-current']), baseChangesExcluded: !!status, status: 'ready', createdAt: Date.now() };
}

async function inspect(root, id, metadata) {
  const repo = await repository(root), target = worktreePath(repo, id);
  if (!metadata || metadata.path && path.resolve(metadata.path) !== target) throw Error('Task worktree metadata does not match the derived path.');
  const actual = await fs.realpath(target).catch(() => '');
  if (!actual) throw Error('Task worktree is missing or resolves outside its expected parent: ' + target);
  const registered = (await git(repo, ['worktree', 'list', '--porcelain'])).split('\n').some((line) => line === 'worktree ' + actual);
  if (!registered) throw Error('Task path is not a registered Git worktree.');
  const branch = await git(target, ['branch', '--show-current']);
  const head = await git(target, ['rev-parse', 'HEAD']);
  const porcelain = await git(target, ['status', '--porcelain=v1', '--untracked-files=all', '-z']);
  const status = porcelain.split('\0').filter(Boolean).slice(0, 200).map((line) => line.slice(0, 500));
  const diff = await git(target, ['diff', '--stat', '--no-ext-diff']);
  const changes = await git(target, ['diff', '--name-only', '--no-ext-diff', '-z']);
  const commits = Number(await git(repo, ['rev-list', '--count', `${metadata.baseCommit}..${branch}`]));
  return { path: actual, branch, head, dirty: status.length > 0, status, diffStat: diff.slice(0, 20000), changedPaths: changes.split('\0').filter(Boolean).slice(0, 200), commits: Number.isSafeInteger(commits) ? commits : 0 };
}

async function diff(root, id, metadata) {
  const info = await inspect(root, id, metadata);
  const target = info.path;
  const patch = await git(target, ['diff', '--no-ext-diff', '--no-color', '--', '.'], { maxBuffer: 2 * MAX_OUTPUT });
  const committed = await git(target, ['diff', '--no-ext-diff', '--no-color', `${metadata.baseCommit}..HEAD`, '--', '.'], { maxBuffer: 2 * MAX_OUTPUT });
  return { ...info, patch: (committed + (patch ? '\n' + patch : '')).slice(0, MAX_OUTPUT), truncated: Buffer.byteLength(committed + patch) > MAX_OUTPUT };
}

function safeRelativeFile(value) {
  if (typeof value !== 'string' || !value || value.length > 1000 || value.startsWith('/') || value.includes('\\') || /[\u0000-\u001f\u007f]/.test(value)) throw Error('Invalid task file path.');
  const parts = value.split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) throw Error('Invalid task file path.');
  return parts;
}

function quoteDiffPath(value) {
  const bytes = Buffer.from(value, 'utf8');
  if ([...bytes].every((byte) => byte > 0x20 && byte < 0x7f && byte !== 0x22 && byte !== 0x5c)) return value;
  let encoded = '"';
  for (const byte of bytes) {
    if (byte === 0x22 || byte === 0x5c) encoded += '\\' + String.fromCharCode(byte);
    else if (byte === 0x09) encoded += '\\t';
    else if (byte === 0x0a) encoded += '\\n';
    else if (byte === 0x0d) encoded += '\\r';
    else if (byte < 0x20 || byte >= 0x7f) encoded += '\\' + byte.toString(8).padStart(3, '0');
    else encoded += String.fromCharCode(byte);
  }
  return encoded + '"';
}

async function listFiles(root, id, metadata) {
  const info = await inspect(root, id, metadata);
  const output = await git(info.path, ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { maxBuffer: MAX_OUTPUT });
  const candidates = output.split('\0').filter(Boolean);
  const files = [], scanCount = Math.min(candidates.length, MAX_TASK_FILE_SCAN);
  let scanned = 0, truncated = candidates.length > scanCount;
  for (let start = 0; start < scanCount && files.length < MAX_TASK_FILES; start += TASK_FILE_SCAN_CONCURRENCY) {
    const batch = candidates.slice(start, Math.min(start + TASK_FILE_SCAN_CONCURRENCY, scanCount));
    const rows = await Promise.all(batch.map(async (value) => {
      let parts;
      try { parts = safeRelativeFile(value); } catch { return null; }
      const absolute = path.resolve(info.path, ...parts);
      if (!absolute.startsWith(info.path + path.sep)) return null;
      try {
        const stat = await fs.lstat(absolute);
        return stat.isFile() && !stat.isSymbolicLink() ? { path: value, size: stat.size } : null;
      } catch { return null; /* Deleted files can remain in the index until Git updates it. */ }
    }));
    scanned += batch.length;
    for (let index = 0; index < rows.length; index++) {
      if (rows[index]) files.push(rows[index]);
      if (files.length >= MAX_TASK_FILES) {
        if (index + 1 < rows.length || scanned < candidates.length) truncated = true;
        break;
      }
    }
  }
  if (scanned < candidates.length) truncated = true;
  return { files, truncated };
}

async function resolveTaskFile(root, id, metadata, relativePath) {
  const parts = safeRelativeFile(relativePath);
  const info = await inspect(root, id, metadata);
  const absolute = path.resolve(info.path, ...parts);
  const resolved = await fs.realpath(absolute).catch(() => '');
  const rel = resolved ? path.relative(info.path, resolved) : '';
  if (!resolved || !rel || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw Error('Task file is missing or resolves outside its worktree.');
  const linkStat = await fs.lstat(absolute);
  const stat = await fs.stat(resolved);
  if (linkStat.isSymbolicLink() || !stat.isFile()) throw Error('Only regular task files can be opened.');
  if (stat.size > MAX_TASK_FILE_BYTES) throw Error('Task file exceeds the 2 MiB editor preview limit.');
  return { path: resolved, relativePath: rel.split(path.sep).join('/'), size: stat.size };
}

function parseHunks(patch, taskId) {
  if (typeof patch !== 'string' || Buffer.byteLength(patch, 'utf8') > MAX_OUTPUT) throw Error('Task diff exceeds the review limit.');
  const files = [];
  let current = null, hunk = null;
  const flushHunk = () => {
    if (hunk && current) {
      const digest = crypto.createHash('sha256').update(current.path + '\0' + hunk.lines.join('\n')).digest('hex').slice(0, 20);
      hunk.id = taskId + ':' + files.length + ':' + current.hunks.length + ':' + digest;
      current.hunks.push(hunk); hunk = null;
    }
  };
  const flushFile = () => { flushHunk(); if (current) { files.push(current); current = null; } };
  const parseDiffPaths = (line) => {
    const body = line.slice('diff --git '.length).replace(/\n$/, '');
    // Git leaves spaces unquoted in diff --git headers, so parse the separator
    // by matching the identical a/ and b/ paths instead of splitting on spaces.
    if (body.startsWith('a/')) {
      const candidates = [];
      let at = body.indexOf(' b/');
      while (at >= 0) {
        const oldPath = body.slice(0, at), newPath = body.slice(at + 1);
        if (oldPath.slice(2) === newPath.slice(2)) candidates.push([oldPath, newPath]);
        at = body.indexOf(' b/', at + 1);
      }
      if (candidates.length === 1) return candidates[0];
      throw Error('Task diff contains an ambiguous or unsupported path.');
    }
    const tokens = [];
    let index = 0;
    while (index < body.length && tokens.length < 2) {
      while (body[index] === ' ') index++;
      if (index >= body.length) break;
      let token = '';
      if (body[index] === '"') {
        index++;
        let closed = false;
        const bytes = [];
        while (index < body.length) {
          const char = body[index++];
          if (char === '"') { closed = true; break; }
          if (char === '\\') {
            const escaped = body[index++];
            if (escaped === 't') bytes.push(Buffer.from([9]));
            else if (escaped === 'n') bytes.push(Buffer.from([10]));
            else if (escaped === 'r') bytes.push(Buffer.from([13]));
            else if (escaped === 'b') bytes.push(Buffer.from([8]));
            else if (escaped === 'f') bytes.push(Buffer.from([12]));
            else if (escaped === 'v') bytes.push(Buffer.from([11]));
            else if (escaped === '"' || escaped === '\\') bytes.push(Buffer.from(escaped));
            else if (/[0-7]/.test(escaped || '')) {
              let octal = escaped;
              for (let count = 0; count < 2 && /[0-7]/.test(body[index] || ''); count++) octal += body[index++];
              bytes.push(Buffer.from([parseInt(octal, 8)]));
            } else throw Error('Task diff contains an unsupported quoted path escape.');
          } else {
            let raw = char;
            if (char >= '\ud800' && char <= '\udbff' && body[index] >= '\udc00' && body[index] <= '\udfff') raw += body[index++];
            bytes.push(Buffer.from(raw, 'utf8'));
          }
        }
        if (!closed) throw Error('Task diff contains an unterminated quoted path.');
        const decoded = Buffer.concat(bytes).toString('utf8');
        if (!Buffer.from(decoded, 'utf8').equals(Buffer.concat(bytes))) throw Error('Task diff path is not valid UTF-8.');
        token = decoded;
      } else {
        const start = index;
        while (index < body.length && body[index] !== ' ') index++;
        token = body.slice(start, index);
      }
      tokens.push(token);
    }
    if (tokens.length !== 2 || body.slice(index).trim()) throw Error('Task diff contains an unsafe or unsupported path.');
    return tokens;
  };
  for (const line of patch.split(/(?<=\n)/)) {
    if (line.startsWith('diff --git ')) {
      flushFile();
      const [oldPath, newPath] = parseDiffPaths(line);
      if (!oldPath.startsWith('a/') || !newPath.startsWith('b/')) throw Error('Task diff contains an unsafe or unsupported path.');
      const relativePath = oldPath.slice(2);
      if (relativePath !== newPath.slice(2) || !relativePath || relativePath.startsWith('/') || /[\\\u0000-\u001f\u007f]/.test(relativePath) || relativePath.split('/').includes('..')) throw Error('Task diff contains an unsafe or unsupported path.');
      current = { path: relativePath, hunks: [] };
    } else if (line.startsWith('@@ ')) {
      if (!current) throw Error('Malformed task diff hunk.');
      flushHunk();
      const header = line.trimEnd();
      hunk = { id: '', header, lines: [header] };
    } else if (hunk) hunk.lines.push(line.replace(/\n$/, ''));
    else if (current && (line.startsWith('--- ') || line.startsWith('+++ ') || line.startsWith('index ') || line.startsWith('new file mode ') || line.startsWith('deleted file mode ') || line.startsWith('old mode ') || line.startsWith('new mode ') || line.startsWith('rename '))) {
      current.metadata ||= []; current.metadata.push(line.replace(/\n$/, ''));
    }
  }
  flushFile();
  const total = files.reduce((count, file) => count + file.hunks.length, 0);
  if (total > MAX_HUNKS) throw Error('Task diff exceeds the ' + MAX_HUNKS + ' hunk review limit.');
  return files;
}

function selectPatch(entries, selection) {
  if (!Array.isArray(selection) || !selection.length || selection.length > MAX_HUNKS) throw Error('Select between 1 and ' + MAX_HUNKS + ' diff hunks.');
  const wanted = new Set(selection);
  if (wanted.size !== selection.length || [...wanted].some((id) => typeof id !== 'string')) throw Error('Invalid diff hunk selection.');
  const patch = [];
  for (const entry of entries) {
    const files = parseHunks(entry.patch, entry.taskId);
    for (const file of files) {
      const hunks = file.hunks.filter((item) => wanted.delete(item.id));
      if (!hunks.length) continue;
      if (file.metadata?.some((line) => /^(?:new file mode|deleted file mode|old mode|new mode|rename )/.test(line))) throw Error('Selected hunks include a file operation that cannot be safely adopted as a partial patch.');
      patch.push(['diff --git ' + quoteDiffPath('a/' + file.path) + ' ' + quoteDiffPath('b/' + file.path), ...(file.metadata || []), ...hunks.flatMap((item) => item.lines)].join('\n'));
    }
  }
  if (wanted.size) throw Error('A selected diff hunk is stale or no longer available. Refresh the task diffs and select again.');
  const result = patch.join('\n') + '\n';
  if (Buffer.byteLength(result, 'utf8') > MAX_SELECTED_PATCH) throw Error('Selected patch exceeds the 1 MiB adoption limit.');
  return result;
}

async function applySelected(root, entries, selection) {
  const repo = await repository(root);
  if (await git(repo, ['status', '--porcelain=v1', '-z'])) throw Error('Base workspace must be clean before adopting selected task hunks.');
  const baseHead = await git(repo, ['rev-parse', 'HEAD']);
  const patch = selectPatch(entries, selection);
  const temp = path.join(os.tmpdir(), 'rabbithole-mux-' + crypto.randomBytes(12).toString('hex') + '.patch');
  await fs.writeFile(temp, patch, { flag: 'wx', mode: 0o600 });
  try {
    await git(repo, ['apply', '--check', '--index', temp]);
    if (await git(repo, ['rev-parse', 'HEAD']) !== baseHead || await git(repo, ['status', '--porcelain=v1', '-z'])) throw Error('Base workspace changed during hunk adoption.');
    await git(repo, ['apply', '--index', temp]);
    return { files: [...new Set(entries.flatMap((entry) => parseHunks(entry.patch, entry.taskId).flatMap((file) => file.hunks.filter((hunk) => selection.includes(hunk.id)).map(() => file.path))))], selectedHunks: selection.length };
  } finally { await fs.rm(temp, { force: true }); }
}

async function merge(root, id, metadata) {
  const repo = await repository(root), info = await inspect(repo, id, metadata);
  if (info.dirty) throw Error('Save or commit worktree changes before merging.');
  const baseHead = await git(repo, ['rev-parse', 'HEAD']);
  if (baseHead !== metadata.baseCommit) throw Error('Base branch changed since worktree preparation. Review and rebase manually before merging.');
  const baseStatus = await git(repo, ['status', '--porcelain=v1', '-z']);
  if (baseStatus) throw Error('Base workspace has uncommitted changes. Commit or stash them before merging.');
  if (info.commits < 1) throw Error('There are no committed task changes to merge.');
  await git(repo, ['merge', '--no-edit', '--no-ff', info.branch]);
  return { ...info, status: 'merged', mergedAt: Date.now(), mergeCommit: await git(repo, ['rev-parse', 'HEAD']) };
}

async function close(root, id, metadata) {
  const repo = await repository(root), info = await inspect(repo, id, metadata);
  if (info.dirty) throw Error('Worktree has uncommitted changes. Commit or preserve them before closing; forced removal is disabled.');
  await git(repo, ['worktree', 'remove', info.path]);
  return { ...info, status: 'closed', closedAt: Date.now() };
}

module.exports = { prepare, inspect, diff, listFiles, resolveTaskFile, parseHunks, selectPatch, applySelected, merge, close, repository, worktreePath, MAX_TASK_FILES, MAX_TASK_FILE_SCAN, MAX_TASK_FILE_BYTES };
