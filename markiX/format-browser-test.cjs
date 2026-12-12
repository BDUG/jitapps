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
    await page.goto(`${baseUrl}/webapps/markiX/`);

    const snapshot = () => page.evaluate(() => MarkixApp.snapshot());

    async function importFile(name, contents, expectedName = name.replace(/\.[^.]+$/, '')) {
      await page.locator('#file').setInputFiles({
        name, mimeType: name.endsWith('.json') ? 'application/json' : 'text/plain',
        buffer: Buffer.from(contents)
      });
      const expectedSyntax = name.endsWith('.rst') ? 'rst' : 'markdown';
      await page.waitForFunction(expected => {
        if (!window.MarkixApp) return false;
        const current = MarkixApp.snapshot();
        return current.syntax === expected.syntax && current.name === expected.name;
      }, {syntax: expectedSyntax, name: expectedName});
    }

    async function editParagraph(text) {
      await page.locator('#visual [aria-label="Paragraph text"]').first().fill(text);
      await page.waitForFunction(expected =>
        MarkixApp.snapshot().source.includes(expected), text);
    }

    async function exportFile(format, path) {
      await page.locator('#open-export').click();
      await page.locator('#format').selectOption(format);
      const downloadReady = page.waitForEvent('download');
      await page.locator('#doExport').click();
      const download = await downloadReady;
      await download.saveAs(path);
      await page.locator('[data-close="export-dialog"]').click();
      assert.ok((await fs.stat(path)).size > 0);
      return await fs.readFile(path, 'utf8');
    }

    const markdown = '# Markdown title\n\nOriginal paragraph.\n\n**Bold proof**\n\n- One\n- Two\n';
    await importFile('roundtrip.md', markdown);
    await editParagraph('Native Markdown edit');
    const markdownExport = await exportFile('native', '/tmp/markix-roundtrip.md');
    assert.match(markdownExport, /^# Markdown title/m);
    assert.match(markdownExport, /Native Markdown edit/);
    assert.match(markdownExport, /\*\*Bold proof\*\*/);
    assert.match(markdownExport, /- One[\s\S]*- Two/);
    await importFile('markix-roundtrip.md', markdownExport);
    assert.equal((await snapshot()).source, markdownExport);
    assert.equal(await page.locator('#visual h1').textContent(), 'Markdown title');
    assert.equal(await page.locator('#visual strong').textContent(), 'Bold proof');

    const rst = 'RST title\n=========\n\nOriginal paragraph.\n\n**Bold proof**\n\nItems\n-----\n\n- One\n- Two\n';
    await importFile('roundtrip.rst', rst);
    await editParagraph('Native RST edit');
    const rstExport = await exportFile('native', '/tmp/markix-roundtrip.rst');
    assert.match(rstExport, /^RST title\n=+/);
    assert.match(rstExport, /Native RST edit/);
    assert.match(rstExport, /\*\*Bold proof\*\*/);
    assert.match(rstExport, /- One[\s\S]*- Two/);
    await importFile('markix-roundtrip.rst', rstExport);
    assert.equal((await snapshot()).syntax, 'rst');
    assert.equal((await snapshot()).source, rstExport);
    assert.equal(await page.locator('#visual h1').textContent(), 'RST title');
    assert.equal(await page.locator('#visual strong').textContent(), 'Bold proof');

    const project = {
      format: 'markix-project', version: 1, name: 'JSON source', syntax: 'markdown',
      source: '# JSON heading\n\nOriginal paragraph.\n\n- Item\n'
    };
    await importFile('json-input.json', JSON.stringify(project), project.name);
    await editParagraph('Native JSON edit');
    const stateBeforeExport = await snapshot();
    const jsonExport = await exportFile('json', '/tmp/markix-roundtrip.json');
    assert.deepEqual(JSON.parse(jsonExport), stateBeforeExport);
    await importFile('markix-roundtrip.json', jsonExport, project.name);
    assert.deepEqual(await snapshot(), stateBeforeExport);
    assert.equal(await page.locator('#visual h1').textContent(), 'JSON heading');
    assert.match((await snapshot()).source, /Native JSON edit/);

    await page.locator('#open-export').click();
    await page.locator('#format').selectOption('html');
    const htmlDownloadReady = page.waitForEvent('download');
    await page.locator('#doExport').click();
    const htmlDownload = await htmlDownloadReady;
    const html = await fs.readFile(await htmlDownload.path(), 'utf8');
    assert.match(html, /Native JSON edit/);
    assert.doesNotMatch(html, /<script\b/i);
    await page.locator('[data-close="export-dialog"]').click();

    await page.locator('#file').setInputFiles({
      name: 'text-only.txt', mimeType: 'text/plain', buffer: Buffer.from('Plain text import only.')
    });
    await page.waitForFunction(() => MarkixApp.snapshot().name === 'text-only');
    assert.equal((await snapshot()).syntax, 'markdown');
    assert.equal((await snapshot()).source, 'Plain text import only.');
    assert.equal(await page.locator('#format option[value="txt"]').count(), 0);
    const beforeInvalid = await snapshot();
    await page.locator('#file').setInputFiles({
      name: 'reading-copy.html', mimeType: 'text/html', buffer: Buffer.from('<h1>Not an import format</h1>')
    });
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Import failed'));
    assert.deepEqual(await snapshot(), beforeInvalid);

    assert.deepEqual(errors, []);
    console.log('PASS markiX formats: Markdown, RST and native JSON import → native edit → export → reopen preserve tested content; HTML is a safe export-only reading copy and TXT is import-only.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
