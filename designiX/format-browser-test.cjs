'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8031';
const outputDir = process.env.OUTPUT_DIR || '/tmp/designix-format';

function closeColor(actual, expected, tolerance = 0) {
  return expected.every((channel, index) => Math.abs(actual[index] - channel) <= tolerance);
}

async function exportFile(page, format, filename) {
  if (!await page.locator('#exportDialog').evaluate((dialog) => dialog.open)) {
    await page.locator('#export').click();
  }
  await page.locator('#exportFormat').selectOption(format);
  await page.locator('#exportScale').selectOption('1');
  const pending = page.waitForEvent('download');
  await page.locator('#doExport').click();
  const download = await pending;
  assert.ok(download.suggestedFilename().endsWith(filename));
  const path = await download.path();
  const bytes = await fs.readFile(path);
  await page.waitForFunction(() => !DesignixApp.isBusy());
  await page.locator('[data-close="exportDialog"]').click();
  return bytes;
}

async function importProject(page, bytes, name = 'project.json') {
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('#import').click();
  await page.locator('#suite-load-source').waitFor({ state: 'visible' });
  await page.locator('#suite-load-local').click();
  const chooser = await chooserPromise;
  await chooser.setFiles({
    name,
    mimeType: 'application/json',
    buffer: bytes,
  });
  await page.waitForFunction((expectedName) =>
    DesignixApp.ready && !DesignixApp.isBusy() && DesignixApp.snapshot().name === expectedName,
  JSON.parse(bytes.toString('utf8')).name);
}

async function decodeRaster(page, bytes, mimeType, points) {
  return page.evaluate(async ({ base64, type, samples }) => {
    const blob = await (await fetch(`data:${type};base64,${base64}`)).blob();
    const image = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = samples.map(({ x, y }) => [...context.getImageData(x, y, 1, 1).data]);
    image.close();
    return { width: canvas.width, height: canvas.height, pixels };
  }, {
    base64: bytes.toString('base64'),
    type: mimeType,
    samples: points,
  });
}

(async () => {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${baseUrl}/webapps/designiX/`);
    await page.evaluate(() => localStorage.removeItem('designix-project-v1'));
    await page.reload();
    await page.waitForFunction(() => DesignixApp.ready);

    await page.evaluate(async () => {
      const design = Designix.blank({ name: 'Design format fixture', width: 80, height: 60 });
      design.pages[0].name = 'Warm cover';
      design.pages[0].background = '#123456';
      design.pages[0].elements = [
        Designix.element('rect', {
          id: 'cover-mark', name: 'Cover mark', x: 8, y: 8, width: 24, height: 20,
          fill: '#d05020', stroke: '#d05020', strokeWidth: 0, radius: 0,
        }),
        Designix.element('text', {
          id: 'cover-title', name: 'Cover title', x: 8, y: 34, width: 68, height: 20,
          fill: '#ffffff', stroke: '#ffffff', strokeWidth: 0, text: 'Portable design',
          fontSize: 10, fontFamily: 'Arial', fontWeight: 700,
        }),
      ];
      const second = Designix.copy(design.pages[0]);
      second.id = Designix.uid();
      second.name = 'Blue back';
      second.background = '#abcdef';
      second.elements = [Designix.element('ellipse', {
        id: 'back-mark', name: 'Back mark', x: 40, y: 18, width: 20, height: 20,
        fill: '#2873b9', stroke: '#2873b9', strokeWidth: 0,
      })];
      design.pages.push(second);
      design.brand = { colors: ['#d05020', '#123456'], headingFont: 'Georgia', bodyFont: 'Verdana' };
      await DesignixApp.apply(design);
    });

    const initial = await page.evaluate(() => DesignixApp.snapshot());

    // Native JSON is the editable complete-project format. Change it in the editor,
    // then verify that the edited export imports back to the same canonical project.
    const initialJson = await exportFile(page, 'json', '.json');
    assert.deepEqual(JSON.parse(initialJson.toString('utf8')), initial);
    await importProject(page, initialJson);
    await page.getByRole('button', { name: 'Select layer Cover mark', exact: true }).click();
    await page.locator('[data-prop="fill"]').fill('#42a56a');
    await page.locator('[data-prop="fill"]').dispatchEvent('change');
    let edited = await page.evaluate(() => DesignixApp.snapshot());
    assert.equal(edited.pages[0].elements[0].fill, '#42a56a');
    const editedJson = await exportFile(page, 'json', '.json');
    await fs.writeFile(`${outputDir}/design.json`, editedJson);
    await importProject(page, editedJson, 'design.json');
    assert.deepEqual(await page.evaluate(() => DesignixApp.snapshot()), JSON.parse(editedJson.toString('utf8')));
    edited = await page.evaluate(() => DesignixApp.snapshot());
    assert.deepEqual(edited.brand, { colors: ['#d05020', '#123456'], headingFont: 'Georgia', bodyFont: 'Verdana' });
    assert.deepEqual(edited.pages.map((item) => item.name), ['Warm cover', 'Blue back']);

    // Brand-kit JSON round-trips the palette and type pair independently.
    await page.locator('[data-tab="brand"]').click();
    const brandJson = await (async () => {
      const pending = page.waitForEvent('download');
      await page.locator('#exportBrand').click();
      const download = await pending;
      assert.ok(download.suggestedFilename().endsWith('.brand.json'));
      return fs.readFile(await download.path());
    })();
    const brandKit = JSON.parse((await brandJson).toString('utf8'));
    assert.deepEqual(brandKit, { format: 'designix-brand/v1', brand: edited.brand });
    await page.locator('#headingFont').selectOption('Impact');
    await page.locator('#bodyFont').selectOption('Courier New');
    const chooserPromise = page.waitForEvent('filechooser');
    await page.locator('#importBrand').click();
    await page.locator('#suite-load-source').waitFor({ state: 'visible' });
    await page.locator('#suite-load-local').click();
    const chooser = await chooserPromise;
    await chooser.setFiles({ name: 'brand.json', mimeType: 'application/json', buffer: await brandJson });
    await page.waitForFunction(() => !DesignixApp.isBusy() && DesignixApp.snapshot().brand.headingFont === 'Georgia');
    assert.deepEqual((await page.evaluate(() => DesignixApp.snapshot())).brand, edited.brand);

    // SVG is a static current-page export. Inspect the document semantics directly.
    const svg = await exportFile(page, 'svg', '.svg');
    const svgFacts = await page.evaluate((source) => {
      const document = new DOMParser().parseFromString(source, 'image/svg+xml');
      return {
        root: document.documentElement.localName,
        width: document.documentElement.getAttribute('width'),
        height: document.documentElement.getAttribute('height'),
        title: document.querySelector('title')?.textContent,
        background: document.querySelector('rect[width="80"][height="60"]')?.getAttribute('fill'),
        mark: document.querySelector('[data-object="cover-mark"] rect')?.getAttribute('fill'),
        textLines: [...document.querySelectorAll('[data-object="cover-title"] tspan')].map((line) => line.textContent),
      };
    }, svg.toString('utf8'));
    assert.deepEqual(svgFacts, {
      root: 'svg', width: '80', height: '60', title: 'Design format fixture · Warm cover',
      background: '#123456', mark: '#42a56a', textLines: ['Portable', 'design'],
    });

    // Raster formats preserve the current page dimensions and representative pixels.
    for (const [format, extension, mimeType, tolerance] of [
      ['png', '.png', 'image/png', 0],
      ['jpeg', '.jpg', 'image/jpeg', 24],
      ['webp', '.webp', 'image/webp', 18],
    ]) {
      const raster = await exportFile(page, format, extension);
      const decoded = await decodeRaster(page, raster, mimeType, [{ x: 2, y: 2 }, { x: 12, y: 12 }]);
      assert.equal(decoded.width, 80, `${format} width`);
      assert.equal(decoded.height, 60, `${format} height`);
      assert.ok(closeColor(decoded.pixels[0], [18, 52, 86, 255], tolerance), `${format} background pixel: ${decoded.pixels[0]}`);
      assert.ok(closeColor(decoded.pixels[1], [66, 165, 106, 255], tolerance), `${format} edited shape pixel: ${decoded.pixels[1]}`);
      await fs.writeFile(`${outputDir}/current-page${extension}`, raster);
    }

    // PDF and the visual archive include both pages; PDF pages are raster artwork.
    const pdf = await exportFile(page, 'pdf', '.pdf');
    await fs.writeFile(`${outputDir}/design.pdf`, pdf);
    assert.match(pdf.toString('latin1'), /^%PDF-1\.4/);
    await page.addScriptTag({ url: `${baseUrl}/webapps/textiX/vendor/pdf.min.js` });
    const pdfFacts = await page.evaluate(async (data) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '../textiX/vendor/pdf.worker.min.js';
      const pdfDocument = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;
      const first = await pdfDocument.getPage(1);
      const second = await pdfDocument.getPage(2);
      const viewport = first.getViewport({ scale: 4 / 3 });
      const canvas = window.document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await first.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const pixels = [
        [...canvas.getContext('2d').getImageData(2, 2, 1, 1).data],
        [...canvas.getContext('2d').getImageData(12, 12, 1, 1).data],
      ];
      const result = {
        pages: pdfDocument.numPages,
        dimensions: [viewport.width, viewport.height],
        secondPage: second.getViewport({ scale: 4 / 3 }).height,
        pixels,
      };
      await pdfDocument.destroy();
      return result;
    }, [...pdf]);
    assert.equal(pdfFacts.pages, 2);
    assert.deepEqual(pdfFacts.dimensions, [80, 60]);
    assert.equal(pdfFacts.secondPage, 60);
    assert.ok(closeColor(pdfFacts.pixels[0], [18, 52, 86, 255], 30), `PDF background pixel: ${pdfFacts.pixels[0]}`);
    assert.ok(closeColor(pdfFacts.pixels[1], [66, 165, 106, 255], 30), `PDF edited shape pixel: ${pdfFacts.pixels[1]}`);

    const archive = await exportFile(page, 'zip', '.zip');
    await fs.writeFile(`${outputDir}/design-pages.zip`, archive);
    const archiveFacts = await page.evaluate(async (data) => {
      const zip = await JSZip.loadAsync(new Uint8Array(data));
      const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir).sort();
      const svgText = await zip.file('01-Warm cover.svg').async('string');
      const png = await zip.file('02-Blue back.png').async('base64');
      const parsed = new DOMParser().parseFromString(svgText, 'image/svg+xml');
      const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      const backPixel = [...canvas.getContext('2d').getImageData(45, 24, 1, 1).data];
      const backgroundPixel = [...canvas.getContext('2d').getImageData(5, 5, 1, 1).data];
      const facts = {
        names,
        svgTitle: parsed.querySelector('title')?.textContent,
        svgMark: parsed.querySelector('[data-object="cover-mark"] rect')?.getAttribute('fill'),
        pngSize: [image.width, image.height],
        backPixel,
        backgroundPixel,
      };
      image.close();
      return facts;
    }, [...archive]);
    assert.deepEqual(archiveFacts.names, [
      '01-Warm cover.png', '01-Warm cover.svg', '02-Blue back.png', '02-Blue back.svg',
    ]);
    assert.equal(archiveFacts.svgTitle, 'Design format fixture · Warm cover');
    assert.equal(archiveFacts.svgMark, '#42a56a');
    assert.deepEqual(archiveFacts.pngSize, [80, 60]);
    assert.ok(closeColor(archiveFacts.backPixel, [40, 115, 185, 255], 0));
    assert.ok(closeColor(archiveFacts.backgroundPixel, [171, 205, 239, 255], 0));

    assert.deepEqual(errors, []);
    console.log('PASS designiX native JSON and brand-kit import/edit/export/reopen; SVG semantics; PNG/JPEG/WebP decoded pixels; two-page raster PDF; and per-page SVG/PNG ZIP contents.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
