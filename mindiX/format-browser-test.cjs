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
    await page.goto(`${baseUrl}/webapps/mindiX/`);
    await page.evaluate(() => localStorage.removeItem('mindix-map'));
    await page.reload();

    const fixture = await page.evaluate(() => {
      const map = Mindix.starter();
      map.name = 'Imported map';
      map.relationships = [{id: 'relation-1', source: 'discover', target: 'shape',
        label: 'supports', color: '#796187', style: 'dashed', width: 2}];
      map.nodes.find(node => node.id === 'discover').notes = 'Original notes';
      return JSON.stringify(Mindix.validate(map));
    });
    await page.locator('#file').setInputFiles({
      name: 'mind-map.json', mimeType: 'application/json', buffer: Buffer.from(fixture)
    });
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent.includes('Mind map opened.'));
    assert.equal(await page.locator('#topics .topic').count(), 8);

    await page.locator('#outline .topic-name[data-topic="discover"]').click();
    await page.locator('#text').fill('Native edited topic');
    await page.locator('#notes').fill('Native edited notes');
    await page.locator('#owner').fill('Ada');
    await page.locator('#owner').dispatchEvent('change');
    const edited = await page.evaluate(() => JSON.parse(JSON.stringify(model)));
    const editedTopic = edited.nodes.find(node => node.id === 'discover');
    assert.equal(editedTopic.text, 'Native edited topic');
    assert.equal(editedTopic.notes, 'Native edited notes');
    assert.equal(editedTopic.owner, 'Ada');
    assert.equal(edited.relationships[0].label, 'supports');

    const downloadReady = page.waitForEvent('download');
    await page.locator('#backup').click();
    const download = await downloadReady;
    await download.saveAs('/tmp/mindix-roundtrip.mindix.json');
    const json = JSON.parse(await fs.readFile('/tmp/mindix-roundtrip.mindix.json', 'utf8'));
    assert.deepEqual(json, edited);

    await page.locator('#name').fill('Mutation before reopen');
    await page.locator('#name').dispatchEvent('change');
    await page.locator('#file').setInputFiles('/tmp/mindix-roundtrip.mindix.json');
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent.includes('Mind map opened.'));
    assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(model))), edited);
    await page.locator('#outline .topic-name[data-topic="discover"]').click();
    assert.equal(await page.locator('#text').inputValue(), 'Native edited topic');
    assert.equal(await page.locator('#notes').inputValue(), 'Native edited notes');
    assert.deepEqual(errors, []);
    console.log('PASS mindiX JSON: import → native topic, note and owner edits → JSON backup → reopen preserves hierarchy, relationships and full task details.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
