'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8031';
const outputDir = process.env.OUTPUT_DIR || '/tmp/reportix-format';

const source = {
  id: 'S1',
  title: 'Solar research <evidence>',
  url: 'https://example.org/research',
  text: 'In this controlled study, installations rose from 10 in 2020 to 20 in 2025.',
  retrievedAt: '2026-10-17T12:00:00Z',
  characters: 76,
  truncated: false,
  description: 'A controlled study with a two-point comparison.',
};
const claim = { text: 'Installations increased in the controlled sample.', sourceIds: ['S1'] };
const report = {
  title: 'Solar in perspective',
  subtitle: 'An evidence-based brief',
  executiveSummary: [claim],
  sections: [{
    heading: 'What changed',
    paragraphs: [claim],
    bullets: [{ text: 'The result covers the study sample.', sourceIds: ['S1'] }],
    table: {
      columns: ['Year', 'Installations'],
      rows: [
        { cells: ['2020', '10'], sourceIds: ['S1'] },
        { cells: ['2025', '20'], sourceIds: ['S1'] },
      ],
    },
  }],
  visuals: [{
    type: 'line',
    title: 'Installations in the study',
    unit: 'installations',
    note: 'Controlled sample, 2020–2025.',
    points: [
      { label: '2020', value: 10, sourceIds: ['S1'] },
      { label: '2025', value: 20, sourceIds: ['S1'] },
    ],
  }],
  limitations: ['One sample cannot establish a global trend.'],
  conclusion: claim,
};
const initialState = {
  kind: 'reportix-research',
  version: 1,
  name: 'Solar research dossier',
  query: 'How are solar installations changing?',
  brief: 'A concise evidence-backed report.',
  urls: source.url,
  webSearch: false,
  searchProvider: 'bing',
  followLinks: false,
  maxSources: 6,
  library: [source],
  selectedIds: ['S1'],
  researchLog: {
    query: 'How are solar installations changing?',
    searchProvider: 'bing',
    retrievedAt: source.retrievedAt,
    discovered: [{ url: source.url, title: source.title }],
    warnings: [],
    errors: [],
    collected: [{ id: 'S1', title: source.title, url: source.url }],
  },
  report,
  reportSources: [source],
  reportQuery: 'How are solar installations changing?',
  generatedAt: '2026-10-17T12:30:00Z',
};

async function importJson(page, value, name, expectedResearchName) {
  await page.locator('#file').setInputFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(value)),
  });
  await page.waitForFunction((expected) =>
    document.querySelector('#toast').textContent === 'Research opened.' &&
    document.querySelector('#name').value === expected, expectedResearchName);
}

async function exportReport(page, format, extension) {
  await page.locator('#exportFormat').selectOption(format);
  const pending = page.waitForEvent('download');
  await page.locator('#export').click();
  const download = await pending;
  assert.ok(download.suggestedFilename().endsWith(extension));
  return fs.readFile(await download.path());
}

(async () => {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 1050 }, acceptDownloads: true });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${baseUrl}/webapps/reportiX/`);
    await page.evaluate(() => {
      localStorage.removeItem('reportix-research');
      localStorage.removeItem('reportix-relay');
    });
    await page.reload();
    await importJson(page, initialState, 'research.json', initialState.name);
    assert.equal(await page.locator('#report h1').textContent(), report.title);
    assert.equal(await page.locator('#report table tbody tr').count(), 2);
    assert.equal(await page.locator('#report figure svg').count(), 2);
    assert.equal(await page.locator('#report .sources-list li').count(), 1);

    // The full research backup preserves the workspace and evidence through an
    // editor metadata change, export and reopen.
    await page.locator('#name').fill('Edited research dossier');
    await page.locator('#name').dispatchEvent('change');
    await page.locator('#query').fill('Did the sample change?');
    await page.locator('#query').dispatchEvent('change');
    const researchBackup = await (async () => {
      const pending = page.waitForEvent('download');
      await page.locator('#backup').click();
      const download = await pending;
      assert.ok(download.suggestedFilename().endsWith('.research.json'));
      return fs.readFile(await download.path());
    })();
    const savedResearch = JSON.parse((await researchBackup).toString('utf8'));
    assert.equal(savedResearch.kind, 'reportix-research');
    assert.equal(savedResearch.name, 'Edited research dossier');
    assert.equal(savedResearch.query, 'Did the sample change?');
    assert.deepEqual(savedResearch.library.map((item) => item.id), ['S1']);
    assert.deepEqual(savedResearch.selectedIds, ['S1']);
    assert.deepEqual(savedResearch.report, report);
    assert.deepEqual(savedResearch.reportSources.map((item) => item.url), [source.url]);
    await fs.writeFile(`${outputDir}/research.json`, await researchBackup);
    await importJson(page, savedResearch, 'research-reopened.json', savedResearch.name);
    assert.equal(await page.locator('#name').inputValue(), 'Edited research dossier');
    assert.equal(await page.locator('#query').inputValue(), 'Did the sample change?');
    assert.equal(await page.locator('#report h1').textContent(), report.title);
    assert.equal(await page.locator('#sources .source').count(), 1);

    // Report JSON is a smaller interchange format. Reopen it as a new research
    // workspace while retaining the report's source snapshot and citations.
    const reportJson = await exportReport(page, 'json', '.report.json');
    const reportPackage = JSON.parse(reportJson.toString('utf8'));
    assert.equal(reportPackage.kind, 'reportix-report');
    assert.equal(reportPackage.version, 1);
    assert.equal(reportPackage.query, initialState.reportQuery);
    assert.deepEqual(reportPackage.report, report);
    assert.deepEqual(reportPackage.sources.map((item) => item.id), ['S1']);
    await fs.writeFile(`${outputDir}/report.json`, reportJson);
    await importJson(page, reportPackage, 'report.json', report.title);
    assert.equal(await page.locator('#name').inputValue(), report.title);
    assert.equal(await page.locator('#query').inputValue(), initialState.reportQuery);
    assert.equal(await page.locator('#report h1').textContent(), report.title);
    assert.equal(await page.locator('#sources .source').count(), 1);
    assert.match(await page.locator('#report .cite').first().getAttribute('href'), /^#source-S1$/);

    // HTML is self-contained and script-free; Markdown retains claims, table
    // values, textual chart values, source IDs and the source URL.
    const html = await exportReport(page, 'html', '.html');
    const htmlFacts = await page.evaluate((text) => {
      const document = new DOMParser().parseFromString(text, 'text/html');
      return {
        title: document.querySelector('title')?.textContent,
        claim: document.body.textContent.includes('Installations increased in the controlled sample.'),
        chartCount: document.querySelectorAll('figure svg').length,
        tableRows: document.querySelectorAll('table tbody tr').length,
        citation: document.querySelector('a.cite')?.getAttribute('href'),
        sourceLink: document.querySelector('.sources-list a')?.getAttribute('href'),
        scripts: document.querySelectorAll('script').length,
        externalImages: [...document.images].filter((image) => new URL(image.src).origin !== location.origin).length,
      };
    }, html.toString('utf8'));
    assert.deepEqual(htmlFacts, {
      title: report.title, claim: true, chartCount: 2, tableRows: 2,
      citation: '#source-S1', sourceLink: source.url, scripts: 0, externalImages: 0,
    });
    await fs.writeFile(`${outputDir}/report.html`, html);

    const markdown = (await exportReport(page, 'md', '.md')).toString('utf8');
    assert.match(markdown, /^# Solar in perspective/m);
    assert.match(markdown, /Installations increased in the controlled sample\. \[S1\]/);
    assert.match(markdown, /\| Year \| Installations \|/);
    assert.match(markdown, /2025: 20 installations \[S1\]/);
    assert.match(markdown, /https:\/\/example\.org\/research/);
    assert.doesNotMatch(markdown, /<svg\b/i);
    await fs.writeFile(`${outputDir}/report.md`, markdown);

    // Exercise the same print media path used by the PDF action and inspect the
    // generated browser PDF as searchable report text, not just a PDF signature.
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.locator('#print').click();
    assert.equal(await page.evaluate(() => window.__printCalls), 1);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('body > header').isVisible(), false);
    assert.equal(await page.locator('#report').isVisible(), true);
    const pdf = await page.pdf({ format: 'A4', printBackground: true });
    assert.match(pdf.subarray(0, 8).toString('latin1'), /^%PDF-1\./);
    await fs.writeFile(`${outputDir}/report.pdf`, pdf);
    await page.addScriptTag({ url: `${baseUrl}/webapps/textiX/vendor/pdf.min.js` });
    const pdfFacts = await page.evaluate(async (data) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/webapps/textiX/vendor/pdf.worker.min.js';
      const pdfDocument = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;
      const pages = [];
      for (let index = 1; index <= pdfDocument.numPages; index += 1) {
        const page = await pdfDocument.getPage(index);
        const content = await page.getTextContent();
        pages.push({
          size: page.getViewport({ scale: 1 }).viewBox.slice(2),
          text: content.items.map((item) => item.str).join(' '),
        });
      }
      const result = { pages: pages.length, pagesContent: pages };
      await pdfDocument.destroy();
      return result;
    }, [...pdf]);
    assert.ok(pdfFacts.pages >= 1);
    const pdfText = pdfFacts.pagesContent.map((item) => item.text).join(' ');
    assert.match(pdfText, /Solar in perspective/);
    assert.match(pdfText, /Installations increased in the controlled sample/);
    assert.match(pdfText, /Solar research/);
    assert.match(pdfText, /example\.org\/research/);
    assert.deepEqual(errors, []);
    console.log('PASS reportiX research backup JSON and report JSON import/edit/export/reopen; self-contained cited HTML; Markdown claims, table/chart values and sources; searchable browser PDF output.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
