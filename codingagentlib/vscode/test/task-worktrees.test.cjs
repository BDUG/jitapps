'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs/promises');
const { execFileSync } = require('node:child_process');
const Worktrees = require('../src/task-worktrees.cjs');

function git(root, ...args) { return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim(); }

test('worktree lifecycle prepares, inspects, diffs, merges, and safely closes', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-worktrees-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo);
  t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'README.md'), 'base\n'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');

  const task = await Worktrees.prepare(repo, 'mux_task_1');
  assert.equal(task.status, 'ready'); assert.equal(task.branch, 'rabbithole/mux_task_1');
  assert.equal(path.dirname(task.path), path.dirname(Worktrees.worktreePath(repo, 'mux_task_1')));
  await fs.writeFile(path.join(task.path, 'README.md'), 'task\n');
  const dirty = await Worktrees.inspect(repo, 'mux_task_1', task);
  assert.equal(dirty.dirty, true); assert.deepEqual(dirty.changedPaths, ['README.md']);
  const changed = await Worktrees.diff(repo, 'mux_task_1', task);
  assert.match(changed.patch, /\+task/);
  await assert.rejects(Worktrees.merge(repo, 'mux_task_1', task), /worktree changes/);
  await assert.rejects(Worktrees.close(repo, 'mux_task_1', task), /uncommitted changes/);

  git(task.path, 'add', 'README.md'); git(task.path, 'commit', '-m', 'task edit');
  const merged = await Worktrees.merge(repo, 'mux_task_1', task);
  assert.equal(merged.status, 'merged'); assert.equal(await fs.readFile(path.join(repo, 'README.md'), 'utf8'), 'task\n');
  const closed = await Worktrees.close(repo, 'mux_task_1', task);
  assert.equal(closed.status, 'closed');
  await assert.rejects(fs.access(task.path));
  assert.equal(git(repo, 'branch', '--list', task.branch), task.branch);
});

test('task runtime state keeps a worktree open so its saved sessions are not deleted', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-worktrees-runtime-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo);
  t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'README.md'), 'base\n'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');

  const task = await Worktrees.prepare(repo, 'mux_runtime_state');
  await Worktrees.ignorePrivateRuntimeState(task.path);
  const runtimeFile = path.join(task.path, '.codingagentlib-rust', 'sessions', 'session.json');
  await fs.mkdir(path.dirname(runtimeFile), { recursive: true });
  await fs.writeFile(runtimeFile, '{"private":"runtime state"}');
  const inspected = await Worktrees.inspect(repo, 'mux_runtime_state', task);
  assert.equal(inspected.dirty, false, 'private runtime data stays out of the task source diff');
  await assert.rejects(Worktrees.close(repo, 'mux_runtime_state', task), /private RabbitHole runtime data/);
  assert.equal(await fs.readFile(runtimeFile, 'utf8'), '{"private":"runtime state"}');
});

test('worktree preparation refuses dirty bases and path traversal identifiers', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-worktrees-guard-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'file'), 'base'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  await fs.writeFile(path.join(repo, 'file'), 'dirty');
  await assert.rejects(Worktrees.prepare(repo, 'mux_dirty'), /uncommitted changes/);
  const head = git(repo, 'rev-parse', 'HEAD');
  const isolated = await Worktrees.prepare(repo, 'mux_dirty', { allowDirtyBase: true });
  assert.equal(isolated.baseCommit, head);
  assert.equal(isolated.baseChangesExcluded, true);
  assert.equal(await fs.readFile(path.join(repo, 'file'), 'utf8'), 'dirty', 'preparing a task branch leaves uncommitted base content untouched');
  assert.equal(await fs.readFile(path.join(isolated.path, 'file'), 'utf8'), 'base', 'the explicit dirty-base option starts from committed HEAD');
  await Worktrees.close(repo, 'mux_dirty', isolated);
  await assert.rejects(Worktrees.prepare(repo, '../outside'), /Invalid task ID/);
});

test('task file browser lists bounded regular files and rejects path traversal and symlinks', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-worktree-files-'));
  const repo = path.join(parent, 'repo'), outside = path.join(parent, 'outside.txt'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'README.md'), 'base\n'); await fs.writeFile(outside, 'outside\n'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  const task = await Worktrees.prepare(repo, 'mux_file_browser');
  await fs.writeFile(path.join(task.path, 'notes.txt'), 'task notes\n'); await fs.symlink(outside, path.join(task.path, 'escape.txt'));
  const result = await Worktrees.listFiles(repo, 'mux_file_browser', task);
  assert.deepEqual(result.files.map((file) => file.path).sort(), ['README.md', 'notes.txt']);
  const opened = await Worktrees.resolveTaskFile(repo, 'mux_file_browser', task, 'notes.txt');
  assert.equal(opened.relativePath, 'notes.txt'); assert.equal(await fs.readFile(opened.path, 'utf8'), 'task notes\n');
  await assert.rejects(Worktrees.resolveTaskFile(repo, 'mux_file_browser', task, '../outside.txt'), /Invalid task file path/);
  await assert.rejects(Worktrees.resolveTaskFile(repo, 'mux_file_browser', task, 'escape.txt'), /missing or resolves outside|Only regular task files/);
});

test('task file browser caps results and reports truncation for large worktrees', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-worktree-file-cap-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'README.md'), 'base\n'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  const task = await Worktrees.prepare(repo, 'mux_file_cap');
  for (let start = 0; start < 1100; start += 100) {
    await Promise.all(Array.from({ length: 100 }, (_, offset) => fs.writeFile(path.join(task.path, `file-${start + offset}.txt`), 'task\n')));
  }
  const result = await Worktrees.listFiles(repo, 'mux_file_cap', task);
  assert.equal(result.files.length, Worktrees.MAX_TASK_FILES);
  assert.equal(result.truncated, true);
});

test('worktree path readers preserve leading and trailing spaces in filenames', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-worktree-space-paths-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  const names = [' leading.txt'];
  if (process.platform !== 'win32') names.push('trailing.txt ');
  for (const name of names) await fs.writeFile(path.join(repo, name), 'base\n');
  git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  const task = await Worktrees.prepare(repo, 'mux_space_paths');
  for (const name of names) await fs.writeFile(path.join(task.path, name), 'changed\n');

  const inspected = await Worktrees.inspect(repo, 'mux_space_paths', task);
  assert.deepEqual(inspected.changedPaths.sort(), [...names].sort());
  const listed = await Worktrees.listFiles(repo, 'mux_space_paths', task);
  assert.deepEqual(listed.files.map((file) => file.path).sort(), [...names].sort());
});

test('merge refuses if base HEAD advanced after preparation', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-worktrees-base-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'file'), 'base'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  const task = await Worktrees.prepare(repo, 'mux_stale_base');
  await fs.writeFile(path.join(task.path, 'task-file'), 'task'); git(task.path, 'add', '.'); git(task.path, 'commit', '-m', 'task');
  await fs.writeFile(path.join(repo, 'base-file'), 'new base'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'advance base');
  await assert.rejects(Worktrees.merge(repo, 'mux_stale_base', task), /Base branch changed/);
});

test('selected hunks from multiple task worktrees apply together without committing', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-hunk-adopt-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'one.txt'), 'one base\n'); await fs.writeFile(path.join(repo, 'two.txt'), 'two base\n');
  git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  const first = await Worktrees.prepare(repo, 'mux_hunk_one');
  const second = await Worktrees.prepare(repo, 'mux_hunk_two');
  await fs.writeFile(path.join(first.path, 'one.txt'), 'one proposal\n');
  await fs.writeFile(path.join(second.path, 'two.txt'), 'two proposal\n');
  const firstDiff = await Worktrees.diff(repo, 'mux_hunk_one', first);
  const secondDiff = await Worktrees.diff(repo, 'mux_hunk_two', second);
  const entries = [{ taskId: 'mux_hunk_one', patch: firstDiff.patch }, { taskId: 'mux_hunk_two', patch: secondDiff.patch }];
  const selection = entries.flatMap((entry) => Worktrees.parseHunks(entry.patch, entry.taskId).flatMap((file) => file.hunks.map((hunk) => hunk.id)));
  assert.equal(selection.length, 2);
  const adopted = await Worktrees.applySelected(repo, entries, selection);
  assert.equal(adopted.selectedHunks, 2); assert.deepEqual(adopted.files.sort(), ['one.txt', 'two.txt']);
  assert.equal(await fs.readFile(path.join(repo, 'one.txt'), 'utf8'), 'one proposal\n');
  assert.equal(await fs.readFile(path.join(repo, 'two.txt'), 'utf8'), 'two proposal\n');
  assert.match(git(repo, 'status', '--porcelain'), /^M  one.txt/m);
  assert.equal(git(repo, 'rev-parse', 'HEAD'), first.baseCommit);
});

test('selected hunk adoption preserves Git paths containing spaces and Unicode', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-hunk-space-path-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  const name = ' leading task file ä.txt';
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, name), 'base\n'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  const task = await Worktrees.prepare(repo, 'mux_hunk_space_path');
  await fs.writeFile(path.join(task.path, name), 'proposal\n');
  const proposal = await Worktrees.diff(repo, 'mux_hunk_space_path', task);
  const parsed = Worktrees.parseHunks(proposal.patch, 'mux_hunk_space_path');
  assert.equal(parsed[0].path, name);
  const selection = [parsed[0].hunks[0].id];
  const adopted = await Worktrees.applySelected(repo, [{ taskId: 'mux_hunk_space_path', patch: proposal.patch }], selection);
  assert.deepEqual(adopted.files, [name]);
  assert.equal(await fs.readFile(path.join(repo, name), 'utf8'), 'proposal\n');
});

test('hunk adoption rejects stale selections and dirty base workspaces', async (t) => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'task-hunk-guard-'));
  const repo = path.join(parent, 'repo'); await fs.mkdir(repo); t.after(() => fs.rm(parent, { recursive: true, force: true }));
  git(repo, 'init', '-b', 'main'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'config', 'user.name', 'Test');
  await fs.writeFile(path.join(repo, 'file.txt'), 'base\n'); git(repo, 'add', '.'); git(repo, 'commit', '-m', 'base');
  const task = await Worktrees.prepare(repo, 'mux_hunk_guard');
  await fs.writeFile(path.join(task.path, 'file.txt'), 'proposal\n');
  const proposal = await Worktrees.diff(repo, 'mux_hunk_guard', task);
  const entries = [{ taskId: 'mux_hunk_guard', patch: proposal.patch }];
  await assert.rejects(Worktrees.applySelected(repo, entries, ['stale:0:0']), /stale or no longer available/);
  const originalHunk = Worktrees.parseHunks(proposal.patch, 'mux_hunk_guard')[0].hunks[0].id;
  const changedAtSamePosition = proposal.patch.replace('+proposal', '+different proposal');
  await assert.rejects(Worktrees.applySelected(repo, [{ taskId: 'mux_hunk_guard', patch: changedAtSamePosition }], [originalHunk]), /stale or no longer available/);
  await fs.writeFile(path.join(repo, 'file.txt'), 'local edit\n');
  const hunk = originalHunk;
  await assert.rejects(Worktrees.applySelected(repo, entries, [hunk]), /must be clean/);
});
