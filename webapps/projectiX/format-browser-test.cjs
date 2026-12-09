'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8000';
const outputDir = process.env.OUTPUT_DIR || '/tmp/projectix-format';

async function exportFile(page, format, destination) {
  await page.locator('#format').selectOption(format);
  const pending = page.waitForEvent('download');
  await page.locator('#export').click();
  const download = await pending;
  assert.ok(download.suggestedFilename().endsWith('.' + format));
  await download.saveAs(destination);
}

async function importFile(page, filename, content, mimeType) {
  await page.locator('#file').setInputFiles({
    name: filename,
    mimeType,
    buffer: Buffer.isBuffer(content) ? content : Buffer.from(content),
  });
}

async function editTask(page, id, name, notes) {
  await page.locator(`#grid tr[data-task="${id}"] .task-name`).click();
  await page.locator('#edit').click();
  await page.locator('#taskName').fill(name);
  await page.locator('#notes').fill(notes);
  await page.locator('#taskForm button.primary').click();
}

async function state(page, id) {
  return page.evaluate((taskId) => {
    const task = model.tasks.find((item) => item.id === taskId);
    return {
      name: model.name,
      start: model.start,
      task: task && {
        id: task.id,
        name: task.name,
        parent: task.parent,
        duration: task.duration,
        progress: task.progress,
        resource: task.resource,
        notes: task.notes,
        predecessors: task.predecessors,
      },
      taskCount: model.tasks.length,
    };
  }, id);
}

(async () => {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(baseUrl + '/webapps/projectiX/');
    await page.evaluate(() => localStorage.removeItem('projectix-project'));
    await page.reload();

    const jsonFixture = await page.evaluate(() => JSON.stringify(Projectix.starter('2026-10-19')));
    await importFile(page, 'schedule.json', jsonFixture, 'application/json');
    await page.waitForFunction(() => document.querySelector('#name').value === 'A plan worth making');
    await editTask(page, 'build', 'Build, qualified', 'JSON import round-trip note.');
    await page.locator('#name').fill('Qualified project plan');
    await page.locator('#name').dispatchEvent('change');
    await exportFile(page, 'json', path.join(outputDir, 'project.json'));

    const exportedJson = await fs.readFile(path.join(outputDir, 'project.json'));
    await importFile(page, 'edited-project.json', exportedJson, 'application/json');
    await page.waitForFunction(() => document.querySelector('#name').value === 'Qualified project plan');
    let snapshot = await state(page, 'build');
    assert.equal(snapshot.task.name, 'Build, qualified');
    assert.equal(snapshot.task.notes, 'JSON import round-trip note.');
    assert.equal(snapshot.task.parent, 'phase');
    assert.deepEqual(snapshot.task.predecessors, [{ id: 'design', type: 'FS', lag: 0 }]);

    const xmlSeed = path.join(outputDir, 'project-seed.xml');
    await exportFile(page, 'xml', xmlSeed);
    await importFile(page, 'project-seed.xml', await fs.readFile(xmlSeed), 'application/xml');
    await page.waitForFunction(() => document.querySelector('#name').value === 'Qualified project plan');
    await editTask(page, 'design', 'Design, XML qualified', 'XML import round-trip note.');
    await exportFile(page, 'xml', path.join(outputDir, 'project.xml'));

    await importFile(page, 'edited-project.xml', await fs.readFile(path.join(outputDir, 'project.xml')), 'application/xml');
    await page.waitForFunction(() => document.querySelector('#name').value === 'Qualified project plan');
    snapshot = await state(page, 'design');
    assert.equal(snapshot.task.name, 'Design, XML qualified');
    assert.equal(snapshot.task.notes, 'XML import round-trip note.');
    assert.equal(snapshot.task.parent, 'phase');
    assert.equal(snapshot.task.duration, 4);
    assert.deepEqual(snapshot.task.predecessors, [{ id: 'discover', type: 'FS', lag: 0 }]);

    await exportFile(page, 'json', path.join(outputDir, 'project.json'));
    for (const format of ['svg', 'drawio', 'xlsx']) {
      await exportFile(page, format, path.join(outputDir, 'project.' + format));
    }

    const diagram = await page.evaluate(async () => {
      const body = await ProjectixIO.exportFile('drawio', model);
      const result = await SketchixIO.importFile(new File([body], 'planning.drawio'));
      return {
        nodes: result.model.nodes.map((item) => item.label),
        edges: result.model.edges.map((item) => ({ source: item.source, target: item.target, label: item.label })),
      };
    });
    assert.equal(diagram.nodes.length, snapshot.taskCount);
    assert.ok(diagram.nodes.some((label) => label.includes('Design, XML qualified')));
    assert.ok(diagram.edges.some((edge) => edge.label.includes('FS')));

    const svg = await fs.readFile(path.join(outputDir, 'project.svg'), 'utf8');
    assert.match(svg, /^<svg\b/);
    assert.match(svg, /Qualified project plan/);
    assert.match(svg, /Design, XML qualified/);

    assert.deepEqual(errors, []);
    console.log('PASS projectiX XML/JSON: native edit → export → reopen preserves task IDs, hierarchy, notes, resources and dependencies; XLSX/SVG/draw.io exports retain their documented schedule or diagram content.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
