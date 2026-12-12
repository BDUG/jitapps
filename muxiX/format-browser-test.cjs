const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto((process.env.BASE_URL || 'http://127.0.0.1:8000') + '/webapps/muxiX/');
    await page.waitForFunction(() => window.MuxixApp && !window.MuxixApp.isBusy());

    await page.locator('#add-task').click();
    await page.locator('#goal').fill('Format fixture schedule');
    await page.locator('#goal').press('Tab');
    await page.locator('#queue-task').click();
    const wallClock = await page.evaluate(() => {
      const date = new Date(Date.now() + 10 * 60_000);
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
      return local.toISOString().slice(0, 16);
    });
    await page.locator('#schedule-at').fill(wallClock);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#schedule-task').click();
    await page.waitForFunction(() => MuxixApp.snapshot().tasks[0]?.status === 'scheduled');

    async function exportBoard() {
      const download = page.waitForEvent('download');
      await page.locator('#export').click();
      const file = await download;
      assert.equal(file.suggestedFilename(), 'muxix-task-board.json');
      return Buffer.from(await fs.readFile(await file.path()));
    }

    async function importBoard(bytes, marker) {
      await page.locator('#board-name').fill(marker);
      await page.locator('#board-name').press('Tab');
      await page.locator('#file').setInputFiles({
        name: 'muxix-task-board.json',
        mimeType: 'application/json',
        buffer: bytes,
      });
      await page.waitForFunction(value => MuxixApp.snapshot().name !== value, marker);
    }

    const firstExport = await exportBoard();
    const firstBoard = JSON.parse(firstExport.toString('utf8'));
    assert.equal(firstBoard.tasks[0].status, 'scheduled');
    await importBoard(firstExport, 'Changed before first import');
    let imported = await page.evaluate(() => MuxixApp.snapshot());
    assert.equal(imported.tasks[0].status, 'draft');
    assert.equal(imported.tasks[0].scheduledAt, '');
    assert.equal(imported.tasks[0].scheduleApprovedAt, '');
    assert.match(imported.tasks[0].importNote, /never auto-run/);

    await page.locator('#goal').fill('Native edit after JSON import');
    await page.locator('#goal').press('Tab');
    const edited = await page.evaluate(() => MuxixApp.snapshot());
    assert.equal(edited.tasks[0].goal, 'Native edit after JSON import');

    const secondExport = await exportBoard();
    assert.deepEqual(JSON.parse(secondExport.toString('utf8')), edited);
    await importBoard(secondExport, 'Changed before reopen');
    const reopened = await page.evaluate(() => MuxixApp.snapshot());
    assert.deepEqual(reopened, edited, 'JSON preserves the edited board after reopen');
    assert.deepEqual(errors, []);
    console.log('PASS muxiX JSON: import → native edit → export → reopen; scheduled work imports as a draft and never auto-runs.');
    await context.close();
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
