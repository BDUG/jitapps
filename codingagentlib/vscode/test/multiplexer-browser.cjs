'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { MultiplexerViewProvider } = require('../src/multiplexer-view.cjs');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const extensionRoot = path.resolve(__dirname, '..');
    const provider = new MultiplexerViewProvider({
      vscode: { Uri: { joinPath: (base, ...parts) => ({ fsPath: path.join(base.fsPath, ...parts) }) } },
      context: { extensionUri: { fsPath: extensionRoot } },
      getWorkspaceRoot: () => '',
      getModelChoices: () => [],
    });
    const webview = {
      cspSource: 'vscode-webview://fixture',
      asWebviewUri: (uri) => `vscode-resource:${uri.fsPath}`,
    };
    // Exercise provider-generated markup; only VS Code's resource URLs and CSP wrapper are adapted for standalone Chromium.
    const productionHtml = provider.html(webview)
      .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, '')
      .replace(/<link rel="stylesheet"[^>]*>/i, '')
      .replace(/<script nonce="[^"]*" src="[^"]*"><\/script>/i, '');
    await page.setContent(productionHtml);
    await page.addStyleTag({ path: path.join(__dirname, '../media/multiplexer.css') });
    if (process.env.MUX_SCREENSHOT_DIR) await page.addStyleTag({ content: ':root{color-scheme:dark;--vscode-editor-background:#1e1e1e;--vscode-sideBar-background:#252526;--vscode-foreground:#d4d4d4;--vscode-descriptionForeground:#9d9d9d;--vscode-panel-border:#454545;--vscode-focusBorder:#007fd4;--vscode-button-background:#0e639c;--vscode-button-foreground:#fff;--vscode-button-hoverBackground:#1177bb;--vscode-button-secondaryBackground:#3a3d41;--vscode-button-secondaryForeground:#ddd;--vscode-input-background:#3c3c3c;--vscode-input-foreground:#f0f0f0;--vscode-input-border:#666;--vscode-badge-background:#4d4d4d;--vscode-badge-foreground:#fff;--vscode-textLink-foreground:#4daafc;--vscode-editorWarning-foreground:#cca700;--vscode-errorForeground:#f48771;--vscode-testing-iconPassed:#73c991}body{font-family:Arial,sans-serif}' });
    await page.evaluate(() => {
      window.__posted = [];
      window.confirm = () => true;
      window.__savedState = undefined;
      window.acquireVsCodeApi = () => ({
        postMessage: (message) => window.__posted.push(message),
        getState: () => window.__savedState,
        setState: (value) => { window.__savedState = value; },
      });
    });
    await page.addScriptTag({ path: path.join(__dirname, '../media/multiplexer.js') });
    assert.equal((await page.evaluate(() => window.__posted[0]?.command)), 'ready');
    assert.deepEqual(await page.locator('header .actions').evaluate(node => [...node.children].slice(2, 5).map(child => child.id || (child.matches('details') ? 'more-tools' : ''))), ['new-session', 'open-chat', 'more-tools'], 'Start sits between new session and More tools');
    await page.locator('#open-chat').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'openChat');
    assert.deepEqual(await page.locator('.multiplexer-tabs [role="tab"]').allTextContents(), ['Board', 'Fleet', 'Attention needed', 'Info', 'Projects', 'Global task config', 'Quick task', 'Plan a team', 'Review task hunks']);
    assert.equal(await page.locator('#fleet').isVisible(), false, 'Fleet has a separate tab and is not mixed into the Board');
    assert.equal(await page.locator('#setup-wizard').isVisible(), false);
    await page.locator('#open-team-planner').click();
    assert.equal(await page.locator('#team-planner').isVisible(), true);
    assert.equal(await page.locator('#fleet').isVisible(), false);
    assert.equal(await page.locator('main').isVisible(), false);
    await page.locator('#guided-setup').click();
    assert.equal(await page.locator('#setup-wizard').isVisible(), true, JSON.stringify(await page.evaluate(() => ({ hidden: document.querySelector('#setup-wizard').hidden, mainHidden: document.querySelector('main').hidden, parent: document.querySelector('#setup-wizard').parentElement?.tagName }))));
    assert.equal(await page.locator('#team-planner').isVisible(), false);
    await page.locator('#tab-board').click();
    assert.equal(await page.locator('#fleet').isVisible(), false);
    assert.equal(await page.locator('#setup-wizard').isVisible(), false);
    await page.locator('.header-more-tools > summary').click();
    await page.locator('#import-flow').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'importFlowBoard');
    await page.locator('#export-flow').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'exportFlowBoard');
    await page.locator('#import-muxix').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'importMuxixBoard');
    await page.locator('#export-muxix').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'exportMuxixBoard');
    await page.locator('.header-more-tools > summary').click();
    await page.locator('#review-diffs').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1)?.command)), 'reviewTaskDiffs');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'diffReview', entries: [{ taskTitle: 'Task A', files: [{ path: 'src/a.js', hunks: [{ id: 'mux_a:0:0', header: '@@ -1 +1 @@', lines: ['@@ -1 +1 @@', '-old', '+new'] }] }] }] } })));
    assert.equal(await page.locator('#diff-review').isVisible(), true);
    assert.equal(await page.locator('#fleet').isVisible(), false);
    assert.equal(await page.locator('.diff-hunk').count(), 1);
    await page.locator('.diff-hunk input').check();
    assert.equal(await page.locator('#adopt-hunks').isEnabled(), true);
    await page.locator('#adopt-hunks').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'adoptDiffHunks', selection: ['mux_a:0:0'] });
    await page.locator('#tab-board').click();
    assert.equal(await page.locator('#diff-review').isVisible(), false);
    assert.equal(await page.locator('#fleet').isVisible(), false);
    await page.locator('#global-task-config').click();
    assert.equal(await page.locator('#global-task-config-panel').isVisible(), true);
    assert.equal(await page.locator('.global-task-config .task-template-library').isVisible(), true, 'global task templates have a dedicated configuration tab');
    assert.equal(await page.locator('.global-task-execution #parallel-cli').count(), 1);
    await page.locator('#tab-board').click();
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: {
      kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true,
      workspaces: [{ name: 'Project A', root: '/project-a' }, { name: 'Project B', root: '/project-b' }],
      providers: [{ id: 'relay', label: 'Suite relay' }],
      agents: [{ id: 'reviewer', name: 'Reviewer' }], skills: [{ id: 'audit', name: 'audit', description: 'Read only guidance' }], multiAgentRoles: [{ id: 'reviewer', title: 'Reviewer role', enabled: true }, { id: 'tester', title: 'Test role', enabled: true }, { id: 'judge', title: 'Disabled judge', enabled: false }],
      toolChoices: [{ name: 'read_file', description: 'Read project files' }, { name: 'run_command', description: 'Run an approved command' }],
      taskTemplates: [{ id: 'mux_template_security', name: 'Security review', title: 'Review API security', goal: 'Inspect authentication boundaries.', agentId: 'reviewer', priority: 'high', labels: ['security'], dueDate: '', providerId: 'relay', modelId: 'security-model', mode: 'build', skillNames: ['audit'], sharedSkillRefs: [], toolNames: ['read_file'], edits: false, commands: true, multiAgent: true, multiAgentRoles: ['reviewer'], verificationCommands: [{ name: 'policy tests', command: 'npm', args: ['test'], cwd: '.', timeout: 5000 }], maxRunSeconds: 120, resumeOnRateLimit: false, reviewRequired: true }],
      fleet: [
        { id: 'mux_attention', title: 'Needs approval', status: 'failed', workspace: 'Project B', workspaceRoot: '/project-b', lastMessage: 'Provider needs attention', hasSession: true, updatedAt: 20 },
        { id: 'mux_question', title: 'Needs answer', status: 'paused', pendingQuestion: 'Which module should I inspect?', workspace: 'Project C', workspaceRoot: '/project-c', hasSession: true, updatedAt: 15 },
        { id: 'mux_review', title: 'Review API', status: 'completed', workspace: 'Project A', workspaceRoot: '/project-a', lastMessage: 'Ready to review', hasSession: true, updatedAt: 10 },
      ],
      tasks: [{ id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'queued', dependsOn: [], edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], reviewRequired: true, maxRunSeconds: 30, sessionId: '', outputTail: 'Restored CLI output', lastMessage: '' }],
    } })));
    assert.equal(await page.locator('.task-card').count(), 1, errors.join(' | '));
    await page.locator('.header-more-tools > summary').click();
    await page.locator('#remove-all-tasks').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'removeAllTasks', expectedTaskIds: ['mux_1'] });
    await page.locator('.header-more-tools > summary').click();
    assert.equal(await page.locator('#workspace-picker option').first().textContent(), '<default>');
    if (process.env.MUX_SCREENSHOT_DIR) {
      const out = name => path.join(process.env.MUX_SCREENSHOT_DIR, name);
      await page.setViewportSize({ width: 1800, height: 1000 });
      await page.locator('#tab-fleet').click(); await page.locator('[data-fleet-filter="all"]').click();
      await page.screenshot({ path: out('agent-multiplexer-fleet.png'), fullPage: true });
      await page.locator('#tab-attention').click();
      await page.screenshot({ path: out('agent-multiplexer-attention.png'), fullPage: true });
      await page.locator('#tab-fleet').click(); await page.locator('[data-fleet-filter="attention"]').click();
      const boardScreenshotTasks = [
        ['shot_draft', 'Define migration scope', 'List the modules and interfaces included in the migration.', 'draft'],
        ['shot_queued', 'Inspect compatibility', 'Check current API usage and identify compatibility constraints.', 'queued'],
        ['shot_running', 'Implement adapter', 'Build the compatibility adapter and keep the public API stable.', 'running'],
        ['shot_review', 'Review test results', 'Inspect the saved implementation result before downstream work starts.', 'review'],
        ['shot_failed', 'Resolve provider issue', 'Inspect the failed attempt and decide whether to resume it.', 'failed'],
        ['shot_done', 'Document the rollout', 'Write down release and migration steps.', 'completed'],
      ].map(([id, title, goal, status], index) => ({ id, title, goal, status, priority: index === 4 ? 'high' : 'normal', agentId: index % 2 ? 'reviewer' : '', providerId: 'default', executor: 'builtin', edits: status === 'running', commands: false, dependsOn: [], skillNames: [], toolNames: null, updatedAt: 1000 - index }));
      await page.evaluate(tasks => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Atlas', workspaceRoot: '/atlas', hasWorkspace: true, tasks } })), boardScreenshotTasks);
      await page.locator('#tab-board').click(); await page.locator('#kanban-view-button').click();
      await page.screenshot({ path: out('agent-multiplexer-board.png'), fullPage: true });
      await page.setViewportSize({ width: 1100, height: 900 });
      await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, workspaces: [{ name: 'Project A', root: '/project-a' }, { name: 'Project B', root: '/project-b' }], providers: [{ id: 'relay', label: 'Suite relay' }], agents: [{ id: 'reviewer', name: 'Reviewer' }], skills: [{ id: 'audit', name: 'audit', description: 'Read only guidance' }], multiAgentRoles: [{ id: 'reviewer', title: 'Reviewer role', enabled: true }, { id: 'tester', title: 'Test role', enabled: true }, { id: 'judge', title: 'Disabled judge', enabled: false }], fleet: [
        { id: 'mux_attention', title: 'Needs approval', status: 'failed', workspace: 'Project B', workspaceRoot: '/project-b', lastMessage: 'Provider needs attention', hasSession: true, updatedAt: 20 },
        { id: 'mux_question', title: 'Needs answer', status: 'paused', pendingQuestion: 'Which module should I inspect?', workspace: 'Project C', workspaceRoot: '/project-c', hasSession: true, updatedAt: 15 },
        { id: 'mux_review', title: 'Review API', status: 'completed', workspace: 'Project A', workspaceRoot: '/project-a', lastMessage: 'Ready to review', hasSession: true, updatedAt: 10 },
      ], tasks: [{ id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'queued', dependsOn: [], edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], reviewRequired: true, maxRunSeconds: 30, sessionId: '', lastMessage: '' }] } })));
    }
    await page.locator('#global-task-config').click();
    await page.locator('#task-template').selectOption('mux_template_security');
    assert.equal(await page.locator('#edit-task-template').isEnabled(), true, 'saved global templates can be opened in the detailed editor');
    await page.locator('#edit-task-template').click();
    assert.equal(await page.locator('#task-config-dialog').isVisible(), true);
    assert.equal(await page.locator('.global-template-editor-banner').isVisible(), true);
    assert.equal(await page.locator('#queue-task').isVisible(), false, 'editing a reusable template cannot queue a task');
    await page.locator('#task-advanced-meta > summary').click();
    await page.locator('#template-edit-name').fill('Security and API review');
    await page.locator('#title').fill('Review API security controls');
    await page.locator('#goal').fill('Check authorization behavior and its regressions.');
    await page.locator('#model').fill('security-model-v2');
    await page.locator('#edits').uncheck();
    await page.locator('#verification-commands').fill(JSON.stringify([{ name: 'security tests', command: 'npm', args: ['run', 'test:security'], cwd: '.', timeout: 8000 }]));
    assert.equal(await page.locator('#template-edit-name').inputValue(), 'Security and API review');
    await page.locator('#save-task').click();
    const updatedTemplate = await page.evaluate(() => window.__posted.at(-1));
    assert.equal(updatedTemplate.command, 'updateTaskTemplate'); assert.equal(updatedTemplate.id, 'mux_template_security');
    assert.equal(updatedTemplate.name, 'Security and API review'); assert.equal(updatedTemplate.task.title, 'Review API security controls');
    assert.equal(updatedTemplate.task.modelId, 'security-model-v2'); assert.equal(updatedTemplate.task.edits, false);
    assert.equal(updatedTemplate.task.commands, true); assert.equal(updatedTemplate.task.maxRunSeconds, 120);
    assert.deepEqual(updatedTemplate.task.verificationCommands, [{ name: 'security tests', command: 'npm', args: ['run', 'test:security'], cwd: '.', timeout: 8000 }]);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'globalTaskTemplateSaved', id: 'mux_template_security', name: 'Security and API review' } })));
    assert.equal(await page.locator('#task-config-dialog').evaluate(node => node.open), false);
    await page.locator('#tab-fleet').click();
    assert.equal(await page.locator('#fleet').isVisible(), true, 'Fleet has its own full-page tab');
    assert.equal(await page.locator('#fleet').getAttribute('aria-labelledby'), 'tab-fleet');
    assert.equal(await page.locator('main').isVisible(), false, 'Fleet is separate from project-board content');
    assert.equal(await page.locator('.fleet-card').count(), 2, 'Fleet filter defaults to actionable work');
    await page.locator('#tab-attention').click();
    assert.equal(await page.locator('#fleet-title').innerText(), 'Attention needed');
    assert.equal(await page.locator('#fleet').getAttribute('aria-labelledby'), 'tab-attention');
    assert.equal(await page.locator('.fleet-card').count(), 2, 'Attention needed shows every task needing user action');
    assert.equal(await page.locator('#fleet-filters').isVisible(), false, 'Attention needed is an unfiltered action inbox');
    const manyAttention = Array.from({ length: 125 }, (_, index) => ({ id: `attention_item_${index}`, title: `Needs input ${index + 1}`, status: 'failed', workspace: `Project ${index % 4 + 1}`, workspaceRoot: `/attention-project-${index % 4 + 1}`, updatedAt: 1000 - index }));
    await page.evaluate((fleet) => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, fleet, tasks: [] } })), manyAttention);
    assert.equal(await page.locator('.fleet-card').count(), 125, 'the Attention needed tab has no client-side task cutoff');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, fleet: [
      { id: 'mux_attention', title: 'Needs approval', status: 'failed', workspace: 'Project B', workspaceRoot: '/project-b', lastMessage: 'Provider needs attention', hasSession: true, updatedAt: 20 },
      { id: 'mux_question', title: 'Needs answer', status: 'paused', pendingQuestion: 'Which module should I inspect?', workspace: 'Project C', workspaceRoot: '/project-c', hasSession: true, updatedAt: 15 },
      { id: 'mux_review', title: 'Review API', status: 'completed', workspace: 'Project A', workspaceRoot: '/project-a', lastMessage: 'Ready to review', hasSession: true, updatedAt: 10 },
    ], tasks: [{ id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'queued', dependsOn: [], edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], reviewRequired: true, maxRunSeconds: 30, sessionId: '', lastMessage: '' }] } })));
    await page.locator('#tab-board').click();
    const manyDrafts = Array.from({ length: 36 }, (_, index) => ({ id: `board_visible_${index}`, title: `Visible board task ${index + 1}`, goal: 'Confirm every task stays reachable in its lane.', status: 'draft', dependsOn: [], skillNames: [] }));
    await page.evaluate((tasks) => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks } })), manyDrafts);
    assert.equal(await page.locator('.kanban-task').count(), 36, 'the board renders all tasks without a hidden per-lane cutoff');
    assert.equal(await page.locator('#kanban-result-count').innerText(), '36 tasks');
    assert.equal(await page.locator('.kanban-column[aria-label="Backlog lane"]').evaluate(node => getComputedStyle(node).maxHeight), 'none');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, agents: [{ id: 'reviewer', name: 'Reviewer' }], tasks: [{ id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'queued', dependsOn: [], edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], reviewRequired: true, maxRunSeconds: 30, sessionId: '', outputTail: 'Restored CLI output', lastMessage: '' }] } })));
    await page.locator('#tab-info').click();
    assert.equal(await page.locator('#workspace-info-panel').isVisible(), true);
    assert.match(await page.locator('.workspace-info-card').first().innerText(), /Project A[\s\S]*Tasks 1[\s\S]*completed 1/);
    await page.locator('#toggle-fullscreen').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'toggleFullscreen', enabled: true });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'fullscreenChanged', enabled: true } })));
    assert.equal(await page.locator('#toggle-fullscreen').textContent(), 'Exit full screen');
    await page.locator('#toggle-fullscreen').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'toggleFullscreen', enabled: false });
    await page.locator('#tab-board').click();
    await page.locator('#workspace-projects').click();
    assert.equal(await page.locator('#workspace-projects-panel').isVisible(), true);
    assert.equal(await page.locator('.workspace-project-card').count(), 2);
    assert.match(await page.locator('.workspace-project-card').first().locator('h3').textContent(), /^<default>/);
    assert.equal(await page.locator('.workspace-project-card').first().getByRole('button', { name: 'Current project' }).isDisabled(), true);
    assert.equal(await page.locator('#add-workspace-project').isEnabled(), true);
    await page.locator('#add-workspace-project').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1))).command, 'addWorkspaceProject');
    await page.locator('.workspace-project-card').nth(1).getByRole('button', { name: 'Remove from workspace' }).click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1))).command, 'removeWorkspaceProject');
    await page.locator('#tab-board').click();
    assert.equal(await page.locator('#kanban-first-run').isHidden(), true, 'queued work dismisses the first-use guide');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, agents: [{ id: 'reviewer', name: 'Reviewer' }], multiAgentRoles: [{ id: 'reviewer', title: 'Reviewer role', enabled: true }, { id: 'tester', title: 'Test role', enabled: true }, { id: 'judge', title: 'Disabled judge', enabled: false }], tasks: [{ id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'draft', dependsOn: [], edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], reviewRequired: true, maxRunSeconds: 30, sessionId: '', outputTail: 'Restored CLI output', lastMessage: '' }] } })));
    assert.equal(await page.locator('#kanban-first-run').isVisible(), true, 'draft-only boards keep the short save, queue and approve guide visible');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, agents: [{ id: 'reviewer', name: 'Reviewer' }], multiAgentRoles: [{ id: 'reviewer', title: 'Reviewer role', enabled: true }, { id: 'tester', title: 'Test role', enabled: true }, { id: 'judge', title: 'Disabled judge', enabled: false }], tasks: [{ id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'queued', dependsOn: [], edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], reviewRequired: true, maxRunSeconds: 30, sessionId: '', outputTail: 'Restored CLI output', lastMessage: '' }] } })));
    assert.equal(await page.locator('#task-graph svg').count(), 1, 'task board should render its visual graph');
    assert.match(await page.locator('.task-node[data-task-id="mux_1"] .task-node-runtime').textContent(), /Built-in · read-only · no commands · multi-agent/);
    assert.match(await page.locator('.task-node[data-task-id="mux_1"] .task-node-config').textContent(), /Suite relay · 0 skills/);
    assert.match(await page.locator('.task-node[data-task-id="mux_1"]').getAttribute('aria-label'), /agent reviewer.*Model Suite relay \(relay\)/s);
    await page.locator('#kanban-view-button').click();
    assert.equal(await page.locator('.kanban-task-config').textContent(), '✎', 'Kanban task editor uses a pen icon');
    assert.equal(await page.locator('.kanban-task-delete').count(), 1, 'Kanban task deletion is available at the card top');
    const partyRow = page.locator('.kanban-task[data-task-id="mux_1"] .kanban-task-owner');
    assert.equal(await partyRow.locator('.party-avatar-agent').count(), 1, 'the assigned agent has a stable avatar in the card ownership strip');
    assert.equal(await partyRow.locator('.party-avatar-delegate').count(), 1, 'selected delegated roles are visible beside the owner');
    assert.equal(await partyRow.locator('.party-avatar-human').count(), 1, 'the human review gate is visible in the card party');
    assert.equal(await page.locator('#kanban-first-run').isHidden(), true, 'the onboarding guide gets out of the way when work is queued or complete');
    assert.match(await partyRow.getAttribute('aria-label'), /Task party: Agent · Reviewer, delegated agents, human review gate/);
    assert.equal(await partyRow.evaluate((node) => node.previousElementSibling?.classList.contains('kanban-task-head')), true, 'the party strip appears immediately after the card title');
    await page.setViewportSize({ width: 390, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'the owner/delegate/reviewer strip fits the mobile webview without page overflow');
    assert.ok(await partyRow.evaluate((node) => node.getBoundingClientRect().width <= node.parentElement.getBoundingClientRect().width), 'party identity stays within the card width on mobile');
    await page.setViewportSize({ width: 1100, height: 900 });
    assert.match(await page.locator('.task-live-output pre').evaluate((node) => node.textContent), /Restored CLI output/, 'saved CLI output is restored from the task board');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'cliOutput', id: 'mux_1', event: { text: 'x'.repeat(15000) } } })));
    await page.waitForFunction(() => document.querySelector('.task-live-output pre')?.textContent.length === 12000);
    const liveOutput = page.locator('.task-card[data-task-id="mux_1"] .task-live-output');
    assert.equal(await liveOutput.evaluate((panel) => panel.open), true, 'first CLI output opens its task-local view');
    assert.equal(await liveOutput.locator('pre').evaluate((node) => node.textContent.length), 12000, 'the task-local terminal tail remains bounded');
    assert.match(await liveOutput.locator('summary').innerText(), /12[,.]000 character tail · saved with task/);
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
    await page.locator('#tab-fleet').click();
    assert.equal(await page.locator('[data-fleet-filter=attention]').getAttribute('aria-pressed'), 'true', 'fresh Fleet sessions open on Needs you');
    await page.locator('[data-fleet-filter=all]').click();
    assert.equal(await page.locator('.fleet-card').count(), 3);
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'fleetProgress', item: { id: 'mux_review', title: 'Review API', status: 'completed', lastMessage: 'Step 4: run npm test', updatedAt: 30, hasSession: true, workspace: 'Project A', workspaceRoot: '/project-a' } } })));
    assert.match(await page.locator('.fleet-card').allInnerTexts().then(text => text.join('\n')), /Step 4: run npm test/);
    await page.locator('#tab-board').click();
    await page.locator('.kanban-task-config').click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1))).command, 'editTask');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'editTask', task: { id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', status: 'queued', agentId: 'reviewer', providerId: 'relay', modelId: '', mode: 'build', executor: 'builtin', edits: false, commands: false, skillNames: [], toolNames: [], multiAgent: true, multiAgentRoles: ['reviewer'], reviewRequired: true, maxRunSeconds: 30, dependsOn: [] } } })));
    assert.equal(await page.locator('#task-config-dialog').evaluate(node => node.open), true, 'task configuration opens after the host returns the selected task');
    await page.locator('#title').fill('Unsaved title survives discovery');
    await page.locator('#goal').fill('Unsaved goal survives discovery');
    await page.locator('#task-advanced-meta').evaluate(node => { node.open = true; });
    for (const selector of ['#task-skills-config', '#task-permissions-config']) {
      const disclosure = page.locator(selector);
      if (!(await disclosure.evaluate((node) => node.open))) await disclosure.locator('> summary').click();
    }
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
    assert.equal(await page.getByLabel('Relay profile for this task').inputValue(), 'relay');
    await page.getByRole('button', { name: 'Close task configuration' }).click();
    assert.equal(await page.locator('#task-config-dialog').evaluate(node => node.open), false);
    await page.locator('#tab-fleet').click();
    await page.locator('[data-fleet-filter="attention"]').click();
    assert.equal(await page.locator('.fleet-card').count(), 2, 'Needs you filter should isolate blocked work');
    await page.locator('.fleet-card').filter({hasText: 'Needs approval'}).getByRole('button', {name: /Inspect failed run for Needs approval/}).click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'openFleetTask', id: 'mux_attention', workspaceRoot: '/project-b', focusTaskCard: false, focusDueDate: false, focusReviewResult: false });
    const questionCard = page.locator('.fleet-card').filter({hasText: 'Needs answer'});
    assert.match(await questionCard.innerText(), /Agent asks: Which module should I inspect\?/);
    await questionCard.getByRole('button', {name: /Answer question for Needs answer in Project C/}).click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'answerFleetTask', id: 'mux_question', workspaceRoot: '/project-c' });
    await page.locator('.fleet-card').filter({ hasText: 'Needs answer' }).getByRole('button', { name: /Defer Needs answer/ }).click();
    assert.equal(await page.locator('.fleet-card').count(), 1, 'deferring removes the item from the Fleet Needs you filter');
    await page.locator('#tab-attention').click();
    assert.equal(await page.locator('.fleet-card').count(), 2, 'Attention needed still includes deferred tasks that require a decision');
    await page.locator('#tab-fleet').click();
    await page.locator('[data-fleet-filter="all"]').click();
    await page.locator('#tab-board').click();
    const boardCard = page.locator('.kanban-task[data-task-id="mux_1"]');
    await boardCard.focus();
    await boardCard.press('Enter');
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'editTask', id: 'mux_1' });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'editTask', task: { id: 'mux_1', title: 'Review API', goal: 'Inspect the API change', agentId: 'reviewer', providerId: 'relay', skillNames: [], status: 'queued', dependsOn: [], edits: false, commands: false, multiAgent: true, multiAgentRoles: ['reviewer'], maxRunSeconds: 30, sessionId: '', outputTail: 'Restored CLI output', lastMessage: '' } } })));
    await page.locator('#task-advanced-meta').evaluate(node => { node.open = true; });
    const verification = [{ name: 'unit', command: 'npm', args: ['test'], cwd: '.', timeout: 5000 }];
    assert.equal(await page.locator('#save-task').textContent(), 'Save task', 'existing task edits have a save action distinct from creating a draft');
    await page.locator('#edits').check(); await page.locator('#commands').check();
    await page.locator('#verification-commands').fill(JSON.stringify(verification));
    await page.locator('#save-task').click();
    const savedPermissions = (await page.evaluate(() => window.__posted.at(-1))).task;
    assert.equal(savedPermissions.edits, true); assert.equal(savedPermissions.commands, true);
    assert.deepEqual(savedPermissions.verificationCommands, verification);
    await page.locator('#edits').uncheck(); await page.locator('#commands').uncheck(); await page.locator('#save-task').click();
    const disabledPermissions = (await page.evaluate(() => window.__posted.at(-1))).task;
    assert.equal(disabledPermissions.edits, false); assert.equal(disabledPermissions.commands, false);
    if (!(await page.locator('#task-skills-config').evaluate((node) => node.open))) await page.locator('#task-skills-config > summary').click();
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
    await page.locator('#task-advanced-meta').evaluate(node => { node.open = true; });
    await page.locator('#issue-key').fill('TEAM-42');
    await page.getByRole('checkbox', { name: 'Test role' }).check();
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
    await page.getByRole('button', { name: 'Close task configuration' }).click();
    await page.setViewportSize({ width: 390, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.locator('#workspace-picker').selectOption('/project-b');
    assert.equal((await page.evaluate(() => window.__posted.at(-1))).command, 'selectWorkspace');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: ['one', 'two'].map((id) => ({ id, title: id, goal: 'Run', executor: 'cli', status: 'queued', dependsOn: [], skillNames: [], sessionId: '', ...(id === 'one' ? { usage: { calls: 2, failures: 1, retries: 1, elapsedMs: 1250, fields: { inputTokens: { tokens: 100, reports: 1 }, outputTokens: { tokens: 20, reports: 1 }, totalTokens: { tokens: 120, reports: 1 }, cachedInputTokens: { tokens: 0, reports: 0 }, reasoningTokens: { tokens: 0, reports: 0 } } } } : {}) })) } })));
    assert.match(await page.locator('#tasks').innerText(), /2 model attempts · 1 failed · 1 retries · 120 tokens · 1\.3 s/);
    await page.locator('#global-task-config').click();
    await page.locator('#parallel-cli').check();
    await page.locator('#tab-board').click();
    await page.locator('#run-queue').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'runQueue', parallelCli: true, parallelBuiltin: false, parallelCliLimit: 8 });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'taskFiles', id: 'one', title: 'Review task', files: [{ path: 'src/main.js', size: 12 }], truncated: false } })));
    assert.equal(await page.locator('#task-files').isVisible(), true);
    await page.locator('#task-file-list button').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'openTaskFile', id: 'one', path: 'src/main.js' });
    await page.locator('#close-task-files').click(); assert.equal(await page.locator('#task-files').isVisible(), false);
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'flow_source', title: 'Inspect source', goal: 'Inspect', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
      { id: 'flow_target', title: 'Review result', goal: 'Review', executor: 'builtin', status: 'queued', skillNames: [], dependsOn: [] },
    ] } })));
    await page.locator('#flow-view-button').click();
    await page.locator('.task-node[data-task-id="flow_source"] .task-node-edit').click();
    assert.equal(await page.locator('#title').inputValue(), 'Inspect source', 'flow node exposes a direct Edit control');
    await page.getByRole('button', { name: 'Close task configuration' }).click();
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
    const dependentCard = page.locator('.task-card').filter({ has: page.locator('.task-title[aria-label="Edit Review result"]') });
    assert.equal(await dependentCard.getByRole('button', { name: 'Run' }).isDisabled(), true, 'a dependent task cannot run while its prerequisite failed');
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
    assert.equal(await dependentCard.getByRole('button', { name: 'Run' }).isEnabled(), true, 'completion makes the dependent task runnable');
    await dependentCard.getByRole('button', { name: 'Run' }).click();
    assert.equal((await page.evaluate(() => window.__posted.at(-1))).command, 'runTask', 'the enabled per-task Run button dispatches its host action');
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
    await page.locator('.task-node[data-task-id="flow_source_two"] .task-port-output').focus(); await page.keyboard.press('Enter');
    await page.locator('.task-node[data-task-id="flow_target"] .task-port-input').focus(); await page.keyboard.press('Enter');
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
    await page.locator('.task-node[data-task-id="flow_target"]').focus(); await page.keyboard.down('Shift'); await page.keyboard.press('Enter'); await page.keyboard.up('Shift');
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
    if (await page.locator('#task-config-dialog').evaluate(node => node.open)) await page.getByRole('button', { name: 'Close task configuration' }).click();
    await page.locator('.task-node[data-task-id="flow_source_two"]').click({ modifiers: ['Shift'] });
    await page.locator('.task-node[data-task-id="flow_target"]').focus(); await page.keyboard.down('Shift'); await page.keyboard.press('Enter'); await page.keyboard.up('Shift');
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
    assert.equal(await page.locator('#flow-view > .graph-config').count(), 0, 'task configuration is removed from the inline Flow canvas');
    assert.equal(await page.locator('#graph-config-dialog').evaluate(node => node.open), false);
    await page.locator('#graph-config-open').click();
    assert.equal(await page.locator('#graph-config-dialog').evaluate(node => node.open), true, 'Flow configuration opens in a dialog for the selected tasks');
    await page.locator('#graph-agent').selectOption('reviewer'); await page.locator('#graph-provider').selectOption('relay');
    await page.locator('#graph-apply-model').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'applyTaskConfiguration', ids: ['copy_source', 'copy_source_two', 'copy_target'], patch: { agentId: 'reviewer', providerId: 'relay', modelId: '' }, requestId: 'graph-config-1' });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'taskConfigurationSettled', requestId: 'graph-config-1' } })));
    await page.locator('#graph-skills').selectOption('audit'); await page.locator('#graph-apply-skills').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)).then((message) => message.patch), { skillNames: ['audit'] });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'taskConfigurationSettled', requestId: 'graph-config-2' } })));
    await page.locator('#graph-tools-restricted').check();
    await page.locator('#graph-tools').selectOption('read_file'); await page.locator('#graph-apply-tools').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)).then((message) => message.patch), { toolNames: ['read_file'] });
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'taskConfigurationSettled', requestId: 'graph-config-3' } })));
    await page.getByRole('button', { name: 'Close selected task configuration' }).click();
    assert.equal(await page.locator('#graph-config-dialog').evaluate(node => node.open), false);
    assert.equal(await page.locator('#graph-minimap').count(), 0, 'workflow editor has no minimap');
    await page.locator('.task-node[data-task-id="flow_source"]').click();
    await page.locator('#task-advanced-meta').evaluate(node => { node.open = true; });
    await page.locator('#tool-restrict').check();
    await page.locator('#tool-names').selectOption('read_file');
    await page.locator('#save-task').click();
    assert.deepEqual((await page.evaluate(() => window.__posted.at(-1))).task.toolNames, ['read_file']);
    await page.getByRole('button', { name: 'Close task configuration' }).click();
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
    assert.equal(graphWrites.minimapEdges, 0, 'workflow editor no longer renders minimap connectors');
    assert.equal(graphWrites.minimapNodes, 0, 'workflow editor no longer renders minimap markers');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'handoff_recipient', title: 'Review implementation', goal: 'Review', executor: 'builtin', status: 'queued', dependsOn: [], skillNames: [], messages: [{ id: 'msg_1', senderTaskId: 'handoff_sender', senderTitle: 'Planner', text: 'Check the edge cases.', status: 'pending', createdAt: Date.now() }] },
    ] } })));
    await page.getByRole('button', { name: 'Accept and run task' }).click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'acceptAndRunTaskMessage', id: 'handoff_recipient', messageId: 'msg_1' });
    const savedToolTask = { id: 'saved_browser_task', title: 'Saved browser task', goal: 'Inspect the page', executor: 'builtin', status: 'queued', dependsOn: [], skillNames: [], toolNames: ['browser_navigate'] };
    await page.evaluate((task) => {
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [task], toolChoices: [] } }));
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'editTask', task } }));
    }, savedToolTask);
    assert.equal(await page.locator('#tool-names option').count(), 1, 'saved tools remain visible when the live catalog has not been loaded');
    assert.match(await page.locator('#tool-names option').first().textContent(), /Saved: browser_navigate/);
    assert.equal(await page.locator('#tool-names').isDisabled(), true, 'saved unknown tool choices cannot be changed until rediscovery');
    await page.locator('#run-task').click();
    assert.deepEqual((await page.evaluate(() => window.__posted.at(-1))).task.toolNames, ['browser_navigate'], 're-running a saved task preserves its browser tool allowlist');
    await page.getByRole('button', { name: 'Close task configuration' }).click();
    await page.locator('#kanban-view-button').click();
    await page.locator('.kanban-column[aria-label="Backlog lane"] .kanban-lane-toggle').click();
    await page.locator('#kanban-filter').selectOption('attention');
    await page.locator('#guided-setup').click();
    await page.locator('#quick-goal').fill('Prepare the team handoff with a concise implementation summary.');
    await page.locator('#quick-title').fill('Prepare implementation handoff');
    await page.locator('#wizard-save').click();
    assert.deepEqual(await page.evaluate(() => window.__posted.at(-1)), { command: 'createQuickTask', title: 'Prepare implementation handoff', goal: 'Prepare the team handoff with a concise implementation summary.', agentId: '' });
    await page.evaluate((task) => {
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
        { id: 'saved_browser_task', title: 'Saved browser task', goal: 'Inspect the page', executor: 'builtin', status: 'queued', dependsOn: [], skillNames: [], toolNames: ['browser_navigate'] },
        task,
      ] } }));
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'quickTaskSaved', id: task.id, title: task.title } }));
    }, { id: 'mux_quick_created', title: 'Prepare implementation handoff', goal: 'Prepare the team handoff with a concise implementation summary.', status: 'draft', dependsOn: [], skillNames: [] });
    assert.equal(await page.locator('#kanban-filter').inputValue(), 'all', 'saving reveals a draft hidden by the current Kanban filter');
    assert.equal(await page.locator('.kanban-column[aria-label="Backlog lane"]').getAttribute('class').then(value => value.includes('is-collapsed')), false, 'saving expands the draft lane when it was collapsed');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.taskId), 'mux_quick_created', 'saving returns keyboard focus to the new draft card');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, agents: [{ id: 'planner', name: 'Planner' }, { id: 'reviewer', name: 'Reviewer' }], tasks: [
      { id: 'mux_planner_task', title: 'Planner task', goal: 'Visible under agent filter', agentId: 'planner', status: 'draft', dependsOn: [], skillNames: [] },
      { id: 'mux_reviewer_task', title: 'Reviewer task', goal: 'Hidden by agent filter', agentId: 'reviewer', status: 'draft', dependsOn: [], skillNames: [] },
    ] } })));
    await page.locator('.kanban-advanced-filters').evaluate(node => { node.open = true; });
    await page.locator('#kanban-agent-filter').selectOption('planner');
    assert.deepEqual(await page.locator('.kanban-column[data-lane-key="lost"] .kanban-task').evaluateAll(nodes => nodes.map(node => node.dataset.taskId)), ['mux_reviewer_task'], 'tasks excluded by active filters remain visible in Lost tasks');
    assert.match(await page.locator('#kanban-result-count').textContent(), /1 match filters · 2 total · 1 in Lost tasks/);
    const postedBeforeReactivate = await page.evaluate(() => window.__posted.length);
    await page.locator('.kanban-column[data-lane-key="lost"] button[aria-label="Reactivate Reviewer task"]').click();
    assert.equal(await page.evaluate(() => window.__posted.length), postedBeforeReactivate, 'reactivation is a local filter reset, not an agent launch or task mutation');
    assert.equal(await page.locator('#kanban-agent-filter').inputValue(), '', 'reactivating clears the hiding filter');
    assert.equal(await page.locator('.kanban-column[data-lane-key="lost"] .kanban-task').count(), 0, 'reactivated task returns to its lifecycle lane');
    assert.equal(await page.locator('.kanban-column[aria-label="Backlog lane"] .kanban-task').count(), 2);
    assert.equal(await page.locator('.kanban-column[aria-label="Backlog lane"] .kanban-task[data-task-id="mux_reviewer_task"]').getAttribute('data-status'), 'draft');
    await page.locator('#kanban-agent-filter').selectOption('');
    await page.evaluate(() => {
      const filter = document.querySelector('#kanban-agent-filter'); filter.value = 'planner'; filter.dispatchEvent(new Event('change', { bubbles: true }));
      window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project B', workspaceRoot: '/project-b', hasWorkspace: true, agents: [{ id: 'planner', name: 'Planner' }], tasks: [{ id: 'mux_project_b_task', title: 'Project B task', goal: 'No inherited agent filter', agentId: 'planner', status: 'draft', dependsOn: [], skillNames: [] }] } }));
    });
    assert.equal(await page.locator('#kanban-agent-filter').inputValue(), '', 'project changes clear the previous project’s active filter');
    await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { kind: 'multiplexerState', workspace: 'Project A', workspaceRoot: '/project-a', hasWorkspace: true, tasks: [
      { id: 'mux_drag_a', title: 'First draft', goal: 'Drag within backlog', status: 'draft', dependsOn: [], skillNames: [] },
      { id: 'mux_drag_b', title: 'Second draft', goal: 'Drag within backlog', status: 'draft', dependsOn: [], skillNames: [] },
    ] } })));
    await page.locator('#kanban-filter').selectOption('all');
    await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.kanban-column[data-lane-key="backlog"] .kanban-task')];
      const transfer = new DataTransfer();
      const start = new Event('dragstart', { bubbles: true }); Object.defineProperty(start, 'dataTransfer', { value: transfer }); cards[0].dispatchEvent(start);
      const target = cards[1], rect = target.getBoundingClientRect();
      const over = new Event('dragover', { bubbles: true, cancelable: true }); Object.defineProperties(over, { dataTransfer: { value: transfer }, clientY: { value: rect.bottom - 1 } }); target.dispatchEvent(over);
      const drop = new Event('drop', { bubbles: true, cancelable: true }); Object.defineProperties(drop, { dataTransfer: { value: transfer }, clientY: { value: rect.bottom - 1 } }); target.dispatchEvent(drop);
    });
    assert.deepEqual(await page.locator('.kanban-column[data-lane-key="backlog"] .kanban-task').evaluateAll(nodes => nodes.map(node => node.dataset.taskId)), ['mux_drag_b', 'mux_drag_a'], 'dragging reorders cards in a Kanban lane');
    assert.deepEqual(errors, []);
    console.log('PASS multiplexer production webview: provider-generated markup, quick-task save reveals and focuses a draft through active filters and collapsed lanes, Fleet attention default and actions, real progressive disclosures, keyboard task opening and Flow editing, queue and task configuration, graph editing and performance, hunk review, bounded file browser, explicit run boundaries, workspace picker, and 390px layout.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
