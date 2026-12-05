'use strict';

// Small, dependency-free document adapter for the shared RabbitHole workspace
// store. Records are immutable revisions: concurrent writers create siblings
// instead of overwriting one another. Consumers resolve the revision graph and
// must surface siblings as conflicts.
const crypto = require('node:crypto');

const SCHEMA_VERSION = 1;
const MAX_RECORD_BYTES = 2 * 1024 * 1024;
const PROVIDERS = new Set(['qdrant', 'weaviate', 'opensearch', 'elasticsearch']);
const RECORD_TYPES = new Set(['workspace_manifest', 'workspace_file', 'workspace_revision', 'workspace_change_set', 'agent_session', 'session_page', 'multiplexer_board', 'multiplexer_followups', 'migration_journal', 'migration_lock']);
const SCHEMA_MANIFEST = Object.freeze({ version: SCHEMA_VERSION, recordTypes: Object.freeze([...RECORD_TYPES]), fields: Object.freeze({ schemaVersion: 'integer', tenantId: 'keyword', workspaceId: 'keyword', recordType: 'keyword', recordId: 'keyword', revision: 'keyword', parentRevision: 'keyword', createdAt: 'date', updatedAt: 'date', actorId: 'keyword', contentHash: 'keyword', payload: 'bounded-json' }) });
const SAFE_NAME = /^[a-zA-Z][a-zA-Z0-9_-]{0,62}$/;
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const safeId = value => typeof value === 'string' && SAFE_ID.test(value);

function exactFields(value, allowed, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !allowed.includes(key))) throw Error(label + ' has an invalid shape.');
}

function validatePayload(type, payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw Error('Database record payload must be an object.');
  if (type === 'workspace_manifest') {
    exactFields(payload, ['format', 'tenantId', 'workspaceId', 'provider', 'collection', 'schemaVersion', 'recordTypes'], 'Workspace manifest payload');
    if (payload.format !== 'rabbithole-workspace/v1' || !safeId(payload.tenantId) || !safeId(payload.workspaceId) || !PROVIDERS.has(payload.provider) || !SAFE_NAME.test(payload.collection || '') || payload.schemaVersion !== SCHEMA_VERSION || !Array.isArray(payload.recordTypes) || payload.recordTypes.length !== RECORD_TYPES.size || new Set(payload.recordTypes).size !== RECORD_TYPES.size || payload.recordTypes.some(type => !RECORD_TYPES.has(type))) throw Error('Workspace manifest is invalid or incompatible.');
  } else if (type === 'workspace_file') {
    exactFields(payload, ['path', 'deleted', 'contentHash', 'byteLength', 'encoding', 'chunks', 'mode', 'resolves', 'changeSetId'], 'Workspace-file payload');
    if (typeof payload.path !== 'string' || !payload.path || payload.path.startsWith('/') || payload.path.includes('\\') || payload.path.includes(':') || payload.path.split('/').some(part => !part || part === '.' || part === '..' || part === '.git' || part === '.codingagentlib' || part === '.codingagentlib-rust')) throw Error('Workspace-file path is invalid.');
    if (typeof payload.deleted !== 'boolean' || !/^[a-f0-9]{64}$/.test(payload.contentHash || '') || !Number.isSafeInteger(payload.byteLength) || payload.byteLength < 0 || payload.byteLength > 64 * 1024 * 1024 || payload.encoding !== 'base64' || !Array.isArray(payload.chunks) || payload.chunks.length > 86) throw Error('Workspace-file metadata is invalid.');
    if (payload.deleted && (payload.byteLength !== 0 || payload.chunks.length)) throw Error('Deleted workspace files cannot contain bytes or chunks.');
    if (payload.deleted && payload.mode !== undefined) throw Error('Deleted workspace files cannot carry permission bits.');
    if (payload.mode !== undefined && (!Number.isInteger(payload.mode) || payload.mode < 0 || payload.mode > 0o777)) throw Error('Workspace file mode must contain only regular permission bits.');
    let bytes = 0;
    for (const chunk of payload.chunks) { exactFields(chunk, ['recordId', 'revision', 'bytes'], 'Workspace chunk reference'); if (!safeId(chunk.recordId) || !safeId(chunk.revision) || !Number.isSafeInteger(chunk.bytes) || chunk.bytes < 1 || chunk.bytes > 768 * 1024) throw Error('Workspace chunk reference is invalid.'); bytes += chunk.bytes; }
    if (bytes !== payload.byteLength) throw Error('Workspace chunk sizes do not match the file length.');
    if (payload.resolves !== undefined && (!Array.isArray(payload.resolves) || payload.resolves.length > 32 || payload.resolves.some(id => !safeId(id)))) throw Error('Workspace resolution list is invalid.');
    if (payload.changeSetId !== undefined && !safeId(payload.changeSetId)) throw Error('Workspace change-set identity is invalid.');
  } else if (type === 'workspace_revision') {
    exactFields(payload, ['pathHash', 'revision', 'index', 'count', 'data'], 'Workspace-chunk payload');
    if (!/^[a-f0-9]{64}$/.test(payload.pathHash || '') || !safeId(payload.revision) || !Number.isSafeInteger(payload.index) || payload.index < 0 || !Number.isSafeInteger(payload.count) || payload.count < 1 || payload.count > 86 || payload.index >= payload.count || typeof payload.data !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(payload.data)) throw Error('Workspace-chunk metadata is invalid.');
    const bytes = Buffer.from(payload.data, 'base64'); if (!bytes.length || bytes.length > 768 * 1024 || bytes.toString('base64') !== payload.data) throw Error('Workspace chunk exceeds its size limit or is not canonical base64.');
  } else if (type === 'workspace_change_set') {
    exactFields(payload, ['format', 'files'], 'Workspace change-set payload');
    if (payload.format !== 'workspace-change-set/v1' || !Array.isArray(payload.files) || payload.files.length < 1 || payload.files.length > 1000) throw Error('Workspace change-set metadata is invalid.');
    const paths = new Set(); for (const file of payload.files) {
      exactFields(file, ['path', 'revision', 'contentHash', 'deleted', 'mode'], 'Workspace change-set file');
      if (typeof file.path !== 'string' || !file.path || file.path.startsWith('/') || file.path.includes('\\') || file.path.includes(':') || file.path.split('/').some(part => !part || part === '.' || part === '..' || part === '.git' || part === '.codingagentlib' || part === '.codingagentlib-rust') || paths.has(file.path) || !safeId(file.revision) || !/^[a-f0-9]{64}$/.test(file.contentHash || '') || typeof file.deleted !== 'boolean' || !file.deleted && file.mode !== undefined && (!Number.isInteger(file.mode) || file.mode < 0 || file.mode > 0o777) || file.deleted && file.mode !== undefined) throw Error('Workspace change-set file is invalid or duplicated.');
      paths.add(file.path);
    }
  } else if (type === 'session_page') {
    exactFields(payload, ['sessionId', 'snapshotRevision', 'pageIndex', 'events', 'eventsHash'], 'Session-page payload');
    if (!safeId(payload.sessionId) || !safeId(payload.snapshotRevision) || !Number.isSafeInteger(payload.pageIndex) || payload.pageIndex < 0 || payload.pageIndex > 10000 || !Array.isArray(payload.events) || payload.eventsHash !== undefined && (typeof payload.eventsHash !== 'string' || !/^[a-f0-9]{64}$/.test(payload.eventsHash) || crypto.createHash('sha256').update(JSON.stringify(payload.events)).digest('hex') !== payload.eventsHash) || Buffer.byteLength(JSON.stringify(payload.events)) > 1024 * 1024) throw Error('Session-page metadata or event hash is invalid.');
  } else if (type === 'agent_session') {
    exactFields(payload, ['format', 'metadata', 'pages', 'eventCount', 'resolves'], 'Session payload');
    if (payload.format !== 'codingagentlib-rust/session-v1' || !payload.metadata || typeof payload.metadata !== 'object' || Array.isArray(payload.metadata) || !Array.isArray(payload.pages) || payload.pages.length > 10001 || !Number.isSafeInteger(payload.eventCount) || payload.eventCount < 0 || payload.eventCount > 1000000 || payload.resolves !== undefined && (!Array.isArray(payload.resolves) || payload.resolves.length > 32 || payload.resolves.some(id => !safeId(id)))) throw Error('Session metadata is invalid.');
    if (payload.metadata.followupSuggestions !== undefined && (!Array.isArray(payload.metadata.followupSuggestions) || payload.metadata.followupSuggestions.length > 3 || payload.metadata.followupSuggestions.some(value => typeof value !== 'string' || !value.trim() || Buffer.byteLength(value) > 2000))) throw Error('Session follow-up suggestions are invalid or exceed their size limit.');
    let eventCount = 0;
    for (const page of payload.pages) { exactFields(page, ['recordId', 'revision', 'count', 'snapshotRevision', 'eventsHash'], 'Session page reference'); if (!safeId(page.recordId) || !safeId(page.revision) || !Number.isSafeInteger(page.count) || page.count < 1 || page.snapshotRevision !== undefined && !safeId(page.snapshotRevision) || page.eventsHash !== undefined && (typeof page.eventsHash !== 'string' || !/^[a-f0-9]{64}$/.test(page.eventsHash))) throw Error('Session page reference is invalid.'); eventCount += page.count; }
    if (eventCount !== payload.eventCount) throw Error('Session page counts do not match the session manifest.');
  } else if (type === 'multiplexer_board') {
    exactFields(payload, ['tasks', 'resolves'], 'Multiplexer-board payload');
    if (!Array.isArray(payload.tasks) || payload.tasks.length > 10000 || payload.resolves !== undefined && (!Array.isArray(payload.resolves) || payload.resolves.length > 32 || payload.resolves.some(id => !safeId(id)))) throw Error('Multiplexer-board metadata is invalid.');
    const ids = new Set(); for (const task of payload.tasks) { if (!task || typeof task !== 'object' || Array.isArray(task) || !safeId(task.id) || ids.has(task.id)) throw Error('Multiplexer board contains an invalid or duplicate task.'); ids.add(task.id); }
  } else if (type === 'multiplexer_followups') {
    exactFields(payload, ['format', 'tasks', 'resolves'], 'Multiplexer-followups payload');
    if (payload.format !== 'multiplexer-followups/v1' || !payload.tasks || typeof payload.tasks !== 'object' || Array.isArray(payload.tasks) || Object.keys(payload.tasks).length > 100 || Object.keys(payload.tasks).some(id => !safeId(id)) || payload.resolves !== undefined && (!Array.isArray(payload.resolves) || payload.resolves.length > 32 || payload.resolves.some(id => !safeId(id)))) throw Error('Multiplexer-followups metadata is invalid.');
  } else if (type === 'migration_lock') {
    exactFields(payload, ['format', 'runId', 'ownerActorId'], 'Migration-lock payload');
    if (payload.format !== 'rabbithole-migration-lock/v1' || !safeId(payload.runId) || !safeId(payload.ownerActorId)) throw Error('Migration-lock metadata is invalid.');
  } else if (type === 'migration_journal') {
    exactFields(payload, ['format', 'runId', 'sourceFingerprint', 'status', 'startedAt', 'updatedAt', 'partitions', 'lastError'], 'Migration-journal payload');
    if (payload.format !== 'rabbithole-shared-migration/v1' || !safeId(payload.runId) || !/^[a-f0-9]{64}$/.test(payload.sourceFingerprint || '') || !['running', 'failed', 'complete'].includes(payload.status) || !Number.isFinite(Date.parse(payload.startedAt)) || !Number.isFinite(Date.parse(payload.updatedAt)) || !Array.isArray(payload.partitions) || payload.partitions.length > 10000 || payload.lastError !== null && !['provider', 'source_changed', 'verification', 'cancelled', 'unknown'].includes(payload.lastError)) throw Error('Migration-journal metadata is invalid.');
    const ids = new Set(); for (const partition of payload.partitions) { exactFields(partition, ['id', 'status', 'itemCount', 'byteCount', 'result'], 'Migration partition'); if (!safeId(partition.id) || ids.has(partition.id) || !['pending', 'running', 'complete', 'failed'].includes(partition.status) || !Number.isSafeInteger(partition.itemCount) || partition.itemCount < 0 || !Number.isSafeInteger(partition.byteCount) || partition.byteCount < 0) throw Error('Migration partition is invalid.'); if (partition.result !== undefined && (partition.status !== 'complete' || !partition.result || typeof partition.result !== 'object' || Array.isArray(partition.result) || Object.keys(partition.result).length > 16 || Object.entries(partition.result).some(([key, value]) => !/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(key) || !['string', 'number', 'boolean'].includes(typeof value) || typeof value === 'string' && value.length > 256 || typeof value === 'number' && !Number.isFinite(value)))) throw Error('Migration partition result summary is invalid.'); ids.add(partition.id); }
    if (payload.status === 'complete' && payload.partitions.some(partition => partition.status !== 'complete') || payload.status === 'failed' && payload.partitions.some(partition => partition.status === 'running')) throw Error('Migration journal status does not match its partition states.');
  } else throw Error('Database record type is unsupported.');
}

function validateRecordIdentity(doc) {
  const { recordType: type, recordId, revision, payload } = doc;
  if (type === 'workspace_manifest' && (recordId !== payload.workspaceId || revision !== 'manifest-v1')) throw Error('Workspace manifest record identity does not match its payload.');
  if (type === 'workspace_file' && recordId !== idFor(payload.path)) throw Error('Workspace-file record ID does not match its canonical path.');
  if (type === 'workspace_revision' && (recordId !== idFor(payload.pathHash + '\0' + payload.revision + '\0' + payload.index) || revision !== payload.revision + '.' + payload.index)) throw Error('Workspace chunk record identity does not match its file revision.');
  if (type === 'workspace_change_set' && recordId !== revision) throw Error('Workspace change-set record ID must match its revision.');
  if (type === 'session_page' && (recordId !== payload.sessionId + '.' + payload.snapshotRevision + '.' + payload.pageIndex || revision !== payload.snapshotRevision + '.' + payload.pageIndex)) throw Error('Session-page record identity does not match its session snapshot.');
  if (type === 'agent_session' && payload.metadata.id !== undefined && payload.metadata.id !== recordId) throw Error('Session record ID does not match its metadata.');
  if (type === 'multiplexer_board' && recordId !== 'board') throw Error('Multiplexer board record ID is invalid.');
  if (type === 'multiplexer_followups' && recordId !== 'multiplexer-followups') throw Error('Multiplexer follow-up record ID is invalid.');
  if (type === 'migration_lock' && (recordId !== 'workspace-migration' || revision !== 'active-v1')) throw Error('Migration-lock record identity is invalid.');
  if (type === 'migration_journal' && recordId !== 'workspace-migration') throw Error('Migration-journal record ID is invalid.');
}

function normalizedConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Shared database settings are invalid.');
  const provider = String(raw.provider || '').toLowerCase();
  if (!PROVIDERS.has(provider)) throw Error('Choose Qdrant, Weaviate, OpenSearch or Elasticsearch.');
  let endpoint;
  try { endpoint = new URL(raw.endpoint); } catch { throw Error('Database endpoint must be an absolute URL.'); }
  if (!['https:', 'http:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) throw Error('Database endpoint must use HTTP(S) without embedded credentials, query parameters or fragments.');
  if (endpoint.pathname !== '/') throw Error('Database endpoint must be the provider origin without an API path prefix.');
  if (endpoint.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname)) throw Error('Remote database endpoints must use HTTPS.');
  const collection = String(raw.collection || 'rabbithole_workspace');
  if (!SAFE_NAME.test(collection)) throw Error('Database collection/index name is invalid.');
  if ((provider === 'opensearch' || provider === 'elasticsearch') && collection !== collection.toLowerCase()) throw Error('OpenSearch and Elasticsearch index names must be lowercase.');
  const tenantId = String(raw.tenantId || '').trim(), workspaceId = String(raw.workspaceId || '').trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/.test(tenantId) || !/^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/.test(workspaceId)) throw Error('Tenant and workspace IDs must be stable opaque IDs (3–128 safe characters).');
  return { provider, endpoint: endpoint.toString().replace(/\/$/, ''), collection, tenantId, workspaceId };
}

function record(raw, config) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Database record must be an object.');
  const allowed = ['recordType', 'recordId', 'revision', 'parentRevision', 'actorId', 'createdAt', 'payload'];
  if (Object.keys(raw).some(key => !allowed.includes(key))) throw Error('Database record contains unknown fields.');
  if (!RECORD_TYPES.has(raw.recordType)) throw Error('Database record type is unsupported.');
  for (const [name, value] of [['recordId', raw.recordId], ['revision', raw.revision], ['actorId', raw.actorId]]) if (!safeId(value)) throw Error('Database record ' + name + ' is invalid.');
  if (raw.parentRevision !== null && raw.parentRevision !== undefined && !safeId(raw.parentRevision)) throw Error('Database parent revision is invalid.');
  const createdAt = raw.createdAt || new Date().toISOString();
  if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) throw Error('Database record timestamp is invalid.');
  const payload = JSON.parse(JSON.stringify(raw.payload));
  validatePayload(raw.recordType, payload);
  validateRecordIdentity({ recordType: raw.recordType, recordId: raw.recordId, revision: raw.revision, payload });
  if (raw.recordType === 'migration_lock' && payload.ownerActorId !== raw.actorId) throw Error('Migration-lock owner must match the record actor.');
  const payloadBytes = Buffer.byteLength(JSON.stringify(payload));
  if (payloadBytes > MAX_RECORD_BYTES) throw Error('Database record exceeds the 2 MB limit; split it into immutable chunks.');
  const canonical = { schemaVersion: SCHEMA_VERSION, tenantId: config.tenantId, workspaceId: config.workspaceId, recordType: raw.recordType, recordId: raw.recordId, revision: raw.revision, parentRevision: raw.parentRevision || null, createdAt, updatedAt: createdAt, actorId: raw.actorId, contentHash: crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex'), payload };
  return canonical;
}

function validateStored(doc, config, recordType) {
  exactFields(doc, ['schemaVersion', 'tenantId', 'workspaceId', 'recordType', 'recordId', 'revision', 'parentRevision', 'createdAt', 'updatedAt', 'actorId', 'contentHash', 'payload', ...(config.provider === 'weaviate' ? ['payloadJson'] : [])], 'Stored database record');
  if (!doc || doc.schemaVersion !== SCHEMA_VERSION || doc.tenantId !== config.tenantId || doc.workspaceId !== config.workspaceId || doc.recordType !== recordType || !RECORD_TYPES.has(doc.recordType) || !safeId(doc.recordId) || !safeId(doc.revision) || (doc.parentRevision !== null && doc.parentRevision !== undefined && !safeId(doc.parentRevision)) || !safeId(doc.actorId) || typeof doc.contentHash !== 'string' || !/^[a-f0-9]{64}$/.test(doc.contentHash) || !Number.isFinite(Date.parse(doc.createdAt)) || !Number.isFinite(Date.parse(doc.updatedAt))) throw Error('Database returned a record outside the workspace schema or isolation boundary.');
  if (config.provider === 'weaviate' && doc.payloadJson !== JSON.stringify(doc.payload)) throw Error('Weaviate payload representations do not match.');
  validatePayload(doc.recordType, doc.payload);
  validateRecordIdentity(doc);
  if (Buffer.byteLength(JSON.stringify(doc.payload)) > MAX_RECORD_BYTES) throw Error('Database record exceeds the configured record size bound.');
  if (crypto.createHash('sha256').update(JSON.stringify(doc.payload)).digest('hex') !== doc.contentHash) throw Error('Database record content hash does not match its payload.');
  return doc;
}

function idFor(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
function weaviateUuid(value) { const hex = idFor(value); return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`; }
function weaviateTenant(config) { return 'w' + idFor(config.tenantId + '\0' + config.workspaceId); }

class RemoteWorkspaceStore {
  constructor(rawConfig, { apiKey = '', fetchImpl = globalThis.fetch, timeoutMs = 10000 } = {}) {
    this.config = normalizedConfig(rawConfig);
    if (typeof fetchImpl !== 'function') throw Error('HTTP fetch is unavailable in this VS Code host.');
    if (!Number.isInteger(timeoutMs) || timeoutMs < 500 || timeoutMs > 30000) throw Error('Database timeout must be between 500 and 30000 ms.');
    this.fetch = fetchImpl; this.apiKey = String(apiKey || ''); this.timeoutMs = timeoutMs;
    this.className = this.config.collection.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase()).replace(/^([a-z])/, (_, char) => char.toUpperCase());
  }

  async request(path, { method = 'GET', body, allowNotFound = false, headers = {}, retryable = ['GET', 'HEAD'].includes(method) } = {}) {
    const url = new URL(path, this.config.endpoint + '/');
    if (url.origin !== new URL(this.config.endpoint).origin) throw Error('Database adapter rejected a cross-origin request.');
    const auth = this.config.provider === 'qdrant' ? (this.apiKey ? { 'api-key': this.apiKey } : {}) : this.config.provider === 'elasticsearch' ? (this.apiKey ? { Authorization: 'ApiKey ' + this.apiKey } : {}) : (this.apiKey ? { Authorization: 'Bearer ' + this.apiKey } : {});
    for (let attempt = 0; attempt < (retryable ? 3 : 1); attempt++) {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const response = await this.fetch(url, { method, redirect: 'error', signal: controller.signal, headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...auth, ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        if (allowNotFound && response.status === 404) return null;
        const text = await response.text();
        if (Buffer.byteLength(text) > 8 * 1024 * 1024) throw Error('Database response exceeds 8 MB.');
        let value = null; if (text) { try { value = JSON.parse(text); } catch { if (response.ok) throw Error('Database returned invalid JSON.'); value = { message: text.slice(0, 300) }; } }
        if (!response.ok) {
          const error = Error(`Database ${response.status}: ${String(value?.error?.reason || value?.error || value?.message || response.statusText || 'request failed').slice(0, 300)}`);
          error.retryableStatus = [429, 502, 503, 504].includes(response.status);
          const header = response.headers?.get?.('retry-after');
          const seconds = Number(header);
          const dateDelay = header && !Number.isFinite(seconds) ? Date.parse(header) - Date.now() : 0;
          error.retryDelayMs = Number.isFinite(seconds) && seconds >= 0 ? Math.min(2000, seconds * 1000) : Number.isFinite(dateDelay) && dateDelay > 0 ? Math.min(2000, dateDelay) : 0;
          throw error;
        }
        return value;
      } catch (error) {
        const transient = error.name === 'AbortError' || error.retryableStatus || error instanceof TypeError || ['ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN'].includes(error.code);
        if (!retryable || !transient || attempt === 2) {
          if (error.name === 'AbortError') throw Error('Database request timed out after ' + (attempt + 1) + ' attempt(s).');
          throw error;
        }
        const backoff = error.retryDelayMs || 200 * (2 ** attempt) + Math.floor(Math.random() * 100);
        await new Promise(resolve => setTimeout(resolve, backoff));
      } finally { clearTimeout(timer); }
    }
    throw Error('Database request failed after retries.');
  }

  async health() {
    const p = this.config.provider;
    if (p === 'qdrant') return this.request('/collections/' + encodeURIComponent(this.config.collection));
    if (p === 'weaviate') return this.request('/v1/schema/' + encodeURIComponent(this.className));
    return this.request('/' + encodeURIComponent(this.config.collection) + '/_mapping');
  }

  async createSchemaIfMissing(create, read) {
    try { await create(); }
    catch (error) {
      // Another install may have won the same first-setup race. Recover only
      // when the resource now exists; verifySchema still rejects incompatibility.
      const current = await read().catch(() => null);
      if (!current) throw error;
    }
  }

  async ensureSchema() {
    const p = this.config.provider, collection = encodeURIComponent(this.config.collection);
    if (p === 'qdrant') {
      const instance = await this.request('/');
      const version = typeof instance?.version === 'string' ? instance.version.match(/^(\d+)\.(\d+)\.(\d+)/) : null;
      if (!version) throw Error('Could not verify the Qdrant server version; shared storage requires Qdrant 1.17 or newer.');
      const [, major, minor] = version.map(Number);
      if (major < 1 || major === 1 && minor < 17) throw Error(`Qdrant ${instance.version} is too old for insert-only immutable revisions; upgrade to Qdrant 1.17 or newer.`);
      const current = await this.request('/collections/' + collection, { allowNotFound: true });
      if (!current) await this.createSchemaIfMissing(
        () => this.request('/collections/' + collection, { method: 'PUT', body: { vectors: {} } }),
        () => this.request('/collections/' + collection),
      );
      // Qdrant recommends payload indexes for fields used by filters. Create
      // these before ingestion so concurrent team installs avoid table scans.
      const info = current || await this.request('/collections/' + collection);
      const vectors = info?.result?.config?.params?.vectors;
      if (!vectors || typeof vectors !== 'object' || Array.isArray(vectors) || Object.keys(vectors).length) throw Error('This Qdrant collection is not payload-only. Create a dedicated payload-only collection; shared revisions do not write embedding vectors.');
      const indexedFields = info?.result?.payload_schema || {};
      for (const field of ['tenantId', 'workspaceId', 'recordType', 'recordId', 'revision', 'contentHash']) {
        const existing = indexedFields[field];
        if (!existing) {
          try { await this.request('/collections/' + collection + '/index?wait=true', { method: 'PUT', body: { field_name: field, field_schema: 'keyword' } }); }
          catch (error) {
            const refreshed = await this.request('/collections/' + collection).catch(() => null), actual = refreshed?.result?.payload_schema?.[field];
            if (actual?.data_type !== 'keyword') throw error;
          }
        }
        else if (existing.data_type && existing.data_type !== 'keyword') throw Error('Qdrant payload index ' + field + ' has an incompatible type; create a new versioned collection and migrate before enabling shared writes.');
      }
      return this.verifySchema();
    }
    if (p === 'weaviate') {
      const meta = await this.request('/v1/meta');
      const version = typeof meta?.version === 'string' ? meta.version.match(/^(\d+)\.(\d+)\.(\d+)/) : null;
      if (!version) throw Error('Could not verify the Weaviate server version; shared storage requires Weaviate 1.20 or newer for native multi-tenant collections.');
      const [, major, minor] = version.map(Number);
      if (major < 1 || major === 1 && minor < 20) throw Error(`Weaviate ${meta.version} is too old for native multi-tenant collections; upgrade to Weaviate 1.20 or newer.`);
      const current = await this.request('/v1/schema/' + encodeURIComponent(this.className), { allowNotFound: true });
      if (!current) await this.createSchemaIfMissing(
        () => this.request('/v1/schema', { method: 'POST', body: { class: this.className, vectorizer: 'none', multiTenancyConfig: { enabled: true, autoTenantCreation: false }, properties: [
        ['schemaVersion', 'int'], ['tenantId', 'text'], ['workspaceId', 'text'], ['recordType', 'text'], ['recordId', 'text'], ['revision', 'text'], ['parentRevision', 'text'], ['createdAt', 'date'], ['updatedAt', 'date'], ['actorId', 'text'], ['contentHash', 'text'], ['payloadJson', 'text'],
        ].map(([name, dataType]) => ({ name, dataType: [dataType], indexFilterable: ['tenantId', 'workspaceId', 'recordType', 'recordId', 'revision', 'contentHash'].includes(name), indexSearchable: false })) } }),
        () => this.request('/v1/schema/' + encodeURIComponent(this.className), { allowNotFound: true }),
      );
      const verified = await this.verifySchema();
      await this.ensureWeaviateTenant();
      return verified;
    }
    const properties = Object.fromEntries(Object.entries(SCHEMA_MANIFEST.fields).map(([field, type]) => [field, type === 'bounded-json' ? { type: 'object', enabled: false } : { type }]));
    const mapping = { dynamic: 'strict', properties };
    const current = await this.request('/' + collection + '/_mapping', { allowNotFound: true });
    if (!current) await this.createSchemaIfMissing(
      () => this.request('/' + collection, { method: 'PUT', body: { mappings: mapping, settings: { number_of_shards: 1, number_of_replicas: 1, 'index.mapping.total_fields.limit': 64 } } }),
      () => this.request('/' + collection + '/_mapping', { allowNotFound: true }),
    );
    else await this.request('/' + collection + '/_mapping', { method: 'PUT', body: mapping });
    return this.verifySchema();
  }

  async ensureWorkspaceManifest() {
    const { tenantId, workspaceId } = this.config;
    const payload = { format: 'rabbithole-workspace/v1', tenantId, workspaceId, provider: this.config.provider, collection: this.config.collection, schemaVersion: SCHEMA_VERSION, recordTypes: [...RECORD_TYPES].sort() };
    const existing = await this.get('workspace_manifest', workspaceId, 'manifest-v1');
    if (!existing.length) {
      await this.append({ recordType: 'workspace_manifest', recordId: workspaceId, revision: 'manifest-v1', parentRevision: null, actorId: 'shared-schema', payload });
    }
    const verified = await this.get('workspace_manifest', workspaceId, 'manifest-v1');
    if (verified.length !== 1 || JSON.stringify(verified[0].payload) !== JSON.stringify(payload)) throw Error('The shared database workspace manifest does not match this tenant, workspace or schema. Verify the IDs or migrate the database before connecting.');
    return verified[0];
  }

  async verifySchema() {
    const p = this.config.provider, schema = await this.health();
    if (p === 'qdrant') {
      const vectors = schema?.result?.config?.params?.vectors;
      if (!vectors || typeof vectors !== 'object' || Array.isArray(vectors) || Object.keys(vectors).length) throw Error('This Qdrant collection must be payload-only; shared revisions do not write embedding vectors.');
      const payload = schema?.result?.payload_schema || {};
      for (const field of ['tenantId', 'workspaceId', 'recordType', 'recordId', 'revision', 'contentHash']) if (payload[field]?.data_type !== 'keyword') throw Error('Qdrant schema is missing the required keyword payload index: ' + field);
      return { provider: p, schemaVersion: SCHEMA_VERSION, recordTypes: [...RECORD_TYPES] };
    }
    if (p === 'weaviate') {
      if (schema?.multiTenancyConfig?.enabled !== true) throw Error('Weaviate shared-store collection must enable server-side tenant isolation. Create a versioned multi-tenant collection and migrate before enabling shared writes.');
      const expected = { schemaVersion: 'int', tenantId: 'text', workspaceId: 'text', recordType: 'text', recordId: 'text', revision: 'text', parentRevision: 'text', createdAt: 'date', updatedAt: 'date', actorId: 'text', contentHash: 'text', payloadJson: 'text' };
      const properties = new Map((schema?.properties || []).map(item => [item.name, item]));
      for (const [name, type] of Object.entries(expected)) if (!properties.get(name)?.dataType?.includes(type)) throw Error('Weaviate schema has a missing or incompatible property: ' + name);
      for (const name of Object.keys(expected)) {
        const property = properties.get(name), shouldFilter = ['tenantId', 'workspaceId', 'recordType', 'recordId', 'revision', 'contentHash'].includes(name);
        if (property.indexFilterable !== shouldFilter || property.indexSearchable !== false) throw Error('Weaviate schema has an unsafe or inefficient index configuration for property: ' + name + '. Create a versioned collection with the declared schema before enabling shared writes.');
      }
      if (schema?.vectorizer !== 'none') throw Error('Weaviate shared-store collection must not generate vectors from workspace payloads.');
      return { provider: p, schemaVersion: SCHEMA_VERSION, recordTypes: [...RECORD_TYPES] };
    }
    const indexName = this.config.collection, mapping = schema?.[indexName]?.mappings || Object.values(schema || {})[0]?.mappings;
    if (!mapping || mapping.dynamic !== 'strict') throw Error('Search index must use strict dynamic mapping before shared writes are enabled.');
    for (const [field, type] of Object.entries(SCHEMA_MANIFEST.fields)) {
      const property = mapping.properties?.[field], expected = type === 'bounded-json' ? 'object' : type;
      if (!property || property.type !== expected || (type === 'bounded-json' && property.enabled !== false)) throw Error('Search index has a missing or incompatible schema field: ' + field);
    }
    return { provider: p, schemaVersion: SCHEMA_VERSION, recordTypes: [...RECORD_TYPES] };
  }

  async ensureWeaviateTenant() {
    const tenant = weaviateTenant(this.config), endpoint = '/v1/schema/' + encodeURIComponent(this.className) + '/tenants';
    try { await this.request(endpoint, { method: 'POST', body: [{ name: tenant }] }); }
    catch (error) {
      const existing = await this.request(endpoint + '/' + encodeURIComponent(tenant), { allowNotFound: true }).catch(() => null);
      if (!existing || existing.name !== tenant) throw error;
    }
  }

  async append(raw) {
    const doc = record(raw, this.config), natural = [doc.tenantId, doc.workspaceId, doc.recordType, doc.recordId, doc.revision].join('\0');
    const provider = this.config.provider, id = idFor(natural);
    let result;
    try {
      if (provider === 'qdrant') {
        const pointId = weaviateUuid(natural);
        result = await this.request('/collections/' + encodeURIComponent(this.config.collection) + '/points?wait=true&ordering=strong&update_mode=insert_only', { method: 'PUT', body: { points: [{ id: pointId, vector: {}, payload: doc }] }, retryable: true });
      } else if (provider === 'weaviate') {
        const uuid = weaviateUuid(natural);
        const { payload, ...metadata } = doc;
        result = await this.request('/v1/objects?consistency_level=ALL', { method: 'POST', body: { class: this.className, id: uuid, tenant: weaviateTenant(this.config), properties: { ...metadata, payloadJson: JSON.stringify(payload) } }, retryable: true });
      } else result = await this.request('/' + encodeURIComponent(this.config.collection) + '/_create/' + id + '?refresh=wait_for', { method: 'PUT', body: doc, retryable: true });
    } catch (error) {
      // Deterministic IDs make a retry safe only when the existing immutable
      // revision has exactly the same digest.
      const existing = await this.get(doc.recordType, doc.recordId, doc.revision).catch(() => []);
      if (!existing.length) throw error;
      if (existing.some(item => item.contentHash !== doc.contentHash)) throw Error('Immutable database revision ID already exists with different content. Resolve the writer conflict before retrying.');
      return { id, revision: doc.revision, idempotent: true };
    }
    const stored = await this.get(doc.recordType, doc.recordId, doc.revision);
    if (!stored.some(item => item.contentHash === doc.contentHash)) throw Error('Database acknowledged the write but read-back verification did not find the matching revision.');
    return { id, revision: doc.revision, result };
  }

  async get(recordType, recordId, revision) {
    const c = this.config, filter = { tenantId: c.tenantId, workspaceId: c.workspaceId, recordType, recordId, revision };
    if (c.provider === 'qdrant') {
      const result = await this.request('/collections/' + encodeURIComponent(c.collection) + '/points/scroll?consistency=all', { method: 'POST', body: { limit: 2, with_payload: true, with_vector: false, filter: { must: Object.entries(filter).map(([key, value]) => ({ key, match: { value } })) } }, retryable: true });
      return (result?.result?.points || []).map(point => validateStored(point.payload, c, recordType));
    }
    if (c.provider === 'elasticsearch' || c.provider === 'opensearch') {
      const result = await this.request('/' + encodeURIComponent(c.collection) + '/_search', { method: 'POST', body: { size: 2, query: { bool: { filter: Object.entries(filter).map(([key, value]) => ({ term: { [key]: value } })) } } }, retryable: true });
      return (result?.hits?.hits || []).map(hit => validateStored(hit._source, c, recordType));
    }
    const uuid = weaviateUuid([c.tenantId, c.workspaceId, recordType, recordId, revision].join('\0'));
    const item = await this.request('/v1/objects/' + encodeURIComponent(this.className) + '/' + uuid + '?tenant=' + encodeURIComponent(weaviateTenant(c)) + '&consistency_level=ALL', { allowNotFound: true });
    if (!item) return [];
    const properties = item.properties || {};
    let payload;
    try { payload = JSON.parse(properties.payloadJson || 'null'); } catch { throw Error('Weaviate record payload is invalid JSON.'); }
    return [validateStored({ ...properties, payload }, c, recordType)];
  }

  async remove(recordType, recordId, revision, expectedContentHash) {
    if (recordType !== 'migration_lock' || recordId !== 'workspace-migration' || revision !== 'active-v1' || !/^[a-f0-9]{64}$/.test(expectedContentHash || '')) throw Error('Only the active shared migration lock can be removed.');
    const docs = await this.get(recordType, recordId, revision);
    if (!docs.length) return false;
    if (docs.length !== 1 || docs[0].contentHash !== expectedContentHash) throw Error('Database record changed before removal; no record was deleted.');
    const natural = [this.config.tenantId, this.config.workspaceId, recordType, recordId, revision].join('\0'), id = idFor(natural);
    if (this.config.provider === 'qdrant') {
      // Qdrant evaluates the payload filter as part of the delete operation.
      // A stale releaser therefore cannot delete a lock recreated with a new
      // content hash between the read above and this request.
      const filter = { must: Object.entries({ tenantId: this.config.tenantId, workspaceId: this.config.workspaceId, recordType, recordId, revision, contentHash: expectedContentHash }).map(([key, value]) => ({ key, match: { value } })) };
      await this.request('/collections/' + encodeURIComponent(this.config.collection) + '/points/delete?wait=true&ordering=strong', { method: 'POST', body: { filter }, retryable: false });
    } else if (this.config.provider === 'weaviate') {
      // The schema verifier requires contentHash to have a filterable index.
      // Match the exact lock identity and digest in the delete operation so a
      // stale releaser cannot remove a replacement created after its read.
      const where = { operator: 'And', operands: Object.entries({ tenantId: this.config.tenantId, workspaceId: this.config.workspaceId, recordType, recordId, revision, contentHash: expectedContentHash }).map(([path, value]) => ({ path: [path], operator: 'Equal', valueText: value })) };
      const result = await this.request('/v1/batch/objects?tenant=' + encodeURIComponent(weaviateTenant(this.config)) + '&consistency_level=ALL', { method: 'DELETE', body: { match: { class: this.className, where }, output: 'minimal', dryRun: false }, retryable: false });
      const batch = result?.results;
      if (!batch || !Number.isSafeInteger(batch.matches) || !Number.isSafeInteger(batch.successful) || batch.failed !== 0 || batch.matches !== batch.successful || batch.successful > 1) throw Error('Weaviate did not confirm a unique conditional migration-lock deletion; inspect the lock before recovery.');
    } else {
      const path = '/' + encodeURIComponent(this.config.collection) + '/_doc/' + id, current = await this.request(path, { allowNotFound: true, retryable: true });
      if (current?._source) {
        const doc = validateStored(current._source, this.config, recordType);
        if (doc.contentHash !== expectedContentHash) throw Error('Database record changed before removal; no record was deleted.');
        if (!Number.isSafeInteger(current._seq_no) || !Number.isSafeInteger(current._primary_term)) throw Error('Database did not return conditional-delete metadata; no record was removed.');
        await this.request(path + '?if_seq_no=' + current._seq_no + '&if_primary_term=' + current._primary_term + '&refresh=wait_for', { method: 'DELETE', retryable: false });
      }
    }
    const after = await this.get(recordType, recordId, revision);
    if (after.some(doc => doc.contentHash === expectedContentHash)) throw Error('Database record removal was not visible after provider acknowledgement.');
    if (after.length) throw Error('A replacement database record appeared during removal; it was retained.');
    return true;
  }

  async acquireMigrationLock(runId, actorId) {
    const recordId = 'workspace-migration', revision = 'active-v1', payload = { format: 'rabbithole-migration-lock/v1', runId, ownerActorId: actorId };
    try { await this.append({ recordType: 'migration_lock', recordId, revision, parentRevision: null, actorId, payload }); }
    catch (error) {
      const current = await this.get('migration_lock', recordId, revision).catch(() => []);
      if (current.length === 1 && current[0].payload.runId === runId && current[0].payload.ownerActorId === actorId) return current[0];
      if (!current.length) throw error;
      throw Error('Another VS Code install owns the shared migration lock. Wait for it to finish, or confirm the previous migration is stopped before resuming. ' + String(error.message || error));
    }
    const current = await this.get('migration_lock', recordId, revision);
    if (current.length !== 1 || current[0].payload.runId !== runId || current[0].payload.ownerActorId !== actorId) throw Error('Shared migration lock could not be verified. No migration work was started.');
    return current[0];
  }

  async releaseMigrationLock(runId, actorId, { staleRecovery = false } = {}) {
    const docs = await this.get('migration_lock', 'workspace-migration', 'active-v1');
    if (!docs.length) return false;
    if (docs.length !== 1 || docs[0].payload.runId !== runId || docs[0].payload.ownerActorId !== actorId) throw Error('This install does not own the active migration lock; it was retained.');
    return this.remove('migration_lock', 'workspace-migration', 'active-v1', docs[0].contentHash);
  }

  async list(recordType, { pageSize = 500, recordId } = {}) {
    if (!RECORD_TYPES.has(recordType)) throw Error('Database record type is unsupported.');
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 500) throw Error('Database page size must be between 1 and 500.');
    if (recordId !== undefined && (typeof recordId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(recordId))) throw Error('Database record ID is invalid.');
    const c = this.config, where = { tenantId: c.tenantId, workspaceId: c.workspaceId, recordType, ...(recordId ? { recordId } : {}) };
    const output = []; let cursor = null, offset = 0;
    for (let page = 0; page < 1000; page++) {
      let docs = [], next = null;
      if (c.provider === 'qdrant') {
        const body = { limit: pageSize, with_payload: true, with_vector: false, filter: { must: Object.entries(where).map(([key, value]) => ({ key, match: { value } })) }, ...(cursor !== null ? { offset: cursor } : {}) };
      const result = await this.request('/collections/' + encodeURIComponent(c.collection) + '/points/scroll?consistency=all', { method: 'POST', body, retryable: true });
        const points = result?.result?.points || []; docs = points.map(point => point.payload); next = result?.result?.next_page_offset ?? null;
      } else if (c.provider === 'opensearch' || c.provider === 'elasticsearch') {
        const body = { size: pageSize, sort: [{ recordId: 'asc' }, { revision: 'asc' }], query: { bool: { filter: Object.entries(where).map(([key, value]) => ({ term: { [key]: value } })) } }, ...(cursor ? { search_after: cursor } : {}) };
        const result = await this.request('/' + encodeURIComponent(c.collection) + '/_search', { method: 'POST', body, retryable: true });
        const hits = result?.hits?.hits || []; docs = hits.map(hit => hit._source); next = hits.length === pageSize ? hits[hits.length - 1].sort : null;
      } else {
        // The REST cursor is class-wide, so filter the returned page locally.
        // This keeps the adapter usable where GraphQL is disabled.
        const query = new URLSearchParams({ class: this.className, limit: String(pageSize), tenant: weaviateTenant(c), consistency_level: 'ALL' });
        if (cursor) query.set('after', cursor);
        const result = await this.request('/v1/objects?' + query.toString());
        const items = result?.objects || [];
        docs = items.map(item => {
          const properties = item.properties || {};
          let payload;
          try { payload = JSON.parse(properties.payloadJson || 'null'); } catch { throw Error('Weaviate record payload is invalid JSON.'); }
          return { ...properties, payload, _objectId: item.id };
        }).filter(doc => Object.entries(where).every(([key, value]) => doc[key] === value));
        cursor = items.length ? items[items.length - 1].id : null;
        next = items.length === pageSize ? cursor : null;
      }
      for (const doc of docs) {
        validateStored(doc, c, recordType);
        if (Buffer.byteLength(JSON.stringify(doc)) > MAX_RECORD_BYTES + 4096) throw Error('Database record exceeds the configured record size bound.');
        output.push(doc);
      }
      if (next === null || next === undefined || next === '') return output;
      if (c.provider !== 'weaviate') cursor = next;
    }
    throw Error('Database listing exceeded the 500000-record safety bound.');
  }
}

module.exports = { RemoteWorkspaceStore, normalizedConfig, SCHEMA_VERSION, MAX_RECORD_BYTES, RECORD_TYPES, SCHEMA_MANIFEST, validatePayload, validateStored };
