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
    await page.goto(`${baseUrl}/webapps/graphiX/`);
    await page.evaluate(() => localStorage.removeItem('graphix-document'));
    await page.reload();

    await page.locator('#file').setInputFiles({
      name: 'editable.svg', mimeType: 'image/svg+xml',
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect id="sample" x="10" y="10" width="80" height="40" fill="#123456" stroke="#000000"/></svg>')
    });
    await page.waitForFunction(() => document.querySelector('#name').value === 'editable');
    await page.locator('#layers button').click();
    assert.equal(await page.locator('#objectWidth').inputValue(), '80');
    await page.locator('#fill').fill('#654321');
    await page.locator('#fill').dispatchEvent('change');
    assert.equal(await page.locator('#artboard rect').getAttribute('fill'), '#654321');

    const svgReady = page.waitForEvent('download');
    await page.locator('#export').click();
    const svgDownload = await svgReady;
    const svgBytes = await fs.readFile(await svgDownload.path());
    assert.match(svgBytes.toString(), /#654321/);
    await page.locator('#file').setInputFiles({
      name: 'reopened.svg', mimeType: 'image/svg+xml', buffer: svgBytes
    });
    await page.waitForFunction(() => document.querySelector('#name').value === 'reopened');
    assert.equal(await page.locator('#artboard rect').getAttribute('fill'), '#654321');
    assert.equal(await page.locator('#artboard rect').getAttribute('width'), '80');

    const pngReady = page.waitForEvent('download');
    await page.locator('#png').click();
    const pngDownload = await pngReady;
    const pngBytes = await fs.readFile(await pngDownload.path());
    assert.equal(pngBytes.readUInt32BE(0), 0x89504e47);
    assert.equal(pngBytes.readUInt32BE(16), 200);
    assert.equal(pngBytes.readUInt32BE(20), 100);
    assert.deepEqual(await page.evaluate(async base64 => {
      const blob = await (await fetch('data:image/png;base64,' + base64)).blob();
      const image = await createImageBitmap(blob);
      return {width: image.width, height: image.height};
    }, pngBytes.toString('base64')), {width: 200, height: 100});

    assert.deepEqual(errors, []);
    console.log('PASS graphiX SVG/PNG: import → native fill edit → SVG export → reopen preserves supported shape/style; PNG is decoded at the exact artboard dimensions.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
