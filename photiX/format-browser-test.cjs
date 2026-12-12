'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8000';
const outputDir = process.env.OUTPUT_DIR || '/tmp/photix-format';
const expectedColor = [40, 115, 185];

function closeColor(actual, expected, tolerance) {
  return expected.every((channel, index) => Math.abs(actual[index] - channel) <= tolerance);
}

async function importFile(page, filename, content, mimeType) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
  const expectedName = filename.endsWith('.json')
    ? JSON.parse(buffer.toString('utf8')).name
    : filename.replace(/\.[^.]+$/, '');
  await page.locator('#file').setInputFiles({
    name: filename,
    mimeType,
    buffer,
  });
  await page.waitForFunction((name) => window.SuiteAgentAdapter?.ready && !SuiteAgentAdapter.isBusy() && SuiteAgentAdapter.snapshot().name === name, expectedName);
}

async function applyFill(page) {
  await page.locator('#scope').selectOption('whole');
  await page.locator('#effect').selectOption('fill');
  await page.locator('#color').fill('#2873b9');
  await page.locator('#apply').click();
  await page.waitForFunction(() => SuiteAgentAdapter.snapshot().operations.length > 0 && !SuiteAgentAdapter.isBusy());
}

async function exportFile(page, format, destination) {
  await page.locator('#format').selectOption(format);
  const pending = page.waitForEvent('download');
  await page.locator('#export').click();
  const download = await pending;
  const extension = format === 'jpeg' ? '.jpg' : '.' + format;
  assert.ok(download.suggestedFilename().endsWith(extension));
  await download.saveAs(destination);
}

async function pixel(page) {
  return page.evaluate(() => [...document.querySelector('#image').getContext('2d').getImageData(5, 5, 1, 1).data]);
}

(async () => {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(baseUrl + '/webapps/photiX/');
    await page.evaluate(() => localStorage.removeItem('photix-project'));
    await page.reload();
    await page.waitForFunction(() => window.SuiteAgentAdapter?.ready);

    const images = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 12;
      const context = canvas.getContext('2d');
      context.fillStyle = '#d1e2f3';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#28415a';
      context.fillRect(0, 0, 8, 6);
      return Object.fromEntries(['png', 'jpeg', 'webp'].map((format) => {
        const url = canvas.toDataURL('image/' + format, 0.96);
        return [format, { mimeType: 'image/' + format, base64: url.split(',')[1] }];
      }));
    });

    for (const [format, extension] of [['png', 'png'], ['jpeg', 'jpg'], ['webp', 'webp']]) {
      const image = images[format];
      await importFile(page, 'source.' + extension, Buffer.from(image.base64, 'base64'), image.mimeType);
      let snapshot = await page.evaluate(() => SuiteAgentAdapter.snapshot());
      assert.equal(snapshot.width, 16, format + ' import width');
      assert.equal(snapshot.height, 12, format + ' import height');
      assert.equal(snapshot.operations.length, 0, format + ' import starts with an empty recipe');
      await applyFill(page);
      await exportFile(page, format, path.join(outputDir, 'roundtrip-' + format + '.' + extension));
      await importFile(page, 'roundtrip-' + format + '.' + extension, await fs.readFile(path.join(outputDir, 'roundtrip-' + format + '.' + extension)), image.mimeType);
      snapshot = await page.evaluate(() => SuiteAgentAdapter.snapshot());
      assert.equal(snapshot.width, 16, format + ' reopen width');
      assert.equal(snapshot.height, 12, format + ' reopen height');
      assert.equal(snapshot.operations.length, 0, format + ' reimported raster is flattened');
      assert.ok(closeColor(await pixel(page), [...expectedColor, 255], format === 'png' ? 0 : 20), format + ' output pixel');
    }

    await importFile(page, 'source.png', Buffer.from(images.png.base64, 'base64'), 'image/png');
    await applyFill(page);
    await page.locator('#name').fill('photiX JSON round trip');
    await page.locator('#name').dispatchEvent('change');
    await exportFile(page, 'json', path.join(outputDir, 'project.json'));
    const originalJson = JSON.parse(await fs.readFile(path.join(outputDir, 'project.json'), 'utf8'));
    assert.equal(originalJson.width, 16);
    assert.equal(originalJson.height, 12);
    assert.equal(originalJson.operations.length, 1);
    const originalImage = originalJson.image;

    await importFile(page, 'project.json', await fs.readFile(path.join(outputDir, 'project.json')), 'application/json');
    let project = await page.evaluate(() => SuiteAgentAdapter.snapshot());
    assert.equal(project.name, 'photiX JSON round trip');
    assert.equal(project.image, originalImage);
    assert.equal(project.operations.length, 1);
    await page.locator('#scope').selectOption('whole');
    await page.locator('#effect').selectOption('brightness');
    await page.locator('#strength').fill('125');
    await page.locator('#apply').click();
    await page.waitForFunction(() => SuiteAgentAdapter.snapshot().operations.length === 2 && !SuiteAgentAdapter.isBusy());
    await exportFile(page, 'json', path.join(outputDir, 'project-edited.json'));
    await importFile(page, 'edited-project.json', await fs.readFile(path.join(outputDir, 'project-edited.json')), 'application/json');
    project = await page.evaluate(() => SuiteAgentAdapter.snapshot());
    assert.equal(project.name, 'photiX JSON round trip');
    assert.equal(project.width, 16);
    assert.equal(project.height, 12);
    assert.equal(project.image, originalImage);
    assert.equal(project.operations.length, 2);
    assert.equal(project.operations[0].type, 'fill');
    assert.equal(project.operations[1].type, 'brightness');
    assert.deepEqual(errors, []);
    console.log('PASS photiX PNG/JPEG/WebP: import → native fill → same-format export → reimport preserves dimensions and decoded output; JSON preserves source pixels and recipe through import → edit → export → reopen.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
