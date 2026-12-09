const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs/promises');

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
    await page.goto(`${baseUrl}/webapps/textiX/`);

    async function importText(name, mimeType, body, expectedName = name.replace(/\.[^.]+$/, '')) {
      await page.locator('#file').setInputFiles({
        name, mimeType, buffer: Buffer.from(body)
      });
      await page.waitForFunction(expected =>
        document.querySelector('#name').value === expected, expectedName);
    }

    async function addNativeEdit() {
      await page.locator('#editor').click();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Native edit marker');
      await page.waitForFunction(() =>
        document.querySelector('#editor').innerText.includes('Native edit marker'));
    }

    async function exportAndReopen(format, outputPath) {
      const savedDocumentName = await page.locator('#name').inputValue();
      await page.locator('#exportFormat').selectOption(format);
      const downloadReady = page.waitForEvent('download');
      await page.locator('#export').click();
      const download = await downloadReady;
      await download.saveAs(outputPath);
      assert.ok((await fs.stat(outputPath)).size > 0, `${format} export is empty`);
      await page.locator('#file').setInputFiles(outputPath);
      const outputName = outputPath.split('/').pop().replace(/\.[^.]+$/, '');
      await page.waitForFunction(expected =>
        document.querySelector('#name').value === expected,
      format === 'json' ? savedDocumentName : outputName);
    }

    await importText('json-input.json', 'application/json', JSON.stringify({
      name: 'JSON source',
      html: '<h2>JSON heading</h2><p><strong>JSON bold</strong></p><table><tbody><tr><td>JSON cell</td></tr></tbody></table>'
    }), 'JSON source');
    await addNativeEdit();
    await exportAndReopen('json', '/tmp/textix-format-roundtrip.json');
    assert.equal(await page.locator('#editor h2').textContent(), 'JSON heading');
    assert.ok((await page.locator('#editor strong').allTextContents()).includes('JSON bold'));
    assert.equal(await page.locator('#editor td').textContent(), 'JSON cell');
    assert.match(await page.locator('#editor').innerText(), /Native edit marker/);
    assert.equal(await page.locator('#name').inputValue(), 'JSON source');

    await importText('html-input.html', 'text/html',
      '<!doctype html><title>HTML source</title><h1>HTML heading</h1><p><strong>HTML bold</strong></p>');
    await addNativeEdit();
    await exportAndReopen('html', '/tmp/textix-format-roundtrip.html');
    assert.equal(await page.locator('#editor h1').textContent(), 'HTML heading');
    assert.ok((await page.locator('#editor strong').allTextContents()).includes('HTML bold'));
    assert.match(await page.locator('#editor').innerText(), /Native edit marker/);

    await importText('markdown-input.md', 'text/markdown',
      '# Markdown heading\n\n**Markdown bold**\n\n- first\n- second');
    await addNativeEdit();
    await exportAndReopen('md', '/tmp/textix-format-roundtrip.md');
    assert.equal(await page.locator('#editor h1').textContent(), 'Markdown heading');
    assert.ok((await page.locator('#editor strong').allTextContents()).includes('Markdown bold'));
    assert.ok(await page.locator('#editor li').count() >= 2);
    assert.match(await page.locator('#editor').innerText(), /first[\s\S]*second/);
    assert.match(await page.locator('#editor').innerText(), /Native edit marker/);

    await importText('plain-input.txt', 'text/plain', 'First line\nSecond line');
    await addNativeEdit();
    await exportAndReopen('txt', '/tmp/textix-format-roundtrip.txt');
    assert.match(await page.locator('#editor').innerText(), /First line/);
    assert.match(await page.locator('#editor').innerText(), /Second line/);
    assert.match(await page.locator('#editor').innerText(), /Native edit marker/);
    assert.equal(await page.locator('#editor h1,#editor h2,#editor strong,#editor table').count(), 0);

    assert.deepEqual(errors, []);
    console.log('PASS textiX formats: JSON and HTML rich content, Markdown headings/lists, and plain-text values survive import → native edit → export → reopen within each format’s documented limits.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
