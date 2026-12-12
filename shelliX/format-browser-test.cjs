'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8031';
const outputDir = process.env.OUTPUT_DIR || '/tmp/shellix-format';

async function downloadFrom(page, button) {
  const pending = page.waitForEvent('download');
  await button.click();
  const download = await pending;
  const bytes = await fs.readFile(await download.path());
  return { name: download.suggestedFilename(), bytes };
}

async function chooseLocalFile(page, button, name, bytes) {
  const chooserPromise = page.waitForEvent('filechooser');
  await button.click();
  await page.locator('#suite-load-source').waitFor({ state: 'visible' });
  await page.locator('#suite-load-local').click();
  const chooser = await chooserPromise;
  await chooser.setFiles({ name, mimeType: 'application/json', buffer: bytes });
}

(async () => {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1450, height: 1000 }, acceptDownloads: true });
    const errors = [];
    const executions = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (request.url().endsWith('/api/agent') && request.method() === 'POST') {
        try {
          const value = request.postDataJSON();
          if (['start', 'resume', 'run', 'tool', 'command'].includes(value?.op)) executions.push(value.op);
        } catch { /* Runtime health/session reads are not execution requests. */ }
      }
    });
    await page.goto(`${baseUrl}/webapps/shelliX/`);
    await page.waitForFunction(() => window.SuiteTemplates && window.SuitePromptLibraryCore);
    await page.locator('#shell-snippets').evaluate((panel) => { panel.open = true; });
    await page.waitForFunction(() => document.querySelector('#ss-status').textContent.includes('saved snippets'));
    await page.getByText('Sessions and execution settings', { exact: true }).click();

    // Snippet JSON is a typed app-scoped template. Save and export it, import it
    // as a new record, then load it into the editor without running the command.
    const command = "printf 'literal $HOME and ; chars\\n'";
    await page.locator('#ss-name').fill('Review log safely');
    await page.locator('#shell-command').fill(command);
    await page.locator('#cwd').fill('reports');
    await page.locator('#timeout').fill('12000');
    await page.locator('#ss-save').click();
    await page.waitForFunction(() => document.querySelector('#ss-list').textContent.includes('Review log safely'));
    const snippetRow = page.locator('#ss-list .snippet-row').filter({ hasText: 'Review log safely' }).first();
    const snippet = await downloadFrom(page, snippetRow.getByRole('button', { name: 'Export snippet', exact: true }));
    assert.equal(snippet.name, 'shellix.snippet.json');
    const packedSnippet = JSON.parse(snippet.bytes.toString('utf8'));
    assert.equal(packedSnippet.format, 'suite-document-template/v1');
    assert.equal(packedSnippet.tool, 'shelliX');
    assert.equal(packedSnippet.name, 'Review log safely');
    assert.deepEqual(packedSnippet.document, { command, cwd: 'reports', timeout: 12000 });
    await fs.writeFile(`${outputDir}/command-snippet.json`, snippet.bytes);
    await chooseLocalFile(page, page.locator('#ss-import'), snippet.name, snippet.bytes);
    await page.waitForFunction(async () => (await SuiteTemplates.list('shelliX')).length === 2);
    assert.equal(await page.locator('#ss-status').textContent(), '2 saved snippets.');
    await page.locator('#ss-list .snippet-row').filter({ hasText: 'Review log safely' }).first()
      .getByRole('button', { name: 'Load snippet', exact: true }).click();
    assert.equal(await page.locator('#shell-command').inputValue(), command);
    assert.equal(await page.locator('#cwd').inputValue(), 'reports');
    assert.equal(await page.locator('#timeout').inputValue(), '12000');
    assert.match(await page.locator('#ss-status').textContent(), /Loaded for inspection\. No command executed/);
    const editedCommand = "printf 'reviewed snippet\\n'";
    await page.locator('#ss-name').fill('Reviewed command snippet');
    await page.locator('#shell-command').fill(editedCommand);
    await page.locator('#cwd').fill('reviewed');
    await page.locator('#timeout').fill('16000');
    await page.locator('#ss-save').click();
    await page.waitForFunction(async () => (await SuiteTemplates.list('shelliX')).some((row) => row.name === 'Reviewed command snippet'));
    const editedSnippetRow = page.locator('#ss-list .snippet-row').filter({ hasText: 'Reviewed command snippet' }).first();
    const editedSnippet = await downloadFrom(page, editedSnippetRow.getByRole('button', { name: 'Export snippet', exact: true }));
    assert.deepEqual(JSON.parse(editedSnippet.bytes.toString('utf8')).document, { command: editedCommand, cwd: 'reviewed', timeout: 16000 });
    await chooseLocalFile(page, page.locator('#ss-import'), editedSnippet.name, editedSnippet.bytes);
    await page.waitForFunction(async () => (await SuiteTemplates.list('shelliX')).length === 3);
    assert.equal(await page.locator('#output article').count(), 0);

    // Prompt-workflow JSON retains metadata and literal placeholders. Edit and
    // export a second version, reopen the library, preview substitutions and
    // insert the result into the goal draft without sending it.
    await page.locator('#terminal-input-mode').selectOption('agent');
    await page.locator('#suite-prompt-library-chat').click();
    await page.locator('#suite-prompt-library').waitFor({ state: 'visible' });
    await page.locator('#spl-new').click();
    await page.locator('#spl-name').fill('Review one command');
    await page.locator('#spl-description').fill('Inspect before proposing a shell action.');
    await page.locator('#spl-tags').fill('review, safe');
    await page.locator('#spl-body').fill('Review {{input:goal}}. Candidate command: {{input:command}}. Ask before execution.');
    await page.locator('#spl-save').click();
    await page.waitForFunction(() => document.querySelector('#spl-list').textContent.includes('Review one command'));
    const workflowRow = page.locator('#spl-list .spl-record').filter({ hasText: 'Review one command' }).first();
    const workflow = await downloadFrom(page, page.locator('#spl-export'));
    assert.equal(workflow.name, 'ai-prompt-workflow.json');
    const packedWorkflow = JSON.parse(workflow.bytes.toString('utf8'));
    assert.deepEqual(packedWorkflow, {
      format: 'suite-prompt-workflow/v1',
      tool: 'shelliX',
      name: 'Review one command',
      description: 'Inspect before proposing a shell action.',
      tags: ['review', 'safe'],
      prompt: 'Review {{input:goal}}. Candidate command: {{input:command}}. Ask before execution.',
    });
    await fs.writeFile(`${outputDir}/prompt-workflow.json`, workflow.bytes);
    await chooseLocalFile(page, page.locator('#spl-import'), workflow.name, workflow.bytes);
    await page.waitForFunction(async () => (await SuiteTemplates.list('prompt:shelliX')).length === 2);
    assert.equal(await page.locator('#spl-list .spl-record').count(), 2);

    await workflowRow.getByRole('button', { name: 'Load workflow', exact: true }).click();
    await page.locator('#spl-name').fill('Reviewed command workflow');
    await page.locator('#spl-body').fill('Inspect {{input:goal}}. Propose {{input:command}} only after review.');
    await page.locator('#spl-update').click();
    await page.waitForFunction(async () => {
      const rows = await SuiteTemplates.list('prompt:shelliX');
      return rows.some((row) => row.name === 'Reviewed command workflow' && row.document.prompt.includes('only after review'));
    });
    const updatedWorkflow = await downloadFrom(page, page.locator('#spl-export'));
    const updated = JSON.parse(updatedWorkflow.bytes.toString('utf8'));
    assert.equal(updated.name, 'Reviewed command workflow');
    assert.equal(updated.prompt, 'Inspect {{input:goal}}. Propose {{input:command}} only after review.');
    await fs.writeFile(`${outputDir}/prompt-workflow-edited.json`, updatedWorkflow.bytes);
    await page.locator('#spl-close').click();
    await page.reload();
    await page.waitForFunction(() => window.SuiteTemplates && document.querySelector('#suite-prompt-library-chat'));
    await page.locator('#terminal-input-mode').selectOption('agent');
    await page.locator('#suite-prompt-library-chat').click();
    await page.locator('#suite-prompt-library').waitFor({ state: 'visible' });
    const editedRow = page.locator('#spl-list .spl-record').filter({ hasText: 'Reviewed command workflow' }).first();
    await editedRow.getByRole('button', { name: 'Load workflow', exact: true }).click();
    assert.equal(await page.locator('#spl-body').inputValue(), updated.prompt);
    await page.locator('#spl-values textarea').nth(0).fill('audit logs');
    await page.locator('#spl-values textarea').nth(1).fill('git diff --stat');
    await page.locator('#spl-preview').click();
    assert.equal(await page.locator('#spl-result').inputValue(), 'Inspect audit logs. Propose git diff --stat only after review.');
    await page.locator('#spl-insert').click();
    assert.equal(await page.locator('#prompt').inputValue(), 'Inspect audit logs. Propose git diff --stat only after review.');
    assert.equal(await page.locator('#output article').count(), 0);
    await page.locator('#shell-snippets').evaluate((panel) => { panel.open = true; });
    await page.waitForFunction(() => document.querySelector('#ss-list').textContent.includes('Reviewed command snippet'));
    await page.locator('#ss-list .snippet-row').filter({ hasText: 'Reviewed command snippet' }).first()
      .getByRole('button', { name: 'Load snippet', exact: true }).click();
    assert.equal(await page.locator('#shell-command').inputValue(), editedCommand);
    assert.equal(await page.locator('#cwd').inputValue(), 'reviewed');
    assert.equal(await page.locator('#timeout').inputValue(), '16000');
    assert.match(await page.locator('#ss-status').textContent(), /Loaded for inspection\. No command executed/);
    assert.equal(await page.locator('#prompt').inputValue(), 'Inspect audit logs. Propose git diff --stat only after review.');
    assert.deepEqual(executions, []);
    assert.deepEqual(errors, []);
    console.log('PASS shelliX command-snippet and prompt-workflow JSON import/edit/export/reopen; literal placeholders insert as an unsent draft and no command/session execution starts.');

    // Export-only audit/review formats and read-only reports use a local
    // deterministic session fixture; no runtime command request is sent.
    const auditSession = {
      id: 'shellix-format-fixture', tool: 'shelliX', goal: 'Review a saved fixture',
      workspace: '/fixture', status: 'complete', toolRunning: false,
      allowCommands: true, allowEdits: false, acceptanceRules: [],
      events: [
        { kind: 'user', value: { text: 'Review fixture formats.' } },
        { kind: 'action', value: { id: 'passed-call', tool: 'run_command', args: { command: 'sh', args: ['-c', "printf 'FORMAT_MARKER success'"], cwd: '.' } } },
        { kind: 'observation', value: { id: 'passed-call', tool: 'run_command', ok: true, result: { exitCode: 0, stdout: 'FORMAT_MARKER success', stderr: '' } } },
        { kind: 'action', value: { id: 'failed-call', tool: 'run_command', args: { command: 'sh', args: ['-c', 'exit 2'], cwd: '.' } } },
        { kind: 'observation', value: { id: 'failed-call', tool: 'run_command', ok: true, result: { exitCode: 2, stdout: '', stderr: 'fixture failure' } } },
        { kind: 'action', value: { id: 'unknown-call', tool: 'run_command', args: { command: '=HYPERLINK("https://example.invalid")', args: ['fixture'], cwd: '.' } } },
      ],
    };
    let liveSession = structuredClone(auditSession);
    const reviewPage = await browser.newPage({ viewport: { width: 1450, height: 1000 }, acceptDownloads: true });
    const apiOps = [];
    reviewPage.on('request', (request) => {
      if (request.url().endsWith('/api/agent') && request.method() === 'POST') {
        const op = request.postDataJSON()?.op;
        apiOps.push(op);
      }
    });
    reviewPage.on('pageerror', (error) => errors.push(error.message));
    await reviewPage.addInitScript((id) => localStorage.setItem('shellix-session', id), auditSession.id);
    await reviewPage.route('**/api/agent', async (route) => {
      const request = route.request().postDataJSON();
      if (request.op === 'health') {
        await route.fulfill({ json: { enabled: true, workspace: '/fixture', commands: ['sh'], tools: [], commandPolicy: 'allowlist' } });
      } else if (request.op === 'list') {
        await route.fulfill({ json: { sessions: [{ id: liveSession.id, tool: 'shelliX', goal: liveSession.goal, status: liveSession.status }] } });
      } else if (request.op === 'session') {
        await route.fulfill({ json: structuredClone(liveSession) });
      } else {
        await route.fulfill({ status: 400, json: { error: 'Unexpected format-test operation: ' + request.op } });
      }
    });
    await reviewPage.goto(`${baseUrl}/webapps/shelliX/`);
    await reviewPage.waitForFunction(() => document.querySelector('#status').textContent.includes('Restored saved session'));
    await reviewPage.getByText('Sessions and execution settings', { exact: true }).click();

    const audit = await downloadFrom(reviewPage, reviewPage.locator('#export'));
    assert.equal(audit.name, 'shellix-shellix-format-fixture.json');
    assert.deepEqual(JSON.parse(audit.bytes.toString('utf8')), auditSession);
    await fs.writeFile(`${outputDir}/session-audit.json`, audit.bytes);

    assert.match(await reviewPage.locator('#output').textContent(), /fixture failure/);
    await reviewPage.locator('#history-query').fill('FORMAT_MARKER');
    const filtered = await downloadFrom(reviewPage, reviewPage.locator('#history-export'));
    const filteredReport = JSON.parse(filtered.bytes.toString('utf8'));
    assert.equal(filteredReport.format, 'shellix-history-report/v1');
    assert.equal(filteredReport.query, 'FORMAT_MARKER');
    assert.equal(filteredReport.results.length, 1);
    assert.equal(filteredReport.results[0].failed, false);
    assert.match(filteredReport.results[0].text, /FORMAT_MARKER success/);
    await fs.writeFile(`${outputDir}/filtered-history.json`, filtered.bytes);

    await reviewPage.locator('#history-query').fill('');
    await reviewPage.locator('#history-failed').check();
    await reviewPage.locator('#history-html-source').check();
    const offline = await downloadFrom(reviewPage, reviewPage.locator('#history-html'));
    const offlineHtml = offline.bytes.toString('utf8');
    assert.equal(offline.name, 'shellix.review.html');
    assert.doesNotMatch(offlineHtml, /<script[^>]+src=/i);
    assert.match(offlineHtml, /connect-src ['\"]none['\"]/);
    const packetText = offlineHtml.match(/<script id="review-data"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(packetText, 'offline report has an embedded review-data payload');
    const packet = JSON.parse(packetText);
    assert.equal(packet.format, 'suite-offline-review/v1');
    assert.equal(packet.items.filter((item) => item.failed).length, 1);
    assert.deepEqual(packet.source, auditSession);
    await fs.writeFile(`${outputDir}/offline-review.html`, offline.bytes);

    await reviewPage.locator('#history-inventory').click();
    await reviewPage.locator('#shell-inventory[open]').waitFor();
    const inventoryJson = await downloadFrom(reviewPage, reviewPage.locator('#shi-export'));
    const inventory = JSON.parse(inventoryJson.bytes.toString('utf8'));
    assert.equal(inventory.tool, 'shelliX');
    assert.deepEqual(inventory.items.map((row) => row.status), ['passed', 'failed', 'unknown']);
    await fs.writeFile(`${outputDir}/command-inventory.json`, inventoryJson.bytes);
    await reviewPage.locator('#shi-format').selectOption('csv');
    const inventoryCsv = await downloadFrom(reviewPage, reviewPage.locator('#shi-export'));
    const csv = inventoryCsv.bytes.toString('utf8');
    assert.match(csv, /"index","callId","tool","command"/);
    assert.ok(csv.includes("\"'=HYPERLINK(\"\"https://example.invalid\"\")\""), 'CSV export prefixes a formula-like command with an apostrophe');
    await fs.writeFile(`${outputDir}/command-inventory.csv`, inventoryCsv.bytes);
    await reviewPage.locator('#shi-close').click();

    await reviewPage.locator('#suite-quality-baseline-open').click();
    await reviewPage.locator('#qb-label').fill('Format fixture baseline');
    await reviewPage.locator('#qb-capture').click();
    await reviewPage.waitForFunction(() => document.querySelector('#qb-status').textContent.startsWith('Baseline captured'));
    const baseline = await downloadFrom(reviewPage, reviewPage.locator('#qb-export'));
    const baselineValue = JSON.parse(baseline.bytes.toString('utf8'));
    assert.equal(baselineValue.format, 'suite-quality-baseline/v1');
    assert.equal(baselineValue.label, 'Format fixture baseline');
    assert.equal(baselineValue.report.findings.length, 1);
    await fs.writeFile(`${outputDir}/quality-baseline.json`, baseline.bytes);
    await reviewPage.locator('#qb-close').click();

    liveSession = structuredClone(auditSession);
    liveSession.events = liveSession.events.filter((event) => event.value?.id !== 'failed-call');
    await reviewPage.locator('#refresh').click();
    await reviewPage.waitForFunction(() => !document.querySelector('#output').textContent.includes('fixture failure'));
    await reviewPage.locator('#suite-quality-baseline-open').click();
    await reviewPage.locator('#qb-file').setInputFiles({ name: baseline.name, mimeType: 'application/json', buffer: baseline.bytes });
    await reviewPage.waitForFunction(() => document.querySelector('#qb-count').textContent.includes('1 no longer reported'));
    assert.equal(await reviewPage.locator('#qb-items [data-status="removed"]').count(), 1);
    const comparison = await downloadFrom(reviewPage, reviewPage.locator('#qb-comparison-export'));
    const comparisonValue = JSON.parse(comparison.bytes.toString('utf8'));
    assert.equal(comparisonValue.format, 'suite-quality-comparison/v1');
    assert.equal(comparisonValue.counts.removed, 1);
    assert.equal(comparisonValue.items[0].status, 'removed');
    await fs.writeFile(`${outputDir}/quality-comparison.json`, comparison.bytes);
    assert.ok(apiOps.every((op) => ['health', 'list', 'session'].includes(op)));
    assert.deepEqual(errors, []);
    console.log('PASS shelliX session-audit JSON, filtered-history JSON, offline-review HTML, command-inventory JSON/CSV, and quality-baseline import/export/comparison; no runtime command was executed.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
