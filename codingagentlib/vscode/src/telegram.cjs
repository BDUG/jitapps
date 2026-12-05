'use strict';

const https = require('node:https');
const { randomInt } = require('node:crypto');
const redactSecrets = require('./agent-library.cjs').redactSecrets;

const TOKEN_KEY = 'telegram:botToken';
const CHAT_KEY = 'telegram:pairedChatId';
const PAIR_KEY = 'telegram:pairCode';
const OFFSET_KEY = 'telegram:updateOffset';

function api(token, method, params = {}, timeout = 35_000) {
  return new Promise((resolve, reject) => {
    const body = Buffer.from(JSON.stringify(params));
    const request = https.request({
      hostname: 'api.telegram.org', path: `/bot${token}/${method}`, method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': body.length }, timeout
    }, response => {
      const chunks = []; let size = 0;
      response.on('data', chunk => { size += chunk.length; if (size <= 1_000_000) chunks.push(chunk); });
      response.on('end', () => {
        if (size > 1_000_000) return reject(Error('Telegram response exceeded its size limit.'));
        let value;
        try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return reject(Error('Telegram returned invalid JSON.')); }
        if (!response.statusCode || response.statusCode < 200 || response.statusCode >= 300 || value.ok !== true) return reject(Error(`Telegram ${method} failed (${response.statusCode || 'network'}).`));
        resolve(value.result);
      });
    });
    request.on('timeout', () => request.destroy(Error('Telegram request timed out.')));
    request.on('error', reject);
    request.end(body);
  });
}

function safeText(value, limit = 3500) {
  return String(value || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, limit);
}

class TelegramBridge {
  constructor({ context, vscode, output, getState, run, stop, pause, listSessions, getMultiplexer }) {
    Object.assign(this, { context, vscode, output, getState, run, stop, pause, listSessions, getMultiplexer });
    this.closed = false;
    this.offset = 0;
    this.polling = false;
  }

  async configure() {
    const existing = await this.context.secrets.get(TOKEN_KEY);
    const token = await this.vscode.window.showInputBox({
      title: 'RabbitHole · Telegram bot token', password: true, ignoreFocusOut: true,
      value: existing || '', prompt: 'Create a private bot with @BotFather. The token is stored in VS Code SecretStorage.'
    });
    if (token === undefined) return;
    const clean = token.trim();
    if (!/^\d{5,15}:[A-Za-z0-9_-]{20,}$/.test(clean)) throw Error('That does not look like a Telegram Bot API token.');
    await this.disconnect(false);
    await this.context.secrets.store(TOKEN_KEY, clean);
    const pair = { code: String(randomInt(100000, 1_000_000)), expiresAt: Date.now() + 10 * 60_000 };
    await this.context.globalState.update(PAIR_KEY, pair);
    await this.context.globalState.update(CHAT_KEY, undefined);
    const me = await api(clean, 'getMe', {});
    this.output.appendLine(`Telegram bot connected: @${me.username || 'bot'}; awaiting private-chat pairing.`);
    this.startPolling();
    this.vscode.window.showInformationMessage(`Telegram bot @${me.username || 'bot'} is ready. Send /pair ${code} to it from your private phone chat.`);
  }

  async disconnect(clearToken = true) {
    this.closed = true;
    if (this.pollPromise) await Promise.race([this.pollPromise, new Promise(resolve => setTimeout(resolve, 1500))]);
    this.pollPromise = null;
    if (clearToken) {
      await this.context.secrets.delete(TOKEN_KEY);
      await this.context.globalState.update(CHAT_KEY, undefined);
      await this.context.globalState.update(PAIR_KEY, undefined);
    }
  }

  startPolling() {
    this.closed = false;
    if (!this.pollPromise) this.pollPromise = this.pollLoop().finally(() => { this.pollPromise = null; });
  }

  async pollLoop() {
    if (this.polling) return;
    this.polling = true;
    try {
      const savedOffset = Number(await this.context.globalState.get(OFFSET_KEY, 0));
      this.offset = Number.isSafeInteger(savedOffset) && savedOffset > 0 ? savedOffset : 0;
      while (!this.closed) {
        const token = await this.context.secrets.get(TOKEN_KEY);
        if (!token) break;
        try {
          const updates = await api(token, 'getUpdates', { offset: this.offset, timeout: 25, allowed_updates: ['message'] }, 35_000);
          for (const update of updates || []) {
            const updateId = Number(update?.update_id);
            if (!Number.isSafeInteger(updateId) || updateId < 0) continue;
            this.offset = Math.max(this.offset, updateId + 1);
            await this.context.globalState.update(OFFSET_KEY, this.offset);
            await this.handleUpdate(update, token);
          }
        } catch (error) {
          if (!this.closed) {
            this.output.appendLine(`Telegram polling paused: ${safeText(error.message, 180)}`);
            await new Promise(resolve => setTimeout(resolve, 10_000));
          }
        }
      }
    } finally { this.polling = false; }
  }

  async reply(token, chatId, text) {
    const chunks = safeText(redactSecrets(text), 12000).match(/[\s\S]{1,3800}/g) || [''];
    for (const chunk of chunks) await api(token, 'sendMessage', { chat_id: chatId, text: chunk, disable_web_page_preview: true });
  }

  async handleUpdate(update, token) {
    const message = update?.message, chat = message?.chat, from = message?.from;
    if (chat?.type !== 'private' || String(chat.id) !== String(from?.id) || typeof message.text !== 'string') return;
    const chatId = String(chat.id), paired = await this.context.globalState.get(CHAT_KEY);
    const input = message.text.trim();
    if (!paired) {
      const match = input.match(/^\/pair(?:@\w+)?\s+(\d{6})$/);
      const pair = await this.context.globalState.get(PAIR_KEY);
      if (!match || !pair || pair.expiresAt < Date.now() || match[1] !== pair.code) return;
      await this.context.globalState.update(CHAT_KEY, chatId);
      await this.context.globalState.update(PAIR_KEY, undefined);
      await this.reply(token, chatId, 'Paired with this RabbitHole extension. Commands: /status, /sessions, /run <goal>, /resume [follow-up], /pause, /stop, /tasks, /task <id> status|pause|stop, /help.');
      return;
    }
    if (chatId !== String(paired)) return;
    const [commandRaw, ...rest] = input.split(/\s+/), command = commandRaw.split('@')[0].toLowerCase(), argument = rest.join(' ').trim();
    try {
      if (command === '/help' || command === '/start') return this.reply(token, chatId, 'Commands: /status, /sessions, /run <goal>, /resume [follow-up], /pause, /stop, /tasks, /task <id> status|pause|stop, /disconnect. Runs use current RabbitHole provider and workspace permissions; action approvals remain in VS Code.');
      if (command === '/disconnect') { await this.context.globalState.update(CHAT_KEY, undefined); return this.reply(token, chatId, 'Phone pairing removed. Reconnect from RabbitHole: Connect Telegram.'); }
      if (command === '/status') {
        const state = this.getState();
        return this.reply(token, chatId, `Workspace: ${state.workspace || 'none'}\nSession: ${state.session || 'none'} (${state.sessionStatus || 'idle'})\nRunning: ${state.running ? 'yes' : 'no'}\nPermissions: edits ${state.allowEdits ? 'on' : 'off'}, commands ${state.allowCommands ? 'on' : 'off'}\nProvider: ${state.providerDisplay || state.provider || 'configured provider'}`);
      }
      if (command === '/sessions') {
        const sessions = await this.listSessions();
        return this.reply(token, chatId, sessions.length ? sessions.slice(0, 20).map(item => `${item.id} · ${item.status} · ${safeText(item.goal, 120)}`).join('\n') : 'No saved sessions.');
      }
      if (command === '/run') {
        if (!argument) return this.reply(token, chatId, 'Usage: /run <goal>');
        if (this.getState().running || this.getState().preparing) return this.reply(token, chatId, 'A run is already active. Use /pause or /stop first.');
        await this.reply(token, chatId, `Starting in ${this.getState().workspace || 'the active workspace'} with the current VS Code permissions. Desktop action approvals may still be required.`);
        void this.run({ goal: argument, executionMode: this.getState().sessionMode || 'build', edits: this.getState().allowEdits, commands: this.getState().allowCommands }).catch(error => this.reply(token, chatId, `Run could not start: ${safeText(error.message, 500)}`).catch(() => {}));
        return;
      }
      if (command === '/resume') {
        const state = this.getState();
        if (state.running || state.preparing) return this.reply(token, chatId, 'A run is already active.');
        const session = state.session;
        if (!session) return this.reply(token, chatId, 'No selected session to resume. Open it in RabbitHole first.');
        await this.reply(token, chatId, `Resuming session ${session}. Desktop action approvals may still be required.`);
        void this.run({ goal: argument, resume: true, session, edits: state.allowEdits, commands: state.allowCommands }).catch(error => this.reply(token, chatId, `Resume could not start: ${safeText(error.message, 500)}`).catch(() => {}));
        return;
      }
      if (command === '/pause') return this.reply(token, chatId, (await this.pause()) ? 'Pause requested.' : 'No active run to pause.');
      if (command === '/stop') return this.reply(token, chatId, (await this.stop()) ? 'Stop requested.' : 'No active run to stop.');
      if (command === '/tasks') {
        const mux = this.getMultiplexer(), tasks = mux?.tasks || [];
        return this.reply(token, chatId, tasks.length ? tasks.slice(0, 30).map(task => `${task.id} · ${task.status} · ${safeText(task.title || task.goal, 100)}`).join('\n') : 'No multiplexer tasks loaded.');
      }
      if (command === '/task') {
        const [id, action] = rest;
        const mux = this.getMultiplexer(), task = mux?.task?.(id);
        if (!task) return this.reply(token, chatId, 'Task not found in the open multiplexer project.');
        if (action === 'status') return this.reply(token, chatId, `${task.id} · ${task.status}\n${safeText(task.summary || task.lastError || task.goal, 1000)}`);
        if (action === 'pause') return this.reply(token, chatId, await mux.pauseTaskCallback(id) ? 'Task pause requested.' : 'Task is not running.');
        if (action === 'stop') return this.reply(token, chatId, await mux.stopTaskCallback(id) ? 'Task stop requested.' : 'Task is not running.');
        return this.reply(token, chatId, 'Usage: /task <id> status|pause|stop');
      }
      return this.reply(token, chatId, 'Unknown command. Send /help.');
    } catch (error) { return this.reply(token, chatId, `Command failed: ${safeText(error.message, 500)}`); }
  }

  async publish(event) {
    const token = await this.context.secrets.get(TOKEN_KEY), chatId = await this.context.globalState.get(CHAT_KEY);
    if (!token || !chatId || this.closed) return;
    const task = event?.taskId ? `Task ${event.taskId}: ` : '';
    let text = '';
    if (event?.kind === 'session') text = `${task}started ${event.session?.goal || 'agent session'} (${event.session?.id || ''})`;
    else if (event?.kind === 'result' && event.result?.summary) text = `${task}${event.result.summary}`;
    else if (event?.kind === 'result' && event.result?.question) text = `${task}Agent needs input: ${event.result.question}`;
    else if (event?.kind === 'idle') text = `${task}Agent paused and is waiting for input.`;
    else if (event?.kind === 'status' && /complete|failed|paused|waiting|cancel/i.test(event.text || '')) text = `${task}${event.text}`;
    if (text) await this.reply(token, chatId, text).catch(error => this.output.appendLine(`Telegram notification failed: ${safeText(error.message, 160)}`));
  }
}

module.exports = { TelegramBridge, TOKEN_KEY, safeText };
