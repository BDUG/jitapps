const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  try {
    const context = await browser.newContext({viewport: {width: 1500, height: 1000}});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const base = process.env.BASE_URL || 'http://127.0.0.1:8000';
    await page.goto(base + '/webapps/sheetiX/');
    await page.evaluate(() => localStorage.removeItem('sheetix-workbook'));
    await page.reload();
    const cell = address => page.locator(`td[data-ref="${address}"]`);
    async function enter(address, value) {
      await cell(address).click();
      await page.locator('#formula').fill(value);
      await page.locator('#formula').press('Enter');
    }
    async function exportFile(format) {
      await page.locator('#format').selectOption(format);
      const waiting = page.waitForEvent('download');
      await page.locator('#export').click();
      const file = await waiting;
      return {name: file.suggestedFilename(), bytes: Buffer.from(await fs.readFile(await file.path()))};
    }
    async function importFile(name, mimeType, bytes, expectedName) {
      await page.locator('#file').setInputFiles({name, mimeType, buffer: bytes});
      await page.waitForFunction(value => document.querySelector('#name').value === value, expectedName);
    }
    async function resetBookName() {
      await page.locator('#name').fill('Mutated before reopen');
      await page.locator('#name').press('Tab');
    }

    await enter('A1', 'Item');
    await enter('B1', 'Quantity');
    await enter('C1', 'Price');
    await enter('D1', 'Total');
    await enter('A2', 'Coffee');
    await enter('B2', '3');
    await enter('C2', '4.5');
    await enter('D2', '=B2*C2');
    await cell('D2').click();
    await page.locator('#numberFormat').selectOption('currency');
    await cell('A1').click();
    await cell('D1').click({modifiers: ['Shift']});
    await page.locator('#bold').click();
    await page.locator('#addSheet').click();
    await enter('A1', "='Sheet1'!D2");
    await page.locator('#name').fill('Cafe budget');
    await page.locator('#name').press('Tab');
    await page.locator('#tabs button').first().click();

    const jsonSeed = await exportFile('json');
    assert.ok(jsonSeed.name.endsWith('.json'));
    const seedState = await page.evaluate(() => structuredClone(book));
    await importFile(jsonSeed.name, 'application/json', jsonSeed.bytes, 'Cafe budget');
    assert.deepEqual(await page.evaluate(() => book), seedState, 'JSON restores the complete workbook');
    await enter('E2', 'JSON edit');
    const jsonEdited = await page.evaluate(() => structuredClone(book));
    const jsonReopen = await exportFile('json');
    assert.ok(jsonReopen.name.endsWith('.json'));
    await resetBookName();
    await importFile('json-reopen.json', 'application/json', jsonReopen.bytes, 'Cafe budget');
    assert.deepEqual(await page.evaluate(() => book), jsonEdited, 'JSON preserves a native edit after reopen');

    const xlsxSeed = await exportFile('xlsx');
    assert.ok(xlsxSeed.name.endsWith('.xlsx'));
    await importFile(xlsxSeed.name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsxSeed.bytes, 'Cafe budget');
    assert.equal(await page.locator('#tabs button').count(), 2);
    await page.locator('#tabs button').first().click();
    assert.equal(await cell('D2').textContent(), '$13.50');
    assert.equal(await cell('A1').evaluate(node => getComputedStyle(node).fontWeight), '700');
    await enter('E2', 'XLSX edit');
    const xlsxEditedName = await page.locator('#name').inputValue();
    const xlsxReopen = await exportFile('xlsx');
    await enter('F2', 'discard this edit');
    await importFile('xlsx-reopen.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsxReopen.bytes, 'xlsx-reopen');
    assert.equal(await page.locator('#tabs button').count(), 2);
    await page.locator('#tabs button').first().click();
    assert.equal(await cell('D2').textContent(), '$13.50');
    assert.equal(await cell('E2').textContent(), 'XLSX edit');
    assert.equal(await cell('F2').textContent(), '');
    assert.equal(await cell('A1').evaluate(node => getComputedStyle(node).fontWeight), '700');
    assert.notEqual(xlsxEditedName, 'Mutated before reopen');

    const csvFixture = Buffer.from('Name,Note,Value\r\n"A, B","two\nlines",12\r\n"<script>bad</script>","=SUM(A1)",5');
    await importFile('quoted.csv', 'text/csv', csvFixture, 'quoted');
    assert.equal(await cell('A2').textContent(), 'A, B');
    assert.equal(await cell('B2').textContent(), 'two\nlines');
    assert.equal(await cell('B3').textContent(), '=SUM(A1)');
    assert.equal(await page.locator('#grid script').count(), 0);
    await enter('C2', '14');
    const csvEdited = await exportFile('csv');
    assert.ok(csvEdited.name.endsWith('.csv'));
    await enter('C2', '99');
    await importFile('csv-reopen.csv', 'text/csv', csvEdited.bytes, 'csv-reopen');
    assert.equal(await cell('A2').textContent(), 'A, B');
    assert.equal(await cell('B2').textContent(), 'two\nlines');
    assert.equal(await cell('B3').textContent(), '=SUM(A1)');
    assert.equal(await cell('C2').textContent(), '14');
    assert.equal(await page.locator('#tabs button').count(), 1, 'CSV intentionally contains only the active sheet');
    assert.equal(await page.evaluate(() => book.sheets[0].cells.D2), undefined, 'CSV does not preserve formulas or other-sheet data');

    assert.deepEqual(errors, []);
    console.log('PASS sheetiX formats: JSON full workbook and XLSX supported sheets/formulas/styles survive import → native edit → export → reopen; CSV preserves quoted values and native edits with documented one-sheet/value-only limits.');
    await context.close();
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
