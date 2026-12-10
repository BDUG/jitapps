'use strict';
// Optional real installed-VSIX test. Playwright drives a disposable Electron
// window, including real custom approval dialogs; no VS Code API is mocked.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const {spawn, spawnSync} = require('node:child_process');
const {chromium} = require('playwright');
const Provenance = require('../scripts/release-provenance.cjs');

async function waitFor(check, message, timeout = 30000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {const value = await check(); if (value) return value; await new Promise(r => setTimeout(r, 100));}
  throw Error(message);
}
async function panel(page) {
  return waitFor(async () => {
    for (const frame of page.frames()) {
      try {
        if (!(await frame.locator('#goal').count()) || !(await frame.frameElement().then(element => element.isVisible()))) continue;
        const title = await frame.locator('#mode-pill').getAttribute('title');
        const workspace = (await frame.locator('#workspace').textContent() || '').trim();
        if (title && title !== 'Switch to read-only Plan mode' && workspace && workspace !== 'RabbitHole') return frame;
      } catch {}
    }
  }, 'RabbitHole webview did not finish its initial state');
}
async function multiplexerFrame(page) {
  return waitFor(async () => {
    for (const frame of page.frames()) {try {if (await frame.locator('#task-graph').count() && await frame.frameElement().then(element => element.isVisible())) return frame;} catch {}}
  }, 'Agent Multiplexer webview did not open');
}
async function command(page, title) {
  await page.bringToFront();
  const shortcut = page.getByText('Show All Commands', {exact: true});
  if (await shortcut.isVisible().catch(() => false)) await shortcut.click();
  else await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Shift+P' : 'Control+Shift+P');
  const input = page.locator('.quick-input-widget input').first();
  await input.fill('>' + title); await page.keyboard.press('Enter');
}
async function approval(page, accept) {
  const button = page.getByRole('button', {name: accept ? 'Start run' : 'Cancel', exact: true});
  await button.waitFor({state: 'visible'}); await button.click();
}
async function status(frame, expected) {
  try {
    await waitFor(async () => !(await frame.locator('#start').isDisabled()) &&
      (await frame.locator('#status').textContent()).includes(expected), 'run completion controls not ready', 30000);
  } catch {
    const state = await frame.evaluate(() => ({
      status: document.querySelector('#status')?.textContent?.trim(),
      startDisabled: document.querySelector('#start')?.disabled,
      spinnerHidden: document.querySelector('#spinner')?.hidden,
      stopDisabled: document.querySelector('#stop')?.disabled,
      pauseDisabled: document.querySelector('#pause')?.disabled,
    }));
    throw Error(`Run did not finish with status ${expected}; observed ${JSON.stringify(state)}`);
  }
}
async function openDisclosure(frame, selector) {
  const disclosure = frame.locator(selector);
  if (!(await disclosure.evaluate(node => node.open))) await disclosure.locator('summary').first().click();
}
async function openQuickTask(frame) {
  const quickTask = frame.locator('#guided-setup');
  await quickTask.scrollIntoViewIfNeeded();
  await quickTask.click();
  await frame.locator('#quick-title').waitFor({state: 'visible'});
}
async function openTaskEditor(frame, title) {
  const card = frame.locator('.kanban-task').filter({hasText: title});
  await waitFor(() => card.count().then(count => count === 1), `Task card was not rendered: ${title}`);
  await card.getByRole('button', {name: `Edit task configuration for ${title}`, exact: true}).click();
  await openDisclosure(frame, '#task-advanced-meta');
  const agent = frame.locator('#task-config-dialog[open] #agent');
  await agent.scrollIntoViewIfNeeded();
  await agent.waitFor({state: 'visible'});
}

async function closeTaskEditor(frame) {
  const dialog = frame.locator('#task-config-dialog[open]');
  await dialog.getByRole('button', {name: 'Close task configuration'}).click();
  await dialog.waitFor({state: 'hidden'});
}

exports.run = async config => {
  if (!config.executable || !config.cli) throw Error('Set VSCODE_EXECUTABLE (Electron) and VSCODE_CLI (code launcher).');
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'installed-rabbithole-'));
  const workspace = path.join(temporary, 'workspace'), profile = path.join(temporary, 'profile'), extensions = path.join(temporary, 'extensions');
  const checks = []; let calls = 0, browserModelCalls = 0, child, browser, page, server, browserFixtureServer, browserResultObserved = false, browserTaskId = '', processLog = '';
  const script = "require('node:assert/strict').equal(require('./source.js').add(2,3),5)";
  const environment = {...process.env}; delete environment.ELECTRON_RUN_AS_NODE; delete environment.VSCODE_IPC_HOOK_CLI;
  // Keep Electron/Snap configuration and shared storage inside this disposable
  // test root instead of the user's normal home directory.
  environment.HOME = path.join(temporary, 'home');
  environment.XDG_CONFIG_HOME = path.join(environment.HOME, '.config');
  environment.XDG_DATA_HOME = path.join(environment.HOME, '.local', 'share');
  environment.XDG_CACHE_HOME = path.join(environment.HOME, '.cache');
  environment.PLAYWRIGHT_BROWSERS_PATH ||= path.join(os.homedir(), '.cache', 'ms-playwright');
  const record = name => {checks.push({name, passed: true}); console.log('PASS installed VSIX: ' + name);};
  const stopEditor = async () => {
    await browser?.close().catch(() => {}); browser = null;
    if (child && child.exitCode === null && child.signalCode === null) {
      const exit = new Promise(resolve => child.once('exit', resolve)); child.kill('SIGTERM');
      const timer = setTimeout(() => child.kill('SIGKILL'), 5000); await exit; clearTimeout(timer);
    }
  };
  const startEditor = async () => {
    child = spawn(config.executable, ['--new-window', '--no-sandbox', '--disable-gpu', '--skip-welcome', '--skip-release-notes',
      '--disable-workspace-trust', '--disable-updates', '--disable-telemetry', '--remote-debugging-port=0',
      '--user-data-dir=' + profile, '--extensions-dir=' + extensions, workspace], {env: environment, stdio: ['ignore', 'pipe', 'pipe']});
    let socket;
    const capture = data => {processLog = (processLog + data).slice(-20000); const match = String(data).match(/DevTools listening on (ws:\/\/\S+)/); if (match) socket = match[1];};
    child.stdout.on('data', capture); child.stderr.on('data', capture);
    await waitFor(() => socket, 'Editor did not expose its test-only debugging endpoint');
    browser = await chromium.connectOverCDP(socket);
    page = await waitFor(() => browser.contexts()[0]?.pages().find(p => /workbench/.test(p.url())), 'Editor workbench missing');
    await page.waitForLoadState('domcontentloaded');
    await page.locator('.monaco-workbench').waitFor({state: 'visible'});
    await command(page, 'RabbitHole: Open Chat');
    return panel(page);
  };
  let result, source, artifact;
  try {
    source = await Provenance.sourceIdentity();
    artifact = await Provenance.artifactIdentity(config.vsix);
    await fs.mkdir(workspace); await fs.mkdir(environment.HOME, {recursive: true}); await fs.mkdir(path.join(profile, 'User'), {recursive: true});
    await fs.mkdir(path.join(workspace, '.agents', 'skills', 'installed-audit'), {recursive: true});
    await fs.writeFile(path.join(workspace, '.agents', 'skills', 'installed-audit', 'SKILL.md'), '---\nname: installed-audit\ndescription: Installed multiplexer qualification fixture\n---\nRead current files and report observed evidence.\n');
    await fs.writeFile(path.join(workspace, 'source.js'), 'exports.add = (a,b) => a-b;\n');
    await fs.writeFile(path.join(workspace, 'reference.txt'), 'A'.repeat(12000) + 'B'.repeat(12000) + 'C'.repeat(12000));
    server = http.createServer(async (request, response) => {
      try {
        if (request.method === 'GET' && request.url === '/api/health') {
          response.writeHead(200, {'Content-Type': 'application/json'});
          response.end(JSON.stringify({modelProfiles: [{id: 'installed-profile-revision', profileId: 'installed-profile', name: 'Installed fixture', modalities: ['text'], enabled: true}], activeProfileId: 'installed-profile'}));
          return;
        }
        let raw = ''; for await (const chunk of request) raw += chunk;
        const body = JSON.parse(raw), content = body.messages.at(-1).content;
        const r = JSON.parse(typeof content === 'string' ? content : content.find(p => p.type === 'text').text);
        calls++;
        const observed = tool => r.events.filter(e => e.kind === 'observation' && e.value.tool === tool && e.value.ok).at(-1)?.value.result;
        let action = null, state = 'done', question;
        if (r.goal.includes('Plan must reject writes')) action = {tool: 'write_file', args: {path: 'forbidden.txt', content: 'bad'}};
        else if (r.goal.includes('Reference page')) {
          const references = r.events.filter(e => e.kind === 'user').flatMap(e => e.value.attachments || []);
          assert.ok(references.some(f => f.page === 1 && f.content === 'B'.repeat(12000)));
        } else if (r.goal.includes('Repair addition')) {
          if (!observed('read_file')) action = {tool: 'read_file', args: {path: 'source.js'}};
          else if (!observed('replace_text')) action = {tool: 'replace_text', args: {path: 'source.js', find: 'a-b', replacement: 'a+b', expectedHash: observed('read_file').hash}};
          else if (!observed('run_command')) action = {tool: 'run_command', args: {command: process.execPath, args: ['-e', script]}};
        } else if (r.goal.includes('Cancellable command')) action = {tool: 'run_command', args: {command: process.execPath, args: ['-e', "require('fs').writeFileSync('command-started.txt','started');setTimeout(()=>{},60000)"], timeout: 120000}};
        else if (r.goal.includes('Installed browser task')) {
          browserModelCalls++;
          const navigation = observed('browser_navigate');
          if (!navigation) action = {tool: 'browser_navigate', args: {url: `http://127.0.0.1:${browserFixtureServer.address().port}/fixture`}};
          else {
            assert.equal(navigation.title, 'Installed browser fixture');
            assert.match(navigation.url, /127\.0\.0\.1/);
            browserResultObserved = true;
          }
        } else if (r.goal.includes('Restart and resume')) {
          if (!observed('write_file')) action = {tool: 'write_file', args: {path: 'resumed.txt', content: 'persisted before restart', expectedHash: 'missing'}};
          else if (!r.events.some(e => e.kind === 'user' && e.value.status === 'follow_up')) {state = 'ask'; question = 'Continue verification after restart?';}
          else if (!observed('run_command')) action = {tool: 'run_command', args: {command: process.execPath, args: ['-e', script]}};
        }
        if (action) state = 'act';
        const value = {sessionId: r.sessionId, step: r.step, status: state, plan: 'Installed package workflow qualification', action, summary: 'Observed installed workflow', ...(question ? {question} : {})};
        response.writeHead(200, {'Content-Type': 'application/json'});
        response.end(request.url === '/api/chat'
          ? JSON.stringify({text: JSON.stringify(value), usage: {prompt_tokens: 10, completion_tokens: 5}})
          : JSON.stringify({choices: [{message: {role: 'assistant', content: JSON.stringify(value)}, finish_reason: 'stop'}], usage: {prompt_tokens: 10, completion_tokens: 5}}));
      } catch (error) {response.writeHead(500); response.end(JSON.stringify({error: {message: error.message}}));}
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    browserFixtureServer = http.createServer((request, response) => {
      response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
      response.end('<!doctype html><title>Installed browser fixture</title><main>Browser action reached the installed editor fixture.</main>');
    });
    await new Promise(resolve => browserFixtureServer.listen(0, '127.0.0.1', resolve));
    const settings = {'window.dialogStyle': 'custom', 'files.simpleDialog.enable': true, 'workbench.startupEditor': 'none',
      'extensions.autoUpdate': false, 'chat.disableAIFeatures': true, 'security.workspace.trust.enabled': false,
      'codingagent.parallelReviewer': 'off',
      'codingagent.transport': 'openai', 'codingagent.endpoint': 'http://127.0.0.1:' + server.address().port + '/v1/chat/completions', 'codingagent.model': 'installed-fixture',
      'codingagent.skillsCatalogUrl': 'http://127.0.0.1:' + server.address().port,
      'codingagent.allowedCommands': [process.execPath], 'codingagent.maxSteps': 12,
      'codingagent.verificationCommands': [{name: 'Addition', command: process.execPath, args: ['-e', script], cwd: '.'}]};
    await fs.writeFile(path.join(profile, 'User/settings.json'), JSON.stringify(settings));
    const installed = spawnSync(config.cli, ['--user-data-dir=' + profile, '--extensions-dir=' + extensions, '--install-extension', config.vsix, '--force'],
      {env: environment, encoding: 'utf8', timeout: 60000});
    assert.equal(installed.status, 0, installed.stderr + installed.stdout);
    record('exact VSIX installed into a disposable profile');
    let frame = await startEditor();
    await waitFor(async () => frame.locator('#welcome-title').isVisible(), 'RabbitHole welcome content remained hidden after opening the sidebar');
    assert.equal(await frame.locator('#goal').isVisible(), true, 'RabbitHole composer should be visible before a run starts');
    record('RabbitHole shows its welcome screen and composer in the installed sidebar');
    const callsBeforeMultiplexer = calls;
    await command(page, 'RabbitHole: Open Agent Multiplexer');
    const mux = await multiplexerFrame(page);
    await waitFor(async () => (await mux.locator('#workspace').textContent()).includes(path.basename(workspace)), 'Multiplexer did not bind the installed fixture workspace');
    await openQuickTask(mux);
    await mux.locator('#quick-title').fill('Installed flow node');
    await mux.locator('#quick-goal').fill('Review the isolated API change');
    assert.equal(await mux.locator('#quick-title').inputValue(), 'Installed flow node');
    assert.equal(await mux.locator('#quick-goal').inputValue(), 'Review the isolated API change');
    await mux.locator('#wizard-save').click();
    await waitFor(async () => (await mux.locator('#task-id').inputValue()).length > 0,
      `Multiplexer quick draft was not created (status=${await mux.locator('#status').textContent()}, title=${await mux.locator('#quick-title').inputValue()}, goal=${await mux.locator('#quick-goal').inputValue()})`);
    await openTaskEditor(mux, 'Installed flow node');
    await mux.locator('#agent').selectOption('reviewer');
    const providerId = await mux.locator('#provider option').evaluateAll(options => options.find(option => option.value)?.value || '');
    assert.ok(providerId, 'Installed task provider choices did not include a usable profile');
    await mux.locator('#provider').selectOption(providerId);
    await mux.locator('#model').fill('installed-fixture');
    await openDisclosure(mux, '#task-skills-config');
    await mux.locator('#skills input').check();
    await openDisclosure(mux, '#task-permissions-config');
    await mux.locator('#edits').check();
    await mux.locator('#discover-task-tools').click();
    await waitFor(async () => Promise.all([
      mux.locator('#tool-names option[value="read_file"]').count(),
      mux.locator('#tool-names option[value="browser_navigate"]').count(),
    ]).then(([nativeCount, browserCount]) => nativeCount === 1 && browserCount === 1), 'Installed native and browser tool catalogs did not load');
    await mux.locator('#tool-restrict').check();
    await mux.locator('#tool-names').selectOption('read_file');
    await mux.locator('#save-task').click();
    await closeTaskEditor(mux);
    const installedKanbanCard = mux.locator('.kanban-task').filter({hasText: 'Installed flow node'});
    await waitFor(() => installedKanbanCard.count().then(count => count === 1), 'Installed task did not render on the Kanban board');
    const installedOwner = installedKanbanCard.locator('.kanban-task-owner .party-avatar');
    await waitFor(() => installedOwner.getAttribute('aria-label').then(label => label?.toLocaleLowerCase().includes('reviewer')),
      `Installed Kanban card omitted owner identity: ${await installedKanbanCard.innerText()}`);
    assert.equal(await installedOwner.getAttribute('data-party-kind'), 'agent');
    await mux.locator('#flow-view-button').click();
    await waitFor(() => mux.locator('.task-node text').filter({hasText: 'Installed flow node'}).count().then(count => count === 1), 'Installed task did not render on the flow canvas');
    const installedNode = mux.locator('.task-node[aria-label*="Installed flow node"]');
    await waitFor(() => installedNode.getAttribute('aria-label').then(label => label?.includes('agent reviewer') && label.includes('installed-fixture') && label.includes('skills installed-audit') && label.includes('tools read_file')), 'Installed graph node omitted its selected agent, model, skill, or tool policy');
    assert.equal(calls, callsBeforeMultiplexer, 'opening and configuring the multiplexer must not call a model');
    record('installed multiplexer opens, persists a rich task draft, and renders its graph node without inference');
    await openQuickTask(mux);
    await mux.locator('#quick-title').fill('Installed browser approval');
    await mux.locator('#quick-goal').fill('Installed browser task: navigate to the local fixture and report its title.');
    await mux.locator('#wizard-save').click();
    await waitFor(async () => (await mux.locator('#task-id').inputValue()).length > 0, 'Browser quick draft was not created');
    browserTaskId = await mux.locator('#task-id').inputValue();
    await mux.locator('#kanban-view-button').click();
    await openTaskEditor(mux, 'Installed browser approval');
    await mux.locator('#tool-restrict').check();
    await mux.locator('#tool-names').selectOption('browser_navigate');
    assert.deepEqual(await mux.locator('#tool-names').evaluate(element => [...element.selectedOptions].map(option => option.value)), ['browser_navigate'], 'browser tool selection must be present in the task form');
    await mux.locator('#save-task').click();
    await closeTaskEditor(mux);
    await mux.locator('#kanban-view-button').click();
    const browserTaskCardBeforeQueue = mux.locator(`.kanban-task[data-task-id="${browserTaskId}"]`);
    await waitFor(() => browserTaskCardBeforeQueue.count().then(count => count === 1), 'Saved browser task did not render on the Kanban board');
    const savedBrowserTask = JSON.parse(await fs.readFile(path.join(workspace, '.codingagentlib', 'multiplexer', 'board-v1.json'), 'utf8'))
      .find(task => task.id === browserTaskId);
    assert.deepEqual(savedBrowserTask?.toolNames, ['browser_navigate'], 'saved browser tool selection was not persisted to the workspace board');
    assert.equal(calls, callsBeforeMultiplexer, 'queuing a configured browser task must not call a model');
    record('browser configuration persists as an unrun draft without inference');
    await browserTaskCardBeforeQueue.getByRole('button', {name: `Queue · Installed browser approval`, exact: true}).click();
    await waitFor(() => browserTaskCardBeforeQueue.getAttribute('data-status').then(status => status === 'queued'), 'Saved browser task did not move from Draft to Queued');
    assert.equal(calls, callsBeforeMultiplexer, 'queueing a task must not call a model');
    record('Kanban queue action advances a saved draft without starting inference');
    await command(page, 'RabbitHole: Open Chat'); frame = await panel(page);
    const callsBeforePlanRun = calls;
    await frame.locator('#mode-pill').click();
    await waitFor(async () => (await frame.locator('#mode-pill').textContent()).trim() === 'Plan', 'Could not enter Plan mode for the write-block check');
    await frame.locator('#goal').fill('Plan must reject writes'); await frame.locator('#start').click(); await approval(page, true);
    await status(frame, 'plan_action_blocked');
    assert.ok(calls > callsBeforePlanRun, 'Plan mode did not contact the configured provider'); await assert.rejects(fs.access(path.join(workspace, 'forbidden.txt')));
    record('installed Plan mode makes no edit when the model proposes a write');
    await frame.locator('#goal').fill('/plan Plan must reject writes'); await frame.locator('#start').click(); await approval(page, true);
    await status(frame, 'plan_action_blocked'); await assert.rejects(fs.access(path.join(workspace, 'forbidden.txt')));
    record('Plan blocks a model-proposed write in the installed package');
    await frame.locator('#goal').fill('/plan Reference page @file:reference.txt#page=2'); await frame.locator('#start').click(); await approval(page, true); await status(frame, 'complete');
    record('composer page reference reaches the actual provider request intact');
    await frame.locator('#new-session-top').click();
    await frame.locator('#mode-pill').click();
    await waitFor(async () => (await frame.locator('#mode-pill').textContent()).trim() === 'Build', 'Could not start a fresh Build session');
    await frame.locator('#edits').check(); await frame.locator('#commands').check();
    await frame.locator('#goal').fill('/build Repair addition'); await frame.locator('#start').click(); await approval(page, true); await status(frame, 'complete');
    assert.match(await fs.readFile(path.join(workspace, 'source.js'), 'utf8'), /a\+b/);
    record('approved Build edits source and satisfies actual configured verification');
    // Additional lifecycle scenarios use the same installed artifact/profile.
    await frame.locator('#goal').fill('/build Cancellable command'); await frame.locator('#start').click(); await approval(page, true);
    await waitFor(async () => !(await frame.locator('#stop').isDisabled()), 'Cancellable run did not start');
    await waitFor(() => fs.access(path.join(workspace, 'command-started.txt')).then(() => true, () => false), 'Native command never actually started');
    const cancelStarted = Date.now(); await frame.locator('#stop').click(); await status(frame, 'cancelled');
    assert.ok(Date.now() - cancelStarted < 5000, 'Cancellation did not interrupt the native command promptly');
    record('Stop cancels an installed native command');
    await frame.locator('#goal').fill('/build Restart and resume'); await frame.locator('#start').click(); await approval(page, true); await status(frame, 'waiting');
    assert.equal(await fs.readFile(path.join(workspace, 'resumed.txt'), 'utf8'), 'persisted before restart');
    await stopEditor(); frame = await startEditor();
    await frame.locator('#more-actions').click(); await frame.locator('[data-command="openSessions"]').click();
    await frame.locator('#sessions-drawer').waitFor({state: 'visible'});
    await frame.locator('#sessions-filter').fill('Restart and resume');
    await frame.locator('.session-item').filter({hasText: 'Restart and resume'}).click();
    await frame.locator('#goal').fill('Proceed with verification'); await frame.locator('#resume').click(); await approval(page, true); await status(frame, 'complete');
    assert.equal(await fs.readFile(path.join(workspace, 'resumed.txt'), 'utf8'), 'persisted before restart');
    record('editor restart restores a paused edited session and resumes verification');
    await frame.locator('#more-actions').click();
    await frame.locator('[data-command="package"]').click();
    const save = page.locator('.quick-input-widget input').first();
    await save.waitFor({state: 'visible'});
    const exportPath = await save.inputValue();
    assert.ok(exportPath.startsWith(workspace) && exportPath.endsWith('.zip'), 'Save dialog default must stay inside the disposable workspace');
    await page.keyboard.press('Enter');
    await waitFor(() => fs.access(exportPath).then(() => true, () => false), 'ZIP save did not complete');
    const archiveCheck = spawnSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-c',
      "import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert any(z.read(n)==b'persisted before restart' for n in z.namelist() if not n.endswith('/'))", exportPath], {encoding: 'utf8'});
    assert.equal(archiveCheck.status, 0, archiveCheck.stderr);
    record('actual Save dialog exports a ZIP containing the retained edited artifact');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+P' : 'Control+P');
    const openFile = page.locator('.quick-input-widget input').first(); await openFile.fill('source.js');
    await page.locator('.quick-input-list .monaco-list-row').first().click();
    await page.locator('.monaco-editor').first().waitFor({state: 'visible'});
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+ArrowDown' : 'Control+End');
    await page.keyboard.type('// dirty editor marker\n');
    const diskBefore = await fs.readFile(path.join(workspace, 'source.js'), 'utf8');
    assert.ok(!diskBefore.includes('dirty editor marker'));
    await command(page, 'RabbitHole: Open Chat'); frame = await panel(page);
    const beforeDirtyRun = calls;
    await frame.locator('#goal').fill('/plan Dirty file check'); await frame.locator('#start').click();
    await page.getByRole('button', {name: 'Cancel', exact: true}).click();
    await waitFor(async () => !(await frame.locator('#start').isDisabled()), 'Dirty-file denial remained busy');
    assert.equal(calls, beforeDirtyRun);
    assert.equal(await fs.readFile(path.join(workspace, 'source.js'), 'utf8'), diskBefore);
    record('dirty-buffer denial preserves unsaved work and sends no model request');
    await frame.locator('#start').click(); await page.getByRole('button', {name: 'Save all', exact: true}).click();
    await approval(page, true); await status(frame, 'complete');
    assert.match(await fs.readFile(path.join(workspace, 'source.js'), 'utf8'), /dirty editor marker/);
    record('explicit Save all resolves dirty buffers before run approval and inspection');
    await command(page, 'RabbitHole: Open Agent Multiplexer');
    const browserMux = await multiplexerFrame(page);
    const queuedBrowserTask = browserMux.locator(`.kanban-task[data-task-id="${browserTaskId}"]`);
    await waitFor(() => queuedBrowserTask.getAttribute('data-status').then(status => status === 'queued'), 'Queued browser task did not survive editor recovery');
    // Select the restored task directly; the separate Edit action asks the
    // host to echo it back asynchronously, adding a second message round trip
    // that is irrelevant to checking task-board recovery after restart.
    const restoredBrowserTitle = queuedBrowserTask.getByRole('button', {name: 'Open task for Installed browser approval', exact: true});
    await restoredBrowserTitle.scrollIntoViewIfNeeded();
    await restoredBrowserTitle.click();
    await waitFor(async () => await browserMux.locator('#task-id').inputValue() === browserTaskId
      && (await browserMux.locator('#goal').inputValue()).includes('Installed browser task'),
    `Browser task configuration was not loaded before run (id=${await browserMux.locator('#task-id').inputValue()}, goal=${await browserMux.locator('#goal').inputValue()})`);
    const callsBeforeBrowserTask = calls;
    await browserMux.locator('#run-task').click();
    const browserApproval = page.getByRole('button', {name: 'Run browser action', exact: true});
    const runApproval = page.getByRole('button', {name: 'Start run', exact: true});
    await waitFor(async () => await runApproval.isVisible().catch(() => false) || await browserApproval.isVisible().catch(() => false),
      'Neither task-run approval nor browser-action approval appeared');
    if (await runApproval.isVisible().catch(() => false)) await runApproval.click();
    await browserApproval.waitFor({state: 'visible', timeout: 30000}).catch(() => {
      throw Error(`Installed browser approval did not appear (model calls=${calls}, browser turns=${browserModelCalls}, receipt=${browserResultObserved}, task=${browserTaskId}).`);
    });
    assert.match(await page.locator('.monaco-dialog-box').innerText(), /browser operation|untrusted data/i);
    await browserApproval.click();
    await waitFor(() => calls >= callsBeforeBrowserTask + 2 && browserResultObserved, 'The installed model did not receive the successful browser receipt');
    record('installed browser tool reaches real Chrome only after its modal action approval');
    const editorVersion = spawnSync(config.cli, ['--version'], {env: environment, encoding: 'utf8'}).stdout.trim().split('\n')[0];
    result = {format: 'installed-vsix-qualification/v1', passed: true, createdAt: new Date().toISOString(), platform: process.platform,
      arch: process.arch, editorVersion, tools: {node: process.version},
      command: ['node', path.resolve(process.argv[1]), ...process.argv.slice(2)], source, artifact, checks, modelCalls: calls,
      limitations: ['Deterministic provider; not a live-model quality score.', 'Only the recorded platform is qualified.']};
  } catch (error) {
    result = {format: 'installed-vsix-qualification/v1', passed: false, platform: process.platform, arch: process.arch,
      tools: {node: process.version}, command: ['node', path.resolve(process.argv[1]), ...process.argv.slice(2)],
      ...(source ? {source} : {}), ...(artifact ? {artifact} : {}), checks, error: error.message,
      diagnostics: {modelCalls: calls, browserModelCalls, browserResultObserved, browserTaskId}, workspace: temporary};
    if (page) await page.screenshot({path: path.join(temporary, 'failure.png')}).catch(() => {});
    if (page) {
      const inputs = await page.locator('input').evaluateAll(nodes => nodes.map(n => ({value:n.value,placeholder:n.placeholder,aria:n.getAttribute('aria-label')}))).catch(() => []);
      await fs.writeFile(path.join(temporary, 'inputs.json'), JSON.stringify(inputs)).catch(() => {});
    }
    await fs.writeFile(path.join(temporary, 'editor.log'), processLog);
    throw error;
  } finally {
    await stopEditor();
    if (server) {server.closeAllConnections(); await new Promise(resolve => server.close(resolve));}
    if (browserFixtureServer) {browserFixtureServer.closeAllConnections(); await new Promise(resolve => browserFixtureServer.close(resolve));}
    if (result) {await fs.mkdir(path.dirname(config.report), {recursive: true}); await fs.writeFile(config.report, JSON.stringify(result, null, 2) + '\n');}
    if (!config.keep) await fs.rm(temporary, {recursive: true, force: true});
    else console.log('Installed test artifacts: ' + temporary);
  }
  return result;
};
