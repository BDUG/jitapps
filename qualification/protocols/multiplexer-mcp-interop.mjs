import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {Client as MCP2026Client} from '@modelcontextprotocol/client';
import {StdioClientTransport as MCP2026StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {EmptyResultSchema} from '@modelcontextprotocol/sdk/types.js';
import BridgeModule from '../../codingagentlib/vscode/src/multiplexer-mcp-bridge.cjs';
import ProviderModule from '../../codingagentlib/vscode/src/multiplexer-view.cjs';
import Model from '../../codingagentlib/vscode/src/multiplexer-model.cjs';

const {MultiplexerMcpBridge} = BridgeModule;
const {MultiplexerViewProvider} = ProviderModule;
const bridgeEntry = path.resolve('codingagentlib/vscode/src/multiplexer-mcp-bridge.cjs');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'multiplexer-mcp-interop-'));
const workspace = path.join(root, 'workspace');
const clients = [];
const transports = [];
let runCount = 0;
let provider;
let bridge;

function stateStore() {
  const values = new Map();
  return {
    get(key, fallback) { return values.has(key) ? values.get(key) : fallback; },
    async update(key, value) { values.set(key, value); },
  };
}

function unwrap(result) {
  assert.equal(result.isError, false, result.content?.map(item => item.text || '').join('\n'));
  assert.ok(result.structuredContent, `MCP tool should return structured receipt data: ${JSON.stringify(result)}`);
  return result.structuredContent;
}

function errorText(result) {
  assert.equal(result.isError, true, 'invalid or unauthorized tool call must fail');
  return (result.content || []).map(item => item.text || '').join('\n');
}

async function connect(record, name) {
  const transport = new StdioClientTransport({command: process.execPath, args: [bridgeEntry, '--stdio', record.configPath]});
  const client = new Client({name, version: '1.0.0'}, {capabilities: {}});
  const request = client.request.bind(client);
  client.request = async (frame, ...args) => {
    const response = await request(frame, ...args);
    if (frame.method === 'initialize') client.qualificationProtocolVersion = response?.protocolVersion;
    return response;
  };
  transports.push(transport); clients.push(client);
  await client.connect(transport);
  return client;
}

async function connectModern(record, name) {
  const transport = new MCP2026StdioClientTransport({command: process.execPath, args: [bridgeEntry, '--stdio', record.configPath]});
  const client = new MCP2026Client({name, version: '1.0.0'}, {versionNegotiation: {mode: {pin: '2026-07-28'}}});
  transports.push(transport); clients.push(client);
  await client.connect(transport);
  assert.equal(client.getProtocolEra(), 'modern');
  assert.equal(client.getNegotiatedProtocolVersion(), '2026-07-28');
  return client;
}

try {
  await fs.mkdir(workspace, {recursive: true});
  const workspaceChoices = [{name: 'MCP qualification fixture', root: workspace}];
  provider = new MultiplexerViewProvider({
    vscode: {workspace: {getConfiguration: () => ({get: (_key, fallback) => fallback})}},
    context: {workspaceState: stateStore(), globalState: stateStore(), subscriptions: [], extensionUri: {fsPath: process.cwd()}},
    getWorkspaceRoot: () => workspace,
    getWorkspaceChoices: () => workspaceChoices,
    getModelChoices: async () => [],
    runTask: async () => { runCount++; throw Error('MCP must never start task work.'); },
  });
  const recipient = Model.queueTask(Model.createTask({title: 'Queued recipient', goal: 'Wait for an accepted handoff.'}, 'interop_recipient'));
  await provider.writeBoard(workspace, [recipient]);
  await provider.load();

  bridge = new MultiplexerMcpBridge({storageRoot: path.join(root, 'extension-storage'), provider});
  assert.equal(await bridge.activate(), 0);
  const ownerRecord = await bridge.addClient({workspaceRoot: workspace, actorName: 'Independent reviewer'});
  const ownerClient = await connect(ownerRecord, 'independent-mcp-client');
  const serverInfo = ownerClient.getServerVersion();
  assert.equal(serverInfo?.name, 'rabbithole-agent-multiplexer');
  assert.equal(ownerClient.qualificationProtocolVersion, '2025-11-25');

  const modernClient = await connectModern(ownerRecord, 'independent-mcp-2026-client');
  assert.equal(modernClient.getServerVersion()?.name, 'RabbitHole Agent Multiplexer');
  const modernTools = await modernClient.listTools();
  assert.equal(modernTools.tools.length, 6);
  const modernBoard = await modernClient.callTool({name: 'task_board_list', arguments: {}});
  assert.equal(modernBoard.isError, false);
  assert.equal(modernBoard.structuredContent.total, 1);

  const listedTools = await ownerClient.listTools();
  const toolNames = listedTools.tools.map(tool => tool.name);
  assert.deepEqual(toolNames, ['task_board_list', 'task_board_read', 'task_board_draft', 'task_board_update', 'task_board_handoff', 'task_board_comment']);
  const draftTool = listedTools.tools.find(tool => tool.name === 'task_board_draft');
  assert.ok(draftTool.inputSchema.required.includes('idempotencyKey'));
  assert.equal(toolNames.some(name => /queue|run|permission|workspace/i.test(name)), false);
  await assert.rejects(ownerClient.request({method: 'board/not-real'}, EmptyResultSchema), /Method not found/);

  const initial = unwrap(await ownerClient.callTool({name: 'task_board_list', arguments: {}}));
  assert.equal(initial.total, 1);
  assert.equal(initial.tasks[0].id, recipient.id);
  const revision0 = initial.boardRevision;
  assert.match(errorText(await ownerClient.callTool({name: 'task_board_draft', arguments: {
    title: 'Missing idempotency key', goal: 'This malformed write must not be accepted.', boardRevision: revision0,
  }})), /idempotencyKey/);
  const draftArgs = {title: 'Independent MCP proposal', goal: 'Propose safe work without starting it.', boardRevision: revision0, idempotencyKey: 'draft-1'};
  const draft = unwrap(await ownerClient.callTool({name: 'task_board_draft', arguments: draftArgs}));
  assert.equal(draft.status, 'draft');
  assert.equal(draft.proposedBy.name, 'Independent reviewer');
  const retry = unwrap(await ownerClient.callTool({name: 'task_board_draft', arguments: draftArgs}));
  assert.equal(retry.receiptId, draft.receiptId, 'same-key retry must return the original durable receipt');
  assert.match(errorText(await ownerClient.callTool({name: 'task_board_draft', arguments: {...draftArgs, title: 'Different payload'}})), /already used for a different operation or payload/);
  const afterDraft = unwrap(await ownerClient.callTool({name: 'task_board_list', arguments: {}}));
  assert.equal(afterDraft.total, 2, 'idempotent retry must not duplicate the task');
  const savedDraft = afterDraft.tasks.find(task => task.id === draft.id);
  assert.equal(savedDraft.status, 'draft');
  assert.equal(savedDraft.createdByAgentName, 'Independent reviewer');
  const taskRead = unwrap(await ownerClient.callTool({name: 'task_board_read', arguments: {taskId: draft.id}}));
  assert.equal(taskRead.task.goal, draftArgs.goal);

  provider.activeTaskId = 'fixture-running-task';
  const activeWrite = await ownerClient.callTool({name: 'task_board_comment', arguments: {
    taskId: draft.id, message: 'This write must wait.', boardRevision: afterDraft.boardRevision, idempotencyKey: 'active-write-1',
  }});
  assert.match(errorText(activeWrite), /unavailable while workspace agent work is active/);
  provider.activeTaskId = '';

  const outsiderRecord = await bridge.addClient({workspaceRoot: workspace, actorName: 'Unrelated client'});
  const outsider = await connect(outsiderRecord, 'independent-mcp-outsider');
  const outsiderRevision = unwrap(await outsider.callTool({name: 'task_board_list', arguments: {}})).boardRevision;
  const deniedUpdate = await outsider.callTool({name: 'task_board_update', arguments: {
    taskId: draft.id, boardRevision: outsiderRevision, title: 'Unauthorized edit', idempotencyKey: 'outsider-update-1',
  }});
  assert.match(errorText(deniedUpdate), /only draft tasks they proposed/);

  const closedRecord = await bridge.addClient({workspaceRoot: path.join(root, 'closed-workspace'), actorName: 'Closed workspace client'});
  const closedClient = await connect(closedRecord, 'closed-workspace-mcp-client');
  assert.match(errorText(await closedClient.callTool({name: 'task_board_list', arguments: {}})), /workspace is no longer open/);

  const stale = await ownerClient.callTool({name: 'task_board_update', arguments: {
    taskId: draft.id, boardRevision: revision0, title: 'Stale edit', idempotencyKey: 'stale-update-1',
  }});
  assert.match(errorText(stale), /changed since it was read/);
  const latest = unwrap(await ownerClient.callTool({name: 'task_board_list', arguments: {}}));
  const updated = unwrap(await ownerClient.callTool({name: 'task_board_update', arguments: {
    taskId: draft.id, boardRevision: latest.boardRevision, title: 'Revised MCP proposal', idempotencyKey: 'owner-update-1',
  }}));
  assert.equal(updated.status, 'draft_updated');

  const afterUpdate = unwrap(await ownerClient.callTool({name: 'task_board_list', arguments: {}}));
  const comment = unwrap(await ownerClient.callTool({name: 'task_board_comment', arguments: {
    taskId: draft.id, message: 'Please inspect this proposal.', boardRevision: afterUpdate.boardRevision, idempotencyKey: 'comment-1',
  }}));
  assert.equal(comment.status, 'commented');
  const commentedRead = unwrap(await ownerClient.callTool({name: 'task_board_read', arguments: {taskId: draft.id}}));
  assert.equal(commentedRead.task.comments[0].senderAgentName, 'Independent reviewer');
  const afterComment = unwrap(await ownerClient.callTool({name: 'task_board_list', arguments: {}}));
  const handoff = unwrap(await ownerClient.callTool({name: 'task_board_handoff', arguments: {
    targetTaskId: recipient.id, message: 'Review the proposed task.', boardRevision: afterComment.boardRevision, idempotencyKey: 'handoff-1',
  }}));
  assert.equal(handoff.status, 'pending_acceptance');
  assert.equal(provider.tasks.find(task => task.id === recipient.id).messages[0].status, 'pending');
  assert.equal(provider.tasks.find(task => task.id === draft.id).comments[0].senderAgentName, 'Independent reviewer');
  const recipientRead = unwrap(await ownerClient.callTool({name: 'task_board_read', arguments: {taskId: recipient.id}}));
  assert.equal(recipientRead.task.messages[0].statusMeaning, 'Awaiting human acceptance or dismissal.');
  assert.equal(runCount, 0, 'board tools must not queue or execute work');

  const receipts = bridge.listReceipts(ownerRecord.id);
  assert.ok(receipts.some(item => item.idempotencyKey === 'draft-1' && item.status === 'completed'));
  assert.ok(receipts.some(item => item.idempotencyKey === 'active-write-1' && item.status === 'uncertain'));
  assert.ok(receipts.some(item => item.idempotencyKey === 'stale-update-1' && item.status === 'uncertain'));
  const journalText = await fs.readFile(bridge.receiptFile(ownerRecord.id), 'utf8');
  assert.equal(journalText.includes(draftArgs.goal), false, 'receipt journal must not persist task goals');
  if (process.platform !== 'win32') assert.equal((await fs.stat(ownerRecord.configPath)).mode & 0o077, 0, 'credential file must be private on POSIX');

  const credential = JSON.parse(await fs.readFile(ownerRecord.configPath, 'utf8'));
  const invalidConfig = path.join(root, 'invalid-client.json');
  await fs.writeFile(invalidConfig, JSON.stringify({...credential, token: '0'.repeat(64)}), {mode: 0o600});
  const invalidClient = await connect({configPath: invalidConfig}, 'invalid-token-client');
  await assert.rejects(invalidClient.listTools(), /RabbitHole board bridge is unavailable/);

  await bridge.revokeClient(outsiderRecord.id);
  await assert.rejects(outsider.listTools(), /RabbitHole board bridge is unavailable/);

  console.log(JSON.stringify({format: 'independent-protocol-qualification/v1', protocol: 'MCP Agent Multiplexer board',
    peers: [{name: '@modelcontextprotocol/sdk', version: '1.32.2', protocolVersion: ownerClient.qualificationProtocolVersion},
      {name: '@modelcontextprotocol/client', version: '2.5.0', protocolVersion: modernClient.getNegotiatedProtocolVersion()}],
    server: serverInfo, passed: true,
    checks: ['six scoped tools with no queue/run/permission operations', 'workspace-bound board read', 'draft attribution',
      'idempotent same-payload retry and changed-payload rejection', 'only proposing identity can update a draft',
      'stale revision rejection', 'task read and attributed discussion comment', 'pending handoff requires later human acceptance',
      'active-work write gate', 'closed-workspace rejection', 'no task execution', 'receipt persistence without task goals',
      '2026 stateless discovery, metadata negotiation, tool listing and structured read',
      'private credential file', 'invalid-token rejection', 'live revocation rejection', 'unsupported method rejection',
      'missing idempotency key rejection']}));
} finally {
  for (const client of clients.reverse()) await client.close().catch(() => {});
  for (const transport of transports) await transport.close().catch(() => {});
  if (bridge) await bridge.dispose().catch(() => {});
  if (provider) {
    provider.shuttingDown = true;
    if (provider.scheduledTaskTimer) clearTimeout(provider.scheduledTaskTimer);
    if (provider.cliRuntimeTimer) clearTimeout(provider.cliRuntimeTimer);
  }
  await fs.rm(root, {recursive: true, force: true});
}
