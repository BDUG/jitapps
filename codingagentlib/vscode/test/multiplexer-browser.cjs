'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>
      <header><div><h1>Agent Multiplexer</h1><p id="workspace"></p><label id="workspace-picker-wrap"><select id="workspace-picker"></select></label></div><div class="actions"><button id="refresh">Refresh</button><button id="review-diffs">Review task hunks</button><button id="import-flow">Import flow JSON</button><button id="export-flow">Export flow JSON</button><button id="import-muxix">Import muxiX board</button><button id="export-muxix">Export muxiX board</button><button id="export-trail">Export trackiX evidence</button><button id="open-chat">Open agent chat</button></div></header>
      <section id="diff-review" hidden><button id="select-all-hunks">Select all</button><button id="clear-hunks">Clear</button><button id="adopt-hunks" disabled>Apply selected hunks</button><button id="close-diff-review">Close review</button><div id="diff-files"></div></section>
      <section id="fleet"><div id="fleet-filters"><button data-fleet-filter="all" aria-pressed="true">All</button><button data-fleet-filter="attention" aria-pressed="false">Needs you</button><button data-fleet-filter="review" aria-pressed="false">Ready to review</button><button data-fleet-filter="running" aria-pressed="false">Running</button><button data-fleet-filter="idle" aria-pressed="false">Idle</button></div><p id="fleet-summary"></p><div id="fleet-tasks" role="list"></div></section>
      <main><section><div class="section-head"><h2>Task queue</h2><button id="run-queue">Run queue</button><button id="stop-queue" hidden></button><label class="parallel-cli-toggle"><input id="parallel-cli" type="checkbox"> Parallel CLI batches · max 8</label><button id="pauseTask" hidden></button><button id="stopTask" hidden></button></div><p id="runtime-note"></p><p id="status" role="status"></p><div class="graph-toolbar"><button id="graph-zoom-out">−</button><button id="graph-zoom-in">+</button><button id="graph-fit">Reset zoom</button><span id="graph-selection-count">0 selected</span><button id="graph-align-left" disabled>Align left</button><button id="graph-align-top" disabled>Align top</button><button id="graph-distribute" disabled>Distribute</button><button id="graph-duplicate" disabled>Duplicate</button><button id="graph-auto-layout">Auto layout</button></div><div class="graph-config"><strong>Selected node configuration</strong><select id="graph-agent"></select><select id="graph-provider"></select><button id="graph-apply-model" disabled></button><select id="graph-skills" multiple></select><button id="graph-apply-skills" disabled></button><select id="graph-tools" multiple></select><button id="graph-apply-tools" disabled></button><small></small></div><div class="graph-canvas-shell"><section id="task-graph" class="task-graph" aria-label="Task dependency flow editor"></section><svg id="graph-minimap" class="graph-minimap" role="group" tabindex="0" aria-label="Task graph minimap"></svg></div><div id="tasks" role="list"></div></section>
      <section id="task-files" hidden><h2 id="task-files-title">Task files</h2><button id="close-task-files">Close</button><div id="task-file-list" role="list"></div></section><section><h2 id="editor-title"></h2><input id="task-id" type="hidden"><label>Task name<input id="title"></label><label>Goal<textarea id="goal"></textarea></label><label>Prerequisites<select id="dependencies" multiple></select></label><textarea id="input-schema"></textarea><textarea id="output-schema"></textarea><label>Related issue<input id="issue-key"></label><select id="agent"></select><select id="provider"></select><select id="mode"><option value="build">Build</option><option value="plan">Plan</option></select><select id="executor"><option value="builtin">Built-in</option><option value="cli">CLI</option></select><fieldset class="cli-config" hidden><select id="cli-mode"><option value="detached">Detached</option><option value="terminal">Interactive terminal</option></select><input id="cli-executable"><textarea id="cli-args"></textarea></fieldset><fieldset class="task-tool-config"><button id="discover-task-tools"></button><select id="tool-names" multiple></select><p id="tool-discovery-status"></p></fieldset><input id="timeout" type="number"><textarea id="verification-commands"></textarea><fieldset><div id="skills"></div></fieldset><input id="edits" type="checkbox"><input id="commands" type="checkbox"><input id="multi-agent" type="checkbox"><select id="multi-agent-roles" multiple></select><input id="resume-on-rate-limit" type="checkbox" checked><button id="new-task">New task</button><button id="save-task">Save draft</button><button id="queue-task">Add to queue</button><label>Run at<input id="schedule-at" type="datetime-local"></label><button id="schedule-task">Schedule</button><button id="run-task">Run task</button></section></main></body></html>`);
    await page.addStyleTag({ path: path.join(__dirname, '../media/multiplexer.css') });
    await page.evaluate(() => { window.__posted = []; window.acquireVsCodeApi = () => ({ postMessage: (message) => window.__posted.push(message) }); });
    await page.addScriptTag({ path: path.join(__dirname, '../media/multiplexer.js') });
    assert.equal((await page.evaluate(() => window.__posted[0]?.command)), 'ready');
    await page.locator('#import-flow').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'importFlowBoard');
    await page.locator('#export-flow').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'exportFlowBoard');
    await page.locator('#import-muxix').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'importMuxixBoard');
    await page.locator('#export-muxix').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'exportMuxixBoard');
    await page.locator('#review-diffs').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'reviewTaskDiffs');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'diffReview', entries: [{ taskTitle: 'Task A', files: [{ path: 'src/a.js', hunks: [{ id: 'mux_a:0:0', header: '@@ -1 +1 @@', lines: ['@@ -1 +1 @@', '-old', '+new'] }] }] }] } })));
    assert.equal(await page.locator('.diff-hunk').count(), 1);
    await page.locator('.diff-hunk input').check();
    assert.equal(await page.locator('#adopt-hunks').isEnabled(), true);
    await page.locator('#adopt-hunks').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'adoptDiffHunks', selection: ['mux_a:0:0'] });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: {
      kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true,
      workspaces: [{ name: 'Project A', root: '/project-a' }, { name: 'Project B', root: '/project-b' }],
      providers: [{ id: 'relay', label: 'Suite relay' }],
      agents: [{ id: 'reviewer', name: 'Reviewer' }], skills: [{ id: 'audit', name: 'audit', description: 'Read only guidance' }], multiAgentRoles: [{ id: 'reviewer', title: 'Reviewer role', enabled: true }, { id: 'tester', title: 'Test role', enabled: true }, { id: 'judge', title: 'Disabled judge', enabled: false }],
      fleet: [
        { id: 'mux_attention', title: 'Needs approval', status: 'failed', workspace: 'Project B', workspaceRoot: '/project-b', lastMessage: 'Provider needs attention', hasSession: true, updatedAt: 20 },
        { id: 'mux_question', title: 'Needs answer', status: 'paused', pendingQuestion: 'Which module should I inspect?', workspace: 'Project C', workspaceRoot: '/project-c', hasSession: true, updatedAt: 15 },
        { id: 'mux_review', title: 'Review API', status: 'completed', workspace: 'Project A', workspaceRoot: '/project-a', lastMessage: 'Ready to review', hasSession: true, updatedAt: 10 },
      ],
      tasks: [{ id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'queued', edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], maxRunSeconds: 30, sessionId: '', outputTail: 'Restored CLI output', lastMessage: '' }],
    } })));
    assert.equal(await page.locator('.task-card').count(), 1, errors.join(' | '));
    assert.equal(await page.locator('#task-graph svg').count(), 1, 'task board should render its visual graph');
    assert.match(await page.locator('.task-node[data-task-id="mux_1"] .task-node-runtime').textContent(), /Built-in · read-only · no commands · multi-agent/);
    assert.match(await page.locator('.task-node[data-task-id="mux_1"] .task-node-config').textContent(), /Suite relay · 0 skills/);
    assert.match(await page.locator('.task-node[data-task-id="mux_1"]').getAttribute('aria-label'), /agent reviewer.*Model Suite relay \(relay\)/s);
    assert.match(await page.locator('.task-live-output pre').evaluate((node) => node.textContent), /Restored CLI output/, 'saved CLI output is restored from the task board');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'cliOutput', id: 'mux_1', event: { text: 'x'.repeat(15000) } } })));
    await page.waitForFunction(() => document.querySelector('.task-live-output pre')?.textContent.length === 12000);
    const liveOutput = page.locator('.task-card[data-task-id="mux_1"] .task-live-output');
    assert.equal(await liveOutput.evaluate((panel) => panel.open), true, 'first CLI output opens its task-local view');
    assert.equal(await liveOutput.locator('pre').evaluate((node) => node.textContent.length), 12000, 'the task-local terminal tail remains bounded');
    assert.match(await liveOutput.locator('summary').innerText(), /12,000 character tail · saved with task/);
    await liveOutput.locator('pre').evaluate((node) => {
      window.__outputMutations = 0;
      window.__outputObserver = new MutationObserver((records) => { window.__outputMutations += records.length; });
      window.__outputObserver.observe(node, { childList: true, characterData: true, subtree: true });
    });
    await page.locator('#status').evaluate((node) => {
      window.__statusMutations = 0;
      window.__statusObserver = new MutationObserver((records) => { window.__statusMutations += records.length; });
      window.__statusObserver.observe(node, { childList: true, characterData: true, subtree: true });
    });
    await page.evaluate(() => { for (let i = 0; i < 50; i++) window.dispatchEvent(new MessageEvent('message', { data: { kind: 'cliOutput', id: 'mux_1', event: { text: `${i}:` + 'y'.repeat(500) } } })); });
    await page.waitForTimeout(40);
    assert.ok(await liveOutput.locator('pre').evaluate((node) => node.textContent.endsWith('49:' + 'y'.repeat(500))), 'batched stream tail contains the newest chunk');
    assert.ok(await page.evaluate(() => window.__outputMutations <= 2), 'a burst of stream chunks is committed to the DOM in a small number of animation-frame updates');
    assert.ok(await page.evaluate(() => window.__statusMutations <= 1), 'the global stream status is also coalesced across the burst');
    await liveOutput.locator('pre').evaluate(() => window.__outputObserver.disconnect());
    await page.locator('#status').evaluate(() => window.__statusObserver.disconnect());
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'state', running: false } })));
    assert.equal(await page.locator('.task-card[data-task-id="mux_1"] .task-live-output pre').evaluate((node) => node.textContent.length), 12000, 'task-local output survives task-card rerenders in this webview');
    assert.equal(await page.locator('#workspace-picker option').count(), 2);
    assert.equal(await page.locator('#agent option').count(), 2);
    assert.equal(await page.locator('#provider option').count(), 1);
    assert.deepEqual(await page.locator('#multi-agent-roles option').evaluateAll(nodes => nodes.map(node => [node.value, node.disabled])), [['reviewer', false], ['tester', false], ['judge', true]]);
    assert.deepEqual(await page.locator('#multi-agent-roles').evaluate(node => [...node.selectedOptions].map(item => item.value)), ['reviewer']);
    assert.equal(await page.locator('.fleet-card').count(), 3);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'fleetProgress', item: { id: 'mux_review', title: 'Review API', status: 'completed', lastMessage: 'Step 4: run npm test', updatedAt: 30, hasSession: true, workspace: 'Project A', workspaceRoot: '/project-a' } } })));
    assert.match(await page.locator('.fleet-card').allInnerTexts().then(text => text.join('\n')), /Step 4: run npm test/);
    await page.locator('#title').fill('Unsaved title survives discovery');
    await page.locator('#goal').fill('Unsaved goal survives discovery');
    await page.locator('#skills input').check();
    await page.locator('#edits').check();
    await page.locator('#discover-task-tools').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1))).command, 'discoverTools');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'toolChoices', tools: [{ name: 'read_file', description: 'Read a workspace file' }, { name: 'search_files', description: 'Search workspace files' }] } })));
    assert.equal(await page.locator('#tool-names option').count(), 2);
    assert.equal(await page.locator('#resume-on-rate-limit').isChecked(), true, 'built-in tasks default to provider-reset recovery');
    assert.equal(await page.locator('#title').inputValue(), 'Unsaved title survives discovery');
    assert.equal(await page.locator('#goal').inputValue(), 'Unsaved goal survives discovery');
    assert.deepEqual(await page.locator('#skills input:checked').evaluateAll(nodes => nodes.map(node => node.value)), ['audit']);
    assert.equal(await page.locator('#edits').isChecked(), true);
    await page.locator('[data-fleet-filter="attention"]').click();
    assert.equal(await page.locator('.fleet-card').count(), 2, 'Needs you filter should isolate blocked work');
    await page.locator('.fleet-card').filter({hasText: 'Needs approval'}).getByRole('button', {name: /Open Needs approval/}).click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'openFleetTask', id: 'mux_attention', workspaceRoot: '/project-b' });
    const questionCard = page.locator('.fleet-card').filter({hasText: 'Needs answer'});
    assert.match(await questionCard.innerText(), /Agent asks: Which module should I inspect\?/);
    await questionCard.getByRole('button', {name: /Answer Needs answer/}).click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'answerFleetTask', id: 'mux_question', workspaceRoot: '/project-c' });
    await page.locator('[data-fleet-filter="all"]').click();
    await page.locator('.task-card .task-title').click();
    const verification = [{ name: 'unit', command: 'npm', args: ['test'], cwd: '.', timeout: 5000 }];
    await page.locator('#verification-commands').fill(JSON.stringify(verification));
    await page.locator('#save-task').click();
    assert.deepEqual((await page.evaluate(() => window.__posted.at(-1))).task.verificationCommands, verification);
    await page.locator('#skills input').check();
    await page.locator('#verification-commands').fill('[]');
    await page.locator('#executor').selectOption('cli');
    assert.equal(await page.locator('#resume-on-rate-limit').isDisabled(), true, 'provider reset resume is unavailable to external CLI tasks');
    await page.locator('#cli-executable').fill(process.execPath);
    await page.locator('#cli-args').fill(JSON.stringify(['--print', '{{goal}}']));
    await page.locator('#executor').selectOption('cli');
    await page.locator('#cli-executable').fill(process.execPath);
    await page.locator('#cli-args').fill(JSON.stringify(['--print', '{{goal}}']));
    await page.locator('#cli-mode').selectOption('terminal');
    await page.locator('#title').fill('Review the migration');
    await page.locator('#goal').fill('Inspect current source and report evidence.');
    await page.locator('#issue-key').fill('TEAM-42');
    await page.locator('#multi-agent-roles').selectOption(['reviewer', 'tester']);
    await page.locator('#save-task').click();
    const saved = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(saved.command, 'saveTask');
    assert.deepEqual(saved.task.skillNames, ['audit']);
    assert.equal(saved.task.providerId, 'relay');
    assert.equal(saved.task.issueKey, 'TEAM-42');
    assert.equal(saved.task.executor, 'cli');
    assert.equal(saved.task.cliMode, 'terminal');
    assert.deepEqual(saved.task.multiAgentRoles, ['reviewer', 'tester']);
    assert.equal(saved.task.resumeOnRateLimit, false);
    assert.deepEqual(saved.task.cli.args, ['--print', '{{goal}}']);
    assert.equal(saved.task.executor, 'cli');
    assert.deepEqual(saved.task.cli.args, ['--print', '{{goal}}']);
    await page.locator('#schedule-at').fill('2030-01-01T10:00');
    await page.locator('#schedule-task').click();
    const scheduled = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(scheduled.command, 'saveAndScheduleTask');
    assert.equal(scheduled.task.title, 'Review the migration');
    assert.equal(Date.parse(scheduled.scheduledAt), new Date('2030-01-01T10:00').getTime());
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'state', running: true, tasks: [{ id: 'unrelated-controller-task' }] } })));
    assert.equal(await page.locator('.task-card').count(), 1, 'runtime state must not replace the multiplexer board');
    await page.locator('#run-task').click();
    const run = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(run.command, 'saveAndRunTask');
    assert.equal(run.task.multiAgent, true);
    await page.setViewportSize({ width: 390, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.locator('#workspace-picker').selectOption('/project-b');
    assert.equal((await page.evaluate(() => window.__posted.at(-1))).command, 'selectWorkspace');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: ['one', 'two'].map((id) => ({ id, title: id, goal: 'Run', executor: 'cli', status: 'queued', skillNames: [], sessionId: '', ...(id === 'one' ? { usage: { calls: 2, failures: 1, retries: 1, elapsedMs: 1250, fields: { inputTokens: { tokens: 100, reports: 1 }, outputTokens: { tokens: 20, reports: 1 }, totalTokens: { tokens: 120, reports: 1 }, cachedInputTokens: { tokens: 0, reports: 0 }, reasoningTokens: { tokens: 0, reports: 0 } } } } : {}) })) } })));
    assert.match(await page.locator('#tasks').innerText(), /2 model attempts · 1 failed · 1 retries · 120 tokens · 1\.3 s/);
    await page.locator('#parallel-cli').check();
    await page.locator('#run-queue').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'runQueue', parallelCli: true });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'taskFiles', id: 'one', title: 'Review task', files: [{ path: 'src/main.js', size: 12 }], truncated: false } })));
    assert.equal(await page.locator('#task-files').isVisible(), true);
    await page.locator('#task-file-list button').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'openTaskFile', id: 'one', path: 'src/main.js' });
    await page.locator('#close-task-files').click(); assert.equal(await page.locator('#task-files').isVisible(), false);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
    ] } })));
    await page.locator('.task-node[data-task-id="flow_source"] .task-port-output').focus();
    await page.keyboard.press('Enter');
    await page.locator('.task-node[data-task-id="flow_target"] .task-port-input').focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'saveTask', task: { id: 'flow_target', dependsOn: ['flow_source'] } });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'failed', lastMessage: 'Provider request failed', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: ['flow_source'] },
    ] } })));
    assert.match(await page.locator('.task-card').filter({ has: page.locator('.task-title[aria-label="Edit Review result"]') }).locator('.task-dependency-status').innerText(), /Blocked by prerequisite: Inspect source \(failed\).*Provider request failed/);
    const sourceArchive = page.locator('.task-card').filter({ has: page.locator('.task-title[aria-label="Edit Inspect source"]') }).getByRole('button', { name: 'Archive' });
    assert.equal(await sourceArchive.isDisabled(), true, 'a visible prerequisite cannot be archived while dependent tasks reference it');
    assert.match(await sourceArchive.getAttribute('title'), /Remove this task as a prerequisite/);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'running', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: ['flow_source'] },
    ] } })));
    assert.match(await page.locator('.task-card').filter({ has: page.locator('.task-title[aria-label="Edit Review result"]') }).locator('.task-dependency-status').innerText(), /Waiting for prerequisite: Inspect source \(running\)/);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'completed', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: ['flow_source'] },
    ] } })));
    assert.match(await page.locator('.task-card').filter({ has: page.locator('.task-title[aria-label="Edit Review result"]') }).locator('.task-dependency-status').innerText(), /Prerequisites complete; no result summary from: Inspect source/);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'failed', lastMessage: 'Provider request failed', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: ['flow_source'] },
    ] } })));
    await page.locator('.task-edge').focus();
    await page.keyboard.press('Delete');
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'saveTask', task: { id: 'flow_target', dependsOn: [] } });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_source_two', title: 'Inspect tests', goal: 'Inspect tests', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
    ] } })));
    const output = await page.locator('.task-node[data-task-id="flow_source_two"] .task-port-output').boundingBox();
    const input = await page.locator('.task-node[data-task-id="flow_target"] .task-port-input').boundingBox();
    await page.mouse.move(output.x + output.width / 2, output.y + output.height / 2); await page.mouse.down();
    await page.mouse.move(input.x + input.width / 2, input.y + input.height / 2); await page.mouse.up();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'saveTask', task: { id: 'flow_target', dependsOn: ['flow_source_two'] } });
    const nodeBox = await page.locator('.task-node[data-task-id="flow_target"]').boundingBox();
    await page.mouse.move(nodeBox.x + nodeBox.width / 2, nodeBox.y + nodeBox.height / 2); await page.mouse.down();
    await page.mouse.move(nodeBox.x + nodeBox.width / 2 + 60, nodeBox.y + nodeBox.height / 2 + 35); await page.mouse.up();
    const moved = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(moved.command, 'saveTaskPositions'); assert.equal(moved.positions.length, 1); assert.equal(moved.positions[0].id, 'flow_target');
    assert.ok(moved.positions[0].position.x > 0 && moved.positions[0].position.y > 0, 'dragging a node should persist bounded canvas coordinates');
    await page.evaluate(() => {
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'error', text: 'Canvas save rejected.' } }));
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
        { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
        { id: 'flow_source_two', title: 'Inspect tests', goal: 'Inspect tests', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
        { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: ['flow_source', 'flow_source_two'] },
      ] } }));
    });
    assert.equal(await page.locator('.task-node[data-task-id="flow_target"]').getAttribute('transform'), 'translate(274,24)', 'a host refresh after a rejected save restores the authoritative node position');
    const initialZoomWidth = Number(await page.locator('#task-graph svg').getAttribute('width'));
    await page.locator('#graph-zoom-in').click();
    assert.ok(Number(await page.locator('#task-graph svg').getAttribute('width')) > initialZoomWidth, 'zoom-in scales the flow canvas');
    await page.locator('#graph-fit').click();
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_source_two', title: 'Inspect tests', goal: 'Inspect tests', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [], position: { x: 1500, y: 300 } },
    ] } })));
    await page.locator('#task-graph svg').scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -150));
    const marqueeCanvas = await page.locator('#task-graph svg').boundingBox();
    await page.keyboard.down('Shift');
    await page.mouse.move(marqueeCanvas.x + 8, marqueeCanvas.y + 8); await page.mouse.down();
    await page.mouse.move(marqueeCanvas.x + 220, marqueeCanvas.y + 230, { steps: 4 }); await page.mouse.up();
    await page.keyboard.up('Shift');
    assert.deepEqual(await page.locator('.task-node.selected').evaluateAll((nodes) => nodes.map((node) => node.dataset.taskId).sort()), ['flow_source', 'flow_source_two'], 'Shift-drag selects the nodes inside its marquee');
    await page.locator('.task-node[data-task-id="flow_target"]').focus(); await page.keyboard.down('Shift'); await page.keyboard.press('Enter'); await page.keyboard.up('Shift');
    assert.deepEqual(await page.locator('.task-node.selected').evaluateAll((nodes) => nodes.map((node) => node.dataset.taskId).sort()), ['flow_source', 'flow_source_two', 'flow_target'], 'Shift+Enter adds a focused node to multi-selection');
    await page.locator('.task-node[data-task-id="flow_source_two"]').click();
    await page.locator('.task-node[data-task-id="flow_target"]').click({ modifiers: ['Shift'] });
    assert.equal(await page.locator('#graph-selection-count').innerText(), '2 selected');
    await page.locator('#graph-align-top').click();
    const aligned = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(aligned.command, 'saveTaskPositions'); assert.equal(aligned.positions.length, 2);
    assert.equal(aligned.positions[0].position.y, aligned.positions[1].position.y, 'alignment applies to the selected node group');
    await page.locator('#graph-auto-layout').click();
    const layout = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(layout.command, 'saveTaskPositions'); assert.equal(layout.positions.length, 3);
    assert.ok(layout.positions.every((entry) => entry.position.x < 300), 'auto layout restores DAG columns');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_source_two', title: 'Inspect tests', goal: 'Inspect tests', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [], position: { x: 1500, y: 300 } },
    ] } })));
    await page.locator('.task-node[data-task-id="flow_source"]').click();
    await page.locator('.task-node[data-task-id="flow_source_two"]').click({ modifiers: ['Shift'] });
    await page.locator('.task-node[data-task-id="flow_target"]').click({ modifiers: ['Shift'] });
    await page.locator('#graph-distribute').click();
    const distributed = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(distributed.command, 'saveTaskPositions'); assert.equal(distributed.positions.length, 3);
    const spaced = distributed.positions.map((entry) => entry.position.x).sort((a, b) => a - b);
    assert.equal(spaced[1] - spaced[0], spaced[2] - spaced[1], 'horizontal distribution uses equal spacing');
    await page.locator('#graph-duplicate').click();
    const duplicateRequest = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(duplicateRequest.command, 'duplicateTasks'); assert.equal(duplicateRequest.ids.length, 3);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_source_two', title: 'Inspect tests', goal: 'Inspect tests', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [], position: { x: 1500, y: 300 } },
      { id: 'copy_source', title: 'Inspect source (copy)', goal: 'Inspect', executor: 'builtin', status: 'draft', skillNames: [], dependsOn: [] },
      { id: 'copy_source_two', title: 'Inspect tests (copy)', goal: 'Inspect tests', executor: 'builtin', status: 'draft', skillNames: [], dependsOn: [] },
      { id: 'copy_target', title: 'Review result (copy)', goal: 'Review', executor: 'builtin', status: 'draft', skillNames: [], dependsOn: ['copy_source_two'] },
    ] } })));
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'selectTasks', ids: ['copy_source', 'copy_source_two', 'copy_target'] } })));
    assert.equal(await page.locator('#graph-selection-count').innerText(), '3 selected', 'newly duplicated drafts become the active canvas selection');
    assert.equal(await page.locator('.task-node.selected').count(), 3);
    await page.locator('#graph-agent').selectOption('reviewer'); await page.locator('#graph-provider').selectOption('relay');
    await page.locator('#graph-apply-model').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'applyTaskConfiguration', ids: ['copy_source', 'copy_source_two', 'copy_target'], patch: { agentId: 'reviewer', providerId: 'relay' } });
    await page.locator('#graph-skills').selectOption('audit'); await page.locator('#graph-apply-skills').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)).then((message) => message.patch), { skillNames: ['audit'] });
    await page.locator('#graph-tools').selectOption('read_file'); await page.locator('#graph-apply-tools').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)).then((message) => message.patch), { toolNames: ['read_file'] });
    assert.equal(await page.locator('#graph-minimap .graph-minimap-node').count(), 6, 'minimap shows every task node');
    assert.equal(await page.locator('#graph-minimap .graph-minimap-edge').count(), 1, 'minimap shows the prerequisite edge');
    await page.evaluate(() => window.scrollBy(0, -150));
    await page.locator('.task-node[data-task-id="copy_source"]').scrollIntoViewIfNeeded();
    const groupBox = await page.locator('.task-node[data-task-id="copy_source"]').boundingBox();
    await page.mouse.move(groupBox.x + groupBox.width / 2, groupBox.y + groupBox.height / 2); await page.mouse.down();
    await page.mouse.move(groupBox.x + groupBox.width / 2 + 35, groupBox.y + groupBox.height / 2 + 20); await page.mouse.up();
    const groupMove = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(groupMove.command, 'saveTaskPositions'); assert.equal(groupMove.positions.length, 3, 'dragging a selection persists one group-position transaction');
    await page.locator('#task-graph svg').scrollIntoViewIfNeeded();
    const canvas = await page.locator('#task-graph svg').boundingBox();
    await page.mouse.move(canvas.x + 250, canvas.y + 250); await page.mouse.down();
    await page.mouse.move(canvas.x + 150, canvas.y + 250); await page.mouse.up();
    assert.ok(await page.locator('#task-graph').evaluate((element) => element.scrollLeft > 0), 'dragging the canvas background pans the task graph');
    const beforeMiniKey = await page.locator('#task-graph').evaluate((element) => element.scrollLeft);
    await page.locator('#graph-minimap').focus(); await page.keyboard.press('ArrowRight');
    const afterMiniKey = await page.locator('#task-graph').evaluate((element) => element.scrollLeft);
    assert.ok(afterMiniKey > beforeMiniKey, 'minimap keyboard arrows navigate the graph viewport');
    await page.locator('#graph-minimap .graph-minimap-node[data-task-id="flow_target"]').click({ force: true });
    const miniJumpLeft = await page.locator('#task-graph').evaluate((element) => element.scrollLeft);
    assert.ok(miniJumpLeft > afterMiniKey, 'clicking a distant minimap node jumps across the canvas');
    assert.equal(await page.locator('#graph-minimap .graph-minimap-viewport').count(), 1, 'minimap displays the current viewport');
    await page.locator('.task-node[data-task-id="flow_source"]').click();
    await page.locator('#tool-names').selectOption('read_file');
    await page.locator('#save-task').click();
    assert.deepEqual((await page.evaluate(() => window.__posted.at(-1))).task.toolNames, ['read_file']);
    const stressTasks = Array.from({ length: 100 }, (_, index) => ({
      id: `perf_${index}`, title: `Task ${index}`, goal: 'Stress graph updates', executor: 'builtin', status: 'queued', skillNames: [],
      dependsOn: Array.from({ length: Math.min(32, index) }, (_, offset) => `perf_${index - offset - 1}`),
      ...(index === 0 ? { position: { x: 24, y: 24 } } : {}),
    }));
    await page.evaluate((tasks) => {
      window.__graphWriteCounts = { paths: 0, minimapEdges: 0, minimapNodes: 0 };
      const original = SVGElement.prototype.setAttribute;
      SVGElement.prototype.setAttribute = function (name, value) {
        if (window.__trackGraphWrites) {
          if (name === 'd' && this.matches('.task-edge')) window.__graphWriteCounts.paths++;
          if (['x1', 'y1', 'x2', 'y2'].includes(name) && this.matches('.graph-minimap-edge')) window.__graphWriteCounts.minimapEdges++;
          if (['x', 'y'].includes(name) && this.matches('.graph-minimap-node')) window.__graphWriteCounts.minimapNodes++;
        }
        return original.call(this, name, value);
      };
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks } }));
      window.__graphWriteCounts = { paths: 0, minimapEdges: 0, minimapNodes: 0 };
      window.__trackGraphWrites = true;
    }, stressTasks);
    assert.equal(await page.locator('.task-node').count(), 100, 'the graph accepts its full task-board node limit');
    const edgeCount = await page.locator('.task-edge').count();
    assert.equal(edgeCount, 2672, 'stress board creates a dense but bounded prerequisite graph');
    const stressNode = page.locator('.task-node[data-task-id="perf_0"]');
    await page.locator('#task-graph').evaluate((element) => { element.scrollLeft = 0; element.scrollTop = 0; });
    await stressNode.scrollIntoViewIfNeeded();
    const stressBox = await stressNode.boundingBox();
    await page.mouse.move(stressBox.x + 50, stressBox.y + 30); await page.mouse.down();
    await page.mouse.move(stressBox.x + 80, stressBox.y + 50); await page.mouse.up();
    const graphWrites = await page.evaluate(() => { window.__trackGraphWrites = false; return window.__graphWriteCounts; });
    assert.ok(graphWrites.paths > 0 && graphWrites.paths < edgeCount, `single-node drag must update only incident connectors: ${JSON.stringify(graphWrites)}`);
    assert.ok(graphWrites.minimapEdges > 0 && graphWrites.minimapEdges < edgeCount * 2, 'minimap connector work must remain proportional to incident edges');
    assert.ok(graphWrites.minimapNodes > 0 && graphWrites.minimapNodes < 100, 'single-node drag updates only its minimap marker');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'handoff_recipient', title: 'Review implementation', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], messages: [{ id: 'msg_1', senderTaskId: 'handoff_sender', senderTitle: 'Planner', text: 'Check the edge cases.', status: 'pending', createdAt: Date.now() }] },
    ] } })));
    await page.getByRole('button', { name: 'Accept and run task' }).click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'acceptAndRunTaskMessage', id: 'handoff_recipient', messageId: 'msg_1' });
    const savedToolTask = { id: 'saved_browser_task', title: 'Saved browser task', goal: 'Inspect the page', executor: 'builtin', status: 'queued', skillNames: [], toolNames: ['browser_navigate'] };
    await page.evaluate((task) => {
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [task], toolChoices: [] } }));
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'editTask', task } }));
    }, savedToolTask);
    assert.equal(await page.locator('#tool-names option').count(), 1, 'saved tools remain visible when the live catalog has not been loaded');
    assert.match(await page.locator('#tool-names option').first().textContent(), /Saved: browser_navigate/);
    assert.equal(await page.locator('#tool-names').isDisabled(), true, 'saved unknown tool choices cannot be changed until rediscovery');
    await page.locator('#run-task').click();
    assert.deepEqual((await page.evaluate(() => window.__posted.at(-1))).task.toolNames, ['browser_navigate'], 're-running a saved task preserves its browser tool allowlist');
    assert.deepEqual(errors, []);
    console.log('PASS multiplexer webview: task configuration, per-task delegation role subsets and native tool allowlist, persisted allowlist preservation without catalog discovery, frame-batched task output and status, pointer/keyboard graph connections/removal, persisted node placement, marquee and multi-select, group alignment, distribution, auto layout and subgraph duplication, zoom, canvas pan and minimap navigation, selected skills/provider, rich node runtime configuration, per-task verification definitions, live Fleet progress, schedules, hunk review, bounded file browser, isolated controller state, explicit run, workspace picker, 390px layout, and proportional drag updates on a 100-node/2,672-edge graph.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
