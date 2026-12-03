'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const MAX_URL = 4096;
const MAX_SELECTOR = 2048;
const MAX_TEXT = 4000;
const MAX_SNAPSHOT = 24000;
const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024;
const MAX_FLOW_STEPS = 30;
const MAX_FLOWS = 100;
const MAX_FLOW_BYTES = 64 * 1024;
const TOOL_NAMES = Object.freeze([
  'browser_navigate', 'browser_snapshot', 'browser_click', 'browser_type', 'browser_screenshot',
  'browser_flow_start', 'browser_flow_stop', 'browser_flow_list', 'browser_flow_delete', 'browser_flow_replay',
]);
const TOOL_DEFINITIONS = Object.freeze([
  { name: 'browser_navigate', description: 'Navigate the task isolated browser to an HTTP or HTTPS URL. Requires host review.', parameters: { type: 'object', required: ['url'], properties: { url: { type: 'string', minLength: 1, maxLength: MAX_URL } }, additionalProperties: false } },
  { name: 'browser_snapshot', description: 'Read the bounded visible text of the current task browser page. Requires host review.', parameters: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'browser_click', description: 'Click the first element matching a CSS selector in the task browser. Requires host review.', parameters: { type: 'object', required: ['selector'], properties: { selector: { type: 'string', minLength: 1, maxLength: MAX_SELECTOR } }, additionalProperties: false } },
  { name: 'browser_type', description: 'Fill a page field selected by CSS. Text is limited to 4000 characters. Requires host review.', parameters: { type: 'object', required: ['selector', 'text'], properties: { selector: { type: 'string', minLength: 1, maxLength: MAX_SELECTOR }, text: { type: 'string', minLength: 1, maxLength: MAX_TEXT } }, additionalProperties: false } },
  { name: 'browser_screenshot', description: 'Capture the current viewport as a bounded PNG receipt. Requires host review.', parameters: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'browser_flow_start', description: 'Start recording safe browser actions in a workspace flow. Typed values are never stored. Requires host review.', parameters: { type: 'object', required: ['name'], properties: { name: { type: 'string', minLength: 1, maxLength: 80 } }, additionalProperties: false } },
  { name: 'browser_flow_stop', description: 'Save the current task browser recording as a reusable flow. Requires host review.', parameters: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'browser_flow_list', description: 'List saved browser flows in this workspace. Requires host review.', parameters: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'browser_flow_delete', description: 'Delete a saved browser flow by ID. Requires host review.', parameters: { type: 'object', required: ['flowId'], properties: { flowId: { type: 'string', pattern: '^[a-f0-9]{32}$' } }, additionalProperties: false } },
  { name: 'browser_flow_replay', description: 'Replay exactly one approved action from a saved flow. For recorded type actions provide text again; it is not stored. Requires host review.', parameters: { type: 'object', required: ['flowId', 'step'], properties: { flowId: { type: 'string', pattern: '^[a-f0-9]{32}$' }, step: { type: 'integer', minimum: 0, maximum: MAX_FLOW_STEPS - 1 }, text: { type: 'string', minLength: 1, maxLength: MAX_TEXT } }, additionalProperties: false } },
].map(item => Object.freeze(item)));

function boundedString(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw Error(`${label} must be a non-empty string of at most ${max} characters.`);
  return value;
}

function validateUrl(value) {
  const raw = boundedString(value, 'URL', MAX_URL);
  let url;
  try { url = new URL(raw); } catch { throw Error('Browser URL must be an absolute HTTP or HTTPS URL.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error('Browser URL must use HTTP or HTTPS and cannot contain credentials.');
  return url.href;
}

function validateAction(name, args = {}) {
  if (!TOOL_NAMES.includes(name) || !args || typeof args !== 'object' || Array.isArray(args)) throw Error('Unsupported browser action.');
  const allowed = {
    browser_navigate: ['url'], browser_snapshot: [], browser_click: ['selector'],
    browser_type: ['selector', 'text'], browser_screenshot: [],
  }[name];
  if (Object.keys(args).some(key => !allowed.includes(key))) throw Error('Browser action contains unsupported parameters.');
  if (name === 'browser_navigate') return { url: validateUrl(args.url) };
  if (name === 'browser_click' || name === 'browser_type') {
    const selector = boundedString(args.selector, 'Selector', MAX_SELECTOR);
    if (name === 'browser_click') return { selector };
    return { selector, text: boundedString(args.text, 'Text', MAX_TEXT) };
  }
  if (Object.keys(args).length) throw Error('This browser action takes no parameters.');
  return {};
}

function validateFlowId(value) { if (typeof value !== 'string' || !/^[a-f0-9]{32}$/.test(value)) throw Error('Invalid browser flow ID.'); return value; }
function validateFlowArgs(name, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw Error('Invalid browser flow arguments.');
  if (name === 'browser_flow_start') { if (Object.keys(args).join() !== 'name') throw Error('Flow start requires only a name.'); return { name: boundedString(args.name, 'Flow name', 80).trim() }; }
  if (name === 'browser_flow_stop' || name === 'browser_flow_list') { if (Object.keys(args).length) throw Error('This flow action takes no parameters.'); return {}; }
  if (name === 'browser_flow_delete') { if (Object.keys(args).join() !== 'flowId') throw Error('Flow delete requires only a flow ID.'); return { flowId: validateFlowId(args.flowId) }; }
  if (name === 'browser_flow_replay') {
    if (!Object.hasOwn(args, 'flowId') || !Object.hasOwn(args, 'step') || Object.keys(args).some(key => !['flowId', 'step', 'text'].includes(key))) throw Error('Flow replay requires a flow ID and step, with optional text.');
    if (!Number.isInteger(args.step) || args.step < 0 || args.step >= MAX_FLOW_STEPS) throw Error('Invalid browser flow step.');
    return { flowId: validateFlowId(args.flowId), step: args.step, ...(args.text !== undefined ? { text: boundedString(args.text, 'Text', MAX_TEXT) } : {}) };
  }
  throw Error('Unsupported browser flow action.');
}

class MultiplexerBrowser {
  constructor({ playwright, launchOptions = {}, artifactRoot = '', workflowRoot = '' } = {}) {
    this.playwright = playwright || require('playwright');
    this.launchOptions = { headless: true, ...launchOptions };
    this.artifactRoot = artifactRoot;
    this.workflowRoot = workflowRoot;
    this.contexts = new Map();
    this.recordings = new Map();
    this.closed = false;
  }

  async _page(taskId) {
    if (this.closed) throw Error('Browser automation is shut down.');
    if (typeof taskId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(taskId)) throw Error('Invalid browser task identity.');
    let entry = this.contexts.get(taskId);
    if (!entry) {
      const candidates = this.launchOptions.executablePath ? [this.launchOptions] : [
        { ...this.launchOptions, channel: 'chrome' }, { ...this.launchOptions, channel: 'msedge' }, this.launchOptions,
      ];
      let context, failure;
      for (const options of candidates) {
        try { context = await this.playwright.chromium.launchPersistentContext('', options); break; }
        catch (error) { failure = error; }
      }
      if (!context) throw Error('Cannot start the isolated task browser. Install Chrome, Edge, or the Playwright Chromium browser. ' + String(failure?.message || failure || 'Launch failed.').slice(0, 500));
      const pages = context.pages();
      const page = pages[0] || await context.newPage();
      page.setDefaultTimeout(10000);
      entry = { context, page, busy: Promise.resolve() };
      this.contexts.set(taskId, entry);
    }
    return entry;
  }

  async run(taskId, name, rawArgs = {}, { signal } = {}) {
    if (name.startsWith('browser_flow_')) return this._flow(taskId, name, rawArgs, { signal });
    const args = validateAction(name, rawArgs);
    if (name === 'browser_navigate' && this.recordings.has(taskId) && (new URL(args.url).search || new URL(args.url).hash)) throw Error('Cannot record a navigation containing query or fragment data.');
    if (signal?.aborted) throw Error('Browser action cancelled before execution.');
    const entry = await this._page(taskId);
    const action = async () => {
      if (signal?.aborted) throw Error('Browser action cancelled before execution.');
      const { page } = entry;
      if (name === 'browser_navigate') {
        const response = await page.goto(args.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
        return { url: page.url(), title: (await page.title()).slice(0, 500), status: response?.status() ?? null };
      }
      if (name === 'browser_snapshot') {
        const text = await page.locator('body').innerText({ timeout: 10000 }).catch(() => '');
        return { url: page.url(), title: (await page.title()).slice(0, 500), text: text.slice(0, MAX_SNAPSHOT), truncated: text.length > MAX_SNAPSHOT };
      }
      if (name === 'browser_click') {
        await page.locator(args.selector).first().click({ timeout: 10000 });
        return { url: page.url(), clicked: args.selector };
      }
      if (name === 'browser_type') {
        await page.locator(args.selector).first().fill(args.text, { timeout: 10000 });
        return { url: page.url(), typedInto: args.selector, characters: args.text.length };
      }
      if (name === 'browser_screenshot') {
        const image = await page.screenshot({ type: 'png', fullPage: false, timeout: 10000 });
        if (image.length > MAX_SCREENSHOT_BYTES) throw Error('Browser screenshot exceeded the 2 MB receipt limit.');
        if (!this.artifactRoot) throw Error('Browser screenshot storage is unavailable.');
        const assetId = crypto.randomBytes(16).toString('hex'), directory = path.join(this.artifactRoot, taskId);
        await fs.mkdir(directory, { recursive: true, mode: 0o700 });
        await fs.writeFile(path.join(directory, assetId + '.png'), image, { mode: 0o600, flag: 'wx' });
        return { url: page.url(), mimeType: 'image/png', assetId, bytes: image.length, sha256: crypto.createHash('sha256').update(image).digest('hex') };
      }
      throw Error('Unsupported browser action.');
    };
    const pending = entry.busy.then(action, action);
    entry.busy = pending.catch(() => {});
    const outcome = await (async () => {
    if (!signal) return pending;
    let onAbort;
    const aborted = new Promise((resolve, reject) => {
      onAbort = () => {
        if (this.contexts.get(taskId) === entry) this.contexts.delete(taskId);
        Promise.resolve(entry.context.close()).catch(() => {}).finally(() => reject(Error('Browser action cancelled.')));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      if (signal.aborted) onAbort();
    });
    try { return await Promise.race([pending, aborted]); }
    finally { signal.removeEventListener('abort', onAbort); }
    })();
    const recording = this.recordings.get(taskId);
    if (recording && ['browser_navigate', 'browser_click', 'browser_type'].includes(name)) {
      if (recording.steps.length >= MAX_FLOW_STEPS) throw Error('Browser flow reached its 30-step limit; stop and save it.');
      recording.steps.push(name === 'browser_type' ? { tool: name, args: { selector: args.selector }, requiresText: true } : { tool: name, args });
    }
    return outcome;
  }

  async _flow(taskId, name, rawArgs, { signal } = {}) {
    if (signal?.aborted) throw Error('Browser action cancelled before execution.');
    if (typeof taskId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(taskId)) throw Error('Invalid browser task identity.');
    if (!this.workflowRoot) throw Error('Workspace browser flow storage is unavailable.');
    const args = validateFlowArgs(name, rawArgs);
    await fs.mkdir(this.workflowRoot, { recursive: true, mode: 0o700 });
    const file = id => path.join(this.workflowRoot, validateFlowId(id) + '.json');
    if (name === 'browser_flow_start') {
      if (this.recordings.has(taskId)) throw Error('A browser flow recording is already active for this task.');
      this.recordings.set(taskId, { name: args.name, steps: [] });
      return { recording: true, name: args.name, maximumSteps: MAX_FLOW_STEPS };
    }
    if (name === 'browser_flow_stop') {
      const recording = this.recordings.get(taskId);
      if (!recording) throw Error('No browser flow recording is active.');
      if (!recording.steps.length) throw Error('Cannot save an empty browser flow.');
      const files = (await fs.readdir(this.workflowRoot)).filter(item => /^[a-f0-9]{32}\.json$/.test(item));
      if (files.length >= MAX_FLOWS) throw Error('Workspace browser flow limit reached. Delete a flow before saving another.');
      const id = crypto.randomBytes(16).toString('hex'), flow = { version: 1, id, name: recording.name, createdAt: new Date().toISOString(), steps: recording.steps };
      const data = Buffer.from(JSON.stringify(flow));
      if (data.length > MAX_FLOW_BYTES) throw Error('Browser flow exceeds its storage limit.');
      const temp = path.join(this.workflowRoot, '.' + id + '.tmp');
      await fs.writeFile(temp, data, { mode: 0o600, flag: 'wx' });
      await fs.rename(temp, file(id));
      this.recordings.delete(taskId);
      return { recording: false, flowId: id, name: flow.name, steps: flow.steps.length };
    }
    if (name === 'browser_flow_list') {
      const files = (await fs.readdir(this.workflowRoot)).filter(item => /^[a-f0-9]{32}\.json$/.test(item)).slice(0, MAX_FLOWS);
      const flows = [];
      for (const item of files) { try { const flow = await this._readFlow(path.join(this.workflowRoot, item)); flows.push({ flowId: flow.id, name: flow.name, steps: flow.steps.length, createdAt: flow.createdAt }); } catch {} }
      return { flows };
    }
    if (name === 'browser_flow_delete') { await fs.unlink(file(args.flowId)); return { deleted: true, flowId: args.flowId }; }
    const flow = await this._readFlow(file(args.flowId));
    const step = flow.steps[args.step];
    if (!step) throw Error('Browser flow step does not exist.');
    const replayArgs = step.requiresText ? { ...step.args, text: args.text } : step.args;
    if (step.requiresText && args.text === undefined) throw Error('This recorded type step needs a new text value; the original was not saved.');
    const result = await this.run(taskId, step.tool, replayArgs, { signal });
    return { flowId: flow.id, step: args.step, totalSteps: flow.steps.length, result };
  }

  async _readFlow(filename) {
    const stat = await fs.lstat(filename);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MAX_FLOW_BYTES) throw Error('Invalid or oversized browser flow file.');
    const flow = JSON.parse(await fs.readFile(filename, 'utf8'));
    if (flow?.version !== 1 || !/^[a-f0-9]{32}$/.test(flow.id) || path.basename(filename) !== flow.id + '.json'
      || typeof flow.name !== 'string' || flow.name.length > 80 || !Array.isArray(flow.steps) || !flow.steps.length || flow.steps.length > MAX_FLOW_STEPS) throw Error('Invalid browser flow file.');
    flow.steps = flow.steps.map(step => {
      if (!step || !['browser_navigate', 'browser_click', 'browser_type'].includes(step.tool)) throw Error('Invalid browser flow action.');
      if (step.tool === 'browser_type') {
        if (step.requiresText !== true || Object.hasOwn(step.args || {}, 'text')) throw Error('Invalid browser flow type step.');
        validateAction(step.tool, { selector: step.args?.selector, text: 'placeholder' });
        return { tool: step.tool, args: { selector: step.args.selector }, requiresText: true };
      }
      const safe = validateAction(step.tool, step.args);
      if (step.tool === 'browser_navigate' && (new URL(safe.url).search || new URL(safe.url).hash)) throw Error('Browser flow contains a private URL.');
      return { tool: step.tool, args: safe };
    });
    return flow;
  }

  async closeTask(taskId) {
    this.recordings.delete(taskId);
    const entry = this.contexts.get(taskId);
    if (entry) {
      this.contexts.delete(taskId);
      await entry.busy.catch(() => {});
      await entry.context.close();
    }
    if (this.artifactRoot && /^[A-Za-z0-9_-]{1,100}$/.test(taskId)) await fs.rm(path.join(this.artifactRoot, taskId), { recursive: true, force: true });
    return !!entry;
  }

  async readScreenshot(taskId, assetId) {
    if (!this.artifactRoot || typeof taskId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(taskId)
      || typeof assetId !== 'string' || !/^[a-f0-9]{32}$/.test(assetId)) throw Error('Invalid browser screenshot reference.');
    const bytes = await fs.readFile(path.join(this.artifactRoot, taskId, assetId + '.png'));
    if (bytes.length > MAX_SCREENSHOT_BYTES) throw Error('Saved browser screenshot exceeds its size limit.');
    return bytes;
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    const entries = [...this.contexts.entries()];
    this.contexts.clear();
    await Promise.allSettled(entries.map(async ([, entry]) => {
      await entry.busy.catch(() => {});
      await entry.context.close();
    }));
  }
}

module.exports = { MultiplexerBrowser, TOOL_NAMES, TOOL_DEFINITIONS, validateAction, validateUrl, validateFlowArgs };
