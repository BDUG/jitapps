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
    await page.goto(`${baseUrl}/webapps/codeiX/`);
    await page.evaluate(() => localStorage.removeItem('codeix-project'));
    await page.reload();

    const inputs = [
      {name: 'index.html', mimeType: 'text/html', content: '<!doctype html><h1>Imported HTML</h1>\n'},
      {name: 'styles.css', mimeType: 'text/css', content: 'body { color: #333; }\n'},
      {name: 'app.js', mimeType: 'text/javascript', content: 'export const value = 1;\n'}
    ];
    await page.locator('#files').setInputFiles(inputs.map(file => ({
      name: file.name, mimeType: file.mimeType, buffer: Buffer.from(file.content)
    })));
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent.startsWith('Imported 3 files'));

    async function editFile(path, contents) {
      await page.locator(`#tree button[data-path="${path}"]`).click();
      await page.locator('#editor').fill(contents);
      assert.equal(await page.locator('#editor').inputValue(), contents);
    }

    async function downloadActive(path) {
      const downloadReady = page.waitForEvent('download');
      await page.locator('#downloadFile').click();
      const download = await downloadReady;
      assert.equal(download.suggestedFilename(), path.split('/').at(-1));
      await fs.mkdir('/tmp/codeix-format-roundtrip', {recursive: true});
      const output = `/tmp/codeix-format-roundtrip/${path.split('/').at(-1)}`;
      await download.saveAs(output);
      return output;
    }

    const editedFiles = [
      ['index.html', '<!doctype html><h1>Native HTML edit</h1>\n'],
      ['styles.css', 'body { color: #146; }\n'],
      ['app.js', 'export const value = 42;\n']
    ];
    for (const [path, content] of editedFiles) {
      await editFile(path, content);
      const output = await downloadActive(path);
      assert.equal(await fs.readFile(output, 'utf8'), content);
      page.once('dialog', dialog => dialog.accept());
      await page.locator('#files').setInputFiles(output);
      await page.waitForFunction(() =>
        document.querySelector('#toast').textContent.startsWith('Imported 1 files'));
      assert.equal(await page.locator('#editor').inputValue(), content);
    }

    const baseline = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('codeix-project')).project);
    const jsonReady = page.waitForEvent('download');
    await page.locator('#backup').click();
    const jsonDownload = await jsonReady;
    await jsonDownload.saveAs('/tmp/codeix-roundtrip.json');
    assert.deepEqual(JSON.parse(await fs.readFile('/tmp/codeix-roundtrip.json', 'utf8')),
      baseline);
    await page.locator('#projectFile').setInputFiles('/tmp/codeix-roundtrip.json');
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent.includes('Project opened.'));
    assert.deepEqual(await page.evaluate(() =>
      JSON.parse(localStorage.getItem('codeix-project')).project), baseline);

    const zipReady = page.waitForEvent('download');
    await page.locator('#export').click();
    const zipDownload = await zipReady;
    const zipPath = `/tmp/${zipDownload.suggestedFilename()}`;
    await zipDownload.saveAs(zipPath);
    const zipBaseline = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('codeix-project')).project);
    await editFile('index.html', '<h1>Temporary mutation</h1>\n');
    await page.locator('#projectFile').setInputFiles(zipPath);
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent.includes('Project opened.'));
    assert.deepEqual(await page.evaluate(() =>
      JSON.parse(localStorage.getItem('codeix-project')).project), zipBaseline);

    assert.deepEqual(errors, []);
    console.log('PASS codeiX formats: imported HTML/CSS/JS source survives native edits, individual file download/reimport, JSON backup reopen and ZIP reopen with exact file paths and contents.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
