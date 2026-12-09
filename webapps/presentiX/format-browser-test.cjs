'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8031';
const outputDir = process.env.OUTPUT_DIR || '/tmp/presentix-format';

async function exportJson(page) {
  const pending = page.waitForEvent('download');
  await page.locator('#backup').click();
  const download = await pending;
  assert.ok(download.suggestedFilename().endsWith('.presentix.json'));
  return fs.readFile(await download.path());
}

async function importJson(page, bytes, name = 'presentation.presentix.json') {
  await page.locator('#file').setInputFiles({
    name,
    mimeType: 'application/json',
    buffer: bytes,
  });
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'Presentation imported.');
}

(async () => {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, acceptDownloads: true });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${baseUrl}/webapps/presentiX/`);
    await page.evaluate(() => localStorage.removeItem('presentix-deck'));
    await page.reload();
    await page.locator('#addText').click();
    await page.locator('#text').fill('A portable slide title');
    await page.locator('#notes').fill('Keep these speaker notes with the slide.');
    await page.locator('#name').fill('Editable deck format fixture');
    await page.locator('#name').dispatchEvent('change');
    const baseline = await page.evaluate(() => JSON.parse(JSON.stringify(deck)));

    const json = await exportJson(page);
    const serialized = JSON.parse(json.toString('utf8'));
    assert.deepEqual(serialized, baseline);
    assert.ok(serialized.slides[0].elements.some((element) => element.text === 'A portable slide title'));
    assert.equal(serialized.slides[0].notes, 'Keep these speaker notes with the slide.');
    await fs.writeFile(`${outputDir}/deck.presentix.json`, json);

    // Import replaces the working deck with the validated package. A subsequent
    // native edit must survive another JSON export and reopen.
    await page.locator('#notes').fill('Temporary edit, replaced by JSON import.');
    await page.locator('#slideTitle').fill('Temporary title');
    await importJson(page, json);
    assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(deck))), baseline);
    assert.equal(await page.locator('#slideTitle').inputValue(), baseline.slides[0].title);
    assert.equal(await page.locator('#notes').inputValue(), 'Keep these speaker notes with the slide.');

    await page.locator('#notes').fill('Reviewed notes after JSON import.');
    const edited = await page.evaluate(() => JSON.parse(JSON.stringify(deck)));
    const editedJson = await exportJson(page);
    assert.deepEqual(JSON.parse(editedJson.toString('utf8')), edited);
    await fs.writeFile(`${outputDir}/deck-edited.presentix.json`, editedJson);
    await importJson(page, editedJson, 'deck-edited.presentix.json');
    assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(deck))), edited);
    assert.equal(edited.slides[0].notes, 'Reviewed notes after JSON import.');
    assert.deepEqual(errors, []);
    console.log('PASS presentiX native JSON full-deck import/edit/export/reopen preserves slide order, editable objects, text, dimensions and speaker notes.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
