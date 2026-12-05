const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    const inboxRequests = [];
    await page.route('**/api/trackix-trails*', async route => {
      const request = route.request(); inboxRequests.push(request.method());
      if (request.method() === 'GET') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: [{
        id: 'item_trackix_browser_123456789012345', createdAt: Date.now() / 1000, recordCount: 2,
        bundle: { kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{
          recordType: 'session', taskId: 'mux_inbox_browser', issueKey: 'TRK-1', sessionId: 'session_inbox_browser', state: 'completed', updatedAt: new Date().toISOString(),
        }, {
          recordType: 'pull-request', taskId: 'mux_inbox_browser', issueKey: 'TRK-1', pullRequestNumber: 42, status: 'available',
          state: 'OPEN', reviewDecision: 'CHANGES_REQUESTED', mergeable: 'CONFLICTING', url: 'https://github.com/acme/project/pull/42',
          checks: '2 checks: FAILURE', observedAt: new Date().toISOString(),
        }] },
      }] }) });
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ removed: true }) });
    });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto((process.env.BASE_URL || 'http://127.0.0.1:8000') + '/trackiX/');
    await page.waitForSelector('.issue-card');
    await page.locator('#live-trails').waitFor({ state: 'visible' });
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Review and import' }).click();
    await page.waitForFunction(() => TrackixApp.snapshot().evidence.some(item => item.source === 'VS Code multiplexer' && item.issueKey === 'TRK-1'));
    await page.waitForFunction(() => TrackixApp.snapshot().evidence.some(item => item.issueKey === 'TRK-1' && item.type === 'check' && item.text.includes('GitHub PR #42')));
    const inboxPrEvidence = await page.evaluate(() => TrackixApp.snapshot().evidence.find(item => item.type === 'check' && item.text.includes('GitHub PR #42')));
    assert.equal(inboxPrEvidence.status, 'pending', 'remote PR observations require human evaluation');
    assert.match(inboxPrEvidence.text, /OPEN · review CHANGES_REQUESTED · mergeability CONFLICTING · 2 checks: FAILURE/);
    assert.match(inboxPrEvidence.text, /https:\/\/github\.com\/acme\/project\/pull\/42/);
    assert.ok(inboxRequests.includes('DELETE'), 'an imported inbox bundle is acknowledged after board commit');
    const beforeCount = await page.locator('.issue-card').count();
    await page.locator('#add-issue').click();
    assert.equal(await page.locator('.issue-card').count(), beforeCount + 1);
    await page.locator('#trail-type').selectOption('review');
    assert.equal(await page.locator('#finding-fields').isVisible(), true);
    await page.locator('#trail-text').fill('Cache lookup skips token expiry validation.');
    await page.locator('#finding-path').fill('src/auth/token-cache.js');
    await page.locator('#finding-line').fill('84');
    await page.locator('#finding-severity').selectOption('error');
    await page.locator('#add-trail').click();
    const findingRow=page.locator('#trail-list li[data-evidence-id]');
    assert.match(await findingRow.innerText(),/review · open · error · pending/);
    assert.match(await findingRow.innerText(),/src\/auth\/token-cache\.js:84/);
    assert.equal(await findingRow.getByRole('button',{name:/Remove/}).count(),0,'open findings remain actionable and cannot be removed as ordinary evidence');
    await findingRow.getByRole('button',{name:/Resolve finding/}).click();
    assert.match(await findingRow.innerText(),/resolved/);
    await findingRow.getByRole('button',{name:/Reopen finding/}).click();
    assert.match(await findingRow.innerText(),/open/);
    await findingRow.getByRole('button',{name:/Dismiss finding/}).click();
    assert.match(await findingRow.innerText(),/dismissed/);
    await page.locator('#search').fill('src/auth/token-cache.js');
    assert.equal(await page.locator('.issue-card').count(),1,'finding locations are searchable');
    await page.locator('#search').fill('');
    await page.locator('#view-list').click();
    assert.equal(await page.locator('.issue-table tbody tr').count(), beforeCount + 1);
    const trail = await page.evaluate(() => { const issue = TrackixApp.selection(); return { kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ taskId: 'mux_task_8', issueKey: issue.key, sessionId: 'session_ok_8', state: 'completed', updatedAt: new Date().toISOString() }, { recordType: 'check', taskId: 'mux_task_8', issueKey: issue.key, sessionId: 'session_ok_8', checkName: 'unit suite', status: 'passed', callId: 'receipt_8', reason: 'native receipt passed', observedAt: new Date().toISOString() }, { recordType: 'git', taskId: 'mux_task_8', issueKey: issue.key, sessionId: 'session_ok_8', commit: 'a'.repeat(40), branch: 'feature/tracked-work', paths: ['generated/source.js'], omittedPaths: 0, insertions: 4, deletions: 1, observedAt: new Date().toISOString() }, { recordType: 'pull-request', taskId: 'mux_task_8', issueKey: issue.key, pullRequestNumber: 42, status: 'available', state: 'MERGED', reviewDecision: 'APPROVED', mergeable: 'MERGEABLE', url: 'https://github.com/acme/project/pull/42', checks: '3 checks: SUCCESS', observedAt: new Date().toISOString() }, { recordType: 'trace', taskId: 'mux_task_8', issueKey: issue.key, sessionId: 'session_ok_8', events: [{ index: 4, kind: 'assistant', status: 'act', step: 2, tool: 'read_file' }, { index: 5, kind: 'observation', status: 'passed', tool: 'read_file', callId: 'call_8' }], omittedEvents: 4, toolEvents: 1, failedEvents: 0, lastIndex: 5, observedAt: new Date().toISOString() }, { recordType: 'checkpoint', taskId: 'mux_task_8', issueKey: issue.key, sessionId: 'session_ok_8', state: 'completed', eventCount: 6, capturedEvents: 2, omittedEvents: 4, toolEvents: 1, failedEvents: 0, lastIndex: 5, verificationStatuses: ['passed'], observedAt: new Date().toISOString() }] }; });
    const trailFile = { name: 'codingagent-trail.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(trail)) };
    await page.locator('#trail-file').setInputFiles(trailFile);
    await page.waitForFunction(() => document.querySelector('#trail-list').innerText.includes('session · pending'));
    assert.match(await page.locator('#trail-list').innerText(), /session_ok_8/);
    await page.waitForFunction(() => document.querySelector('#trail-list').innerText.includes('check · pass'));
    assert.match(await page.locator('#trail-list').innerText(), /unit suite/);
    await page.waitForFunction(() => document.querySelector('#trail-list').innerText.includes('commit · pending') && document.querySelector('#trail-list').innerText.includes('diff · pending'));
    assert.match(await page.locator('#trail-list').innerText(), /generated\/source.js/);
    await page.waitForFunction(() => document.querySelector('#trail-list').innerText.includes('trace · pending') && document.querySelector('#trail-list').innerText.includes('checkpoint · pending'));
    assert.match(await page.locator('#trail-list').innerText(), /read_file/);
    assert.match(await page.locator('#trail-list').innerText(), /GitHub PR #42 · MERGED · review APPROVED · mergeability MERGEABLE · 3 checks: SUCCESS/);
    await page.locator('#trail-file').setInputFiles(trailFile);
    await page.waitForFunction(() => document.querySelector('#status').innerText.includes('skipped 7 duplicate'));
    const refreshedPrTrail = await page.evaluate(() => {
      const issue = TrackixApp.selection();
      const previous = TrackixApp.snapshot().evidence.find(item => item.type === 'check' && item.text.startsWith('task mux_task_8 · GitHub PR #42 ·'));
      return { kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{
        recordType: 'pull-request', taskId: 'mux_task_8', issueKey: issue.key, pullRequestNumber: 42, status: 'available',
        state: 'MERGED', reviewDecision: 'APPROVED', mergeable: 'MERGEABLE', url: 'https://github.com/acme/project/pull/42',
        checks: '4 checks: SUCCESS', observedAt: new Date(Date.parse(previous.createdAt) + 60000).toISOString(),
      }] };
    });
    const refreshedPrFile = { name: 'codingagent-trail-refresh.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(refreshedPrTrail)) };
    await page.locator('#trail-file').setInputFiles(refreshedPrFile);
    await page.waitForFunction(() => TrackixApp.snapshot().evidence.some(item => item.text.includes('4 checks: SUCCESS')));
    let prSnapshots = await page.evaluate(() => TrackixApp.snapshot().evidence.filter(item => item.type === 'check' && item.text.startsWith('task mux_task_8 · GitHub PR #42 ·')));
    assert.equal(prSnapshots.length, 2, 'changed PR observations remain available as an audit trail');
    assert.equal(prSnapshots.find(item => item.text.includes('3 checks: SUCCESS')).status, 'stale', 'older PR observation is marked stale');
    assert.equal(prSnapshots.find(item => item.text.includes('4 checks: SUCCESS')).status, 'pending', 'new PR observation still requires human evaluation');
    await page.locator('#trail-file').setInputFiles(refreshedPrFile);
    await page.waitForFunction(() => document.querySelector('#status').innerText.includes('skipped 1 duplicate'));
    const sameStateRefresh = { ...refreshedPrTrail, records: [{ ...refreshedPrTrail.records[0], observedAt: new Date(Date.parse(refreshedPrTrail.records[0].observedAt) + 60000).toISOString() }] };
    await page.locator('#trail-file').setInputFiles({ name: 'codingagent-trail-same-state-refresh.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sameStateRefresh)) });
    await page.waitForFunction(() => document.querySelector('#status').innerText.includes('refreshed 1 existing observation'));
    prSnapshots = await page.evaluate(() => TrackixApp.snapshot().evidence.filter(item => item.type === 'check' && item.text.startsWith('task mux_task_8 · GitHub PR #42 ·')));
    assert.equal(prSnapshots.length, 2, 'same-state refresh updates the current snapshot without adding duplicates');
    assert.equal(prSnapshots.find(item => item.status === 'pending').createdAt, sameStateRefresh.records[0].observedAt);
    const olderPrTrail = { ...sameStateRefresh, records: [{ ...sameStateRefresh.records[0], state: 'OPEN', reviewDecision: 'REVIEW_REQUIRED', mergeable: 'UNKNOWN', checks: 'checks unavailable', observedAt: new Date(Date.parse(sameStateRefresh.records[0].observedAt) - 120000).toISOString() }] };
    await page.locator('#trail-file').setInputFiles({ name: 'codingagent-trail-old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(olderPrTrail)) });
    await page.waitForFunction(() => document.querySelector('#status').innerText.includes('skipped 1 duplicate, out-of-date'));
    prSnapshots = await page.evaluate(() => TrackixApp.snapshot().evidence.filter(item => item.type === 'check' && item.text.startsWith('task mux_task_8 · GitHub PR #42 ·')));
    assert.equal(prSnapshots.length, 2, 'older observations cannot roll back current PR evidence');
    assert.ok(prSnapshots.some(item => item.status === 'pending' && item.text.includes('4 checks: SUCCESS')));
    await page.locator('#search').fill('generated/source.js');
    assert.equal(await page.locator('.issue-table tbody tr').count(), 1, 'issue search should include imported file paths from trail evidence');
    await page.locator('#search').fill('');
    await page.locator('#issue-summary').fill('Tracked implementation goal');
    await page.locator('#issue-summary').dispatchEvent('change');
    await page.locator('#trail-goal').fill('Implement and verify issue acceptance');
    await page.locator('#save-goal').click();
    await page.locator('#requirement-id').fill('api-expired-token');
    await page.locator('#requirement-text').fill('Expired tokens are rejected on every API route.');
    await page.locator('#save-requirement').click();
    assert.match(await page.locator('#requirement-list').innerText(), /api-expired-token · v1/);
    await page.locator('#requirement-command').fill('python3');
    await page.locator('#requirement-args').fill('["-c", "print(\'API_KEY=sk-test_12345678901234567890\')"]');
    await page.locator('#save-requirement').click();
    let commandPayload;
    await page.route('**/api/workflow/command', async route => { commandPayload = route.request().postDataJSON(); await route.fulfill({ json: { stdout: 'API_KEY=sk-test_12345678901234567890\ncheck passed', stderr: '', exitCode: 0, cancelled: false, timedOut: false, truncated: false } }); });
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#requirement-list [data-run-requirement="api-expired-token"]').click();
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Check api-expired-token: pass'));
    assert.deepEqual(commandPayload, { id: commandPayload.id, command: 'python3', args: ['-c', "print('API_KEY=sk-test_12345678901234567890')"], stdin: '', timeout: 30000, sandbox: false });
    assert.match(await page.locator('#trail-list').innerText(), /check · pass · api-expired-token v2/);
    assert.doesNotMatch(await page.locator('#trail-list').innerText(), /sk-test_/);
    await page.unroute('**/api/workflow/command');
    let releaseCheck, commandStarted;
    const checkStarted = new Promise(resolve => { commandStarted = resolve; });
    await page.route('**/api/workflow/command', async route => { commandStarted(); await new Promise(resolve => { releaseCheck = resolve; }); await route.fulfill({ json: { stdout: 'late result', stderr: '', exitCode: 0, cancelled: false, timedOut: false, truncated: false } }); });
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#requirement-list [data-run-requirement="api-expired-token"]').click();
    await checkStarted;
    await page.locator('#requirement-list [data-edit-requirement="api-expired-token"]').click();
    await page.locator('#requirement-text').fill('Requirement changed while the check was running.');
    await page.locator('#save-requirement').click();
    releaseCheck();
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Check api-expired-token: stale'));
    assert.match(await page.locator('#trail-list').innerText(), /check · stale · api-expired-token v2/);
    await page.unroute('**/api/workflow/command');
    await page.locator('#trail-type').selectOption('check');
    await page.locator('#trail-requirement').selectOption('api-expired-token');
    await page.locator('#trail-status').selectOption('pass');
    await page.locator('#trail-text').fill('unit checks passed');
    await page.locator('#add-trail').click();
    assert.match(await page.locator('#trail-list').innerText(), /check · pass · api-expired-token v3/);
    await page.locator('#requirement-list [data-edit-requirement="api-expired-token"]').click();
    await page.locator('#requirement-text').fill('Expired and revoked tokens are rejected on every API route.');
    await page.locator('#save-requirement').click();
    assert.match(await page.locator('#requirement-list').innerText(), /api-expired-token · v4/);
    assert.match(await page.locator('#trail-list').innerText(), /check · stale · api-expired-token v2/);
    await page.reload();
    assert.match(await page.locator('#trail-list').innerText(), /review · dismissed · error/,'finding disposition must survive reload');
    assert.match(await page.locator('#trail-list').innerText(), /src\/auth\/token-cache\.js:84/);
    assert.match(await page.locator('#requirement-list').innerText(), /api-expired-token · v4/);
    assert.match(await page.locator('#trail-list').innerText(), /check · stale · api-expired-token v2/);
    await page.locator('#issue-summary').fill('Changed after check');
    await page.locator('#issue-summary').dispatchEvent('change');
    assert.match(await page.locator('#trail-list').innerText(), /check · stale/);
    const deletedIssueKey = await page.locator('#issue-key-label').innerText();
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#delete-issue').click();
    assert.equal(await page.evaluate(key => { const doc = TrackixApp.snapshot(); return doc.issues.some(item => item.key === key) || doc.requirements.some(item => item.issueKey === key) || doc.evidence.some(item => item.issueKey === key); }, deletedIssueKey), false, 'issue deletion should explicitly cascade its requirements and trail records');
    await page.locator('#undo').click();
    assert.equal(await page.evaluate(key => { const doc = TrackixApp.snapshot(); return doc.issues.some(item => item.key === key) && doc.requirements.some(item => item.issueKey === key) && doc.evidence.some(item => item.issueKey === key); }, deletedIssueKey), true, 'undo should restore the issue, requirements and trail records');
    assert.deepEqual(errors, []);
    console.log('PASS: trackiX board, VS Code session/Git/trace/checkpoint import, duplicate-safe evidence, trail search, linked goal, versioned acceptance requirements, requirement-linked check evidence and stale-revision handling, structured finding locations, searchable open findings, persisted resolve/dismiss/reopen lifecycle, confirmed issue-trail cascade and Undo restore.');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
