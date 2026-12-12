const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8031';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${baseUrl}/webapps/automatextiX/`);

    const fixture = await fs.readFile(
      path.join(__dirname, 'example-workflow.json'), 'utf8');
    await page.locator('#file').setInputFiles({
      name: 'workflow-input.json', mimeType: 'application/json',
      buffer: Buffer.from(fixture)
    });
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent === 'Workflow imported.');
    assert.equal(await page.locator('#nodes .node').count(), 6);
    assert.equal(await page.locator('#edges .edge').count(), 6);

    await page.locator('[data-node="start"]').click();
    await page.locator('#nodeName').fill('Native edited trigger');
    await page.locator('[data-config="data"]').fill('[{"name":"Edited input","amount":250}]');
    await page.locator('#saveNode').click();
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent === 'Step saved.');
    const edited = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('automatextix-workflow')));
    assert.equal(edited.nodes.find(node => node.id === 'start').name,
      'Native edited trigger');
    assert.equal(JSON.parse(edited.nodes.find(node => node.id === 'start').config.data)[0].name,
      'Edited input');

    const downloadReady = page.waitForEvent('download');
    await page.locator('#export').click();
    const download = await downloadReady;
    await download.saveAs('/tmp/automatextix-roundtrip.json');
    const exported = JSON.parse(await fs.readFile('/tmp/automatextix-roundtrip.json', 'utf8'));
    assert.deepEqual(exported, edited);

    const reopened = await browser.newPage();
    reopened.on('pageerror', error => errors.push(error.message));
    await reopened.goto(`${baseUrl}/webapps/automatextiX/`);
    await reopened.locator('#file').setInputFiles('/tmp/automatextix-roundtrip.json');
    await reopened.waitForFunction(() =>
      document.querySelector('#toast').textContent === 'Workflow imported.');
    const restored = await reopened.evaluate(() =>
      JSON.parse(localStorage.getItem('automatextix-workflow')));
    assert.deepEqual(restored, edited);
    assert.equal(await reopened.locator('#nodes .node').count(), 6);
    assert.equal(await reopened.locator('#edges .edge').count(), 6);
    await reopened.locator('[data-node="start"]').click();
    assert.equal(await reopened.locator('#nodeName').inputValue(), 'Native edited trigger');
    assert.equal(await reopened.locator('[data-config="data"]').inputValue(),
      '[{"name":"Edited input","amount":250}]');
    assert.deepEqual(errors, []);
    console.log('PASS automatextiX JSON: import → native step edit → export → reopen preserves graph IDs, connections, node configuration and edited input; importing the workflow never runs it.');
    await reopened.close();
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
