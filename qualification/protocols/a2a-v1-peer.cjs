'use strict';

const assert = require('node:assert/strict');
const { Message } = require('@a2a-js/sdk');
const {
  ClientFactory,
  ClientFactoryOptions,
  DefaultAgentCardResolver,
  JsonRpcTransportFactory,
} = require('@a2a-js/sdk/client');

async function main() {
  const base = process.argv[2];
  assert.ok(base, 'pass the local suite server origin');
  const fetchImpl = async (input, init = {}) => {
    const headers = new Headers(init.headers || {});
    headers.set('Origin', base);
    headers.set('X-Architex-Request', '1');
    headers.set('A2A-Version', '1.0');
    return fetch(input, { ...init, headers });
  };
  const options = ClientFactoryOptions.createFrom(ClientFactoryOptions.default, {
    transports: [new JsonRpcTransportFactory({ fetchImpl })],
    cardResolver: new DefaultAgentCardResolver({ fetchImpl }),
  });
  const client = await new ClientFactory(options).createFromUrl(base);
  const task = await client.sendMessage({
    message: Message.fromJSON({
      messageId: 'official-v1-message',
      role: 'ROLE_USER',
      parts: [{ text: 'official v1 peer message' }],
    }),
  });
  assert.equal(task.status.state, 3, 'official SDK should decode TASK_STATE_COMPLETED');
  assert.match(task.history.at(-1).parts[0].content.value, /official v1 peer message/);
  const fetched = await client.getTask({ id: task.id });
  assert.equal(fetched.id, task.id);
  await assert.rejects(client.cancelTask({ id: task.id }), /terminal|cancel/i);

  const missingVersion = await fetch(base + '/api/a2a/v1', {
    method: 'POST',
    headers: { Origin: base, 'X-Architex-Request': '1', 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 8, method: 'GetTask', params: { id: task.id } }),
  });
  const versionError = await missingVersion.json();
  assert.equal(missingVersion.status, 400);
  assert.deepEqual(versionError.supportedVersions, ['1.0']);

  const streaming = await fetchImpl(base + '/api/a2a/v1', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'SendStreamingMessage', params: { message: { role: 'ROLE_USER', parts: [{ text: 'stream request' }] } } }),
  });
  assert.equal((await streaming.json()).error.code, -32004);
  console.log('PASS official A2A 1.0 SDK peer: card discovery, SendMessage/GetTask, terminal CancelTask rejection, version negotiation and explicit unsupported-stream response.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
