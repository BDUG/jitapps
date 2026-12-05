(function (root) {
  'use strict';
  const STATUSES = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];
  const STATUS_LABELS = {
    backlog: 'Backlog',
    todo: 'To Do',
    in_progress: 'In Progress',
    in_review: 'In Review',
    done: 'Done',
  };
  const TYPES = ['epic', 'story', 'task', 'bug', 'subtask'];
  const PRIORITIES = ['lowest', 'low', 'medium', 'high', 'highest'];

  const schema = {
    type: 'object',
    required: ['kind', 'version', 'name', 'projectKey', 'sprints', 'issues'],
    properties: {
      kind: { const: 'trackix-project' },
      version: { type: 'integer', minimum: 1 },
      name: { type: 'string', minLength: 1, maxLength: 160 },
      projectKey: { type: 'string', minLength: 2, maxLength: 12 },
      nextNumber: { type: 'integer', minimum: 1 },
      activeId: { type: ['string', 'null'] },
      sprints: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'name', 'state'],
          properties: {
            id: { type: 'string', minLength: 1 },
            name: { type: 'string', minLength: 1, maxLength: 120 },
            goal: { type: 'string', maxLength: 500 },
            state: { enum: ['active', 'planned', 'closed'] },
          },
        },
      },
      issues: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'key', 'type', 'summary', 'status', 'priority'],
          properties: {
            id: { type: 'string', minLength: 1 },
            key: { type: 'string', minLength: 2, maxLength: 24 },
            type: { enum: TYPES },
            summary: { type: 'string', minLength: 1, maxLength: 240 },
            description: { type: 'string', maxLength: 8000 },
            status: { enum: STATUSES },
            priority: { enum: PRIORITIES },
            assignee: { type: 'string', maxLength: 120 },
            reporter: { type: 'string', maxLength: 120 },
            sprintId: { type: ['string', 'null'] },
            parentKey: { type: ['string', 'null'] },
            points: { type: ['number', 'null'], minimum: 0, maximum: 100 },
            labels: { type: 'array', items: { type: 'string', maxLength: 40 } },
            blockedBy: { type: 'array', items: { type: 'string', maxLength: 24 } },
            trackerLinks: { type: 'array', maxItems: 20, items: { type: 'object' } },
            comments: {
              type: 'array',
              items: {
                type: 'object',
                required: ['id', 'author', 'text'],
                properties: {
                  id: { type: 'string' },
                  author: { type: 'string', maxLength: 120 },
                  text: { type: 'string', maxLength: 4000 },
                  createdAt: { type: 'string' },
                },
              },
            },
          },
        },
      },
      requirements: { type: 'array', maxItems: 1000, items: { type: 'object', required: ['id', 'issueKey', 'text', 'version'], properties: { id: { type: 'string', minLength: 1, maxLength: 100 }, issueKey: { type: 'string', minLength: 2, maxLength: 24 }, text: { type: 'string', minLength: 1, maxLength: 2000 }, command: { type: 'string', maxLength: 500 }, args: { type: 'array', maxItems: 100, items: { type: 'string', maxLength: 20000 } }, version: { type: 'integer', minimum: 1, maximum: 1000000 }, createdAt: { type: 'string', maxLength: 40 } } } },
      evidence: { type: 'array', maxItems: 2000, items: { type: 'object' } },
    },
  };

  function createDefault() {
    return {
      kind: 'trackix-project',
      version: 2,
      name: 'Core Platform Board',
      projectKey: 'TRK',
      nextNumber: 5,
      activeId: 'iss-1',
      sprints: [
        { id: 'spr-1', name: 'Sprint 14', goal: 'Ship auth hardening and board triage', state: 'active' },
        { id: 'spr-2', name: 'Sprint 15', goal: 'Telemetry export & audit filters', state: 'planned' },
      ],
      issues: [
        {
          id: 'iss-1',
          key: 'TRK-1',
          type: 'epic',
          summary: 'Authentication & Workspace Isolation',
          description: 'End-to-end token validation and workspace boundary enforcement.',
          status: 'in_progress',
          priority: 'highest',
          assignee: 'Alice',
          reporter: 'Dirk',
          sprintId: 'spr-1',
          parentKey: null,
          points: 8,
          labels: ['security', 'core'],
          blockedBy: [],
          comments: [],
          trackerLinks: [],
        },
        {
          id: 'iss-2',
          key: 'TRK-2',
          type: 'story',
          summary: 'Add rate-limit headers to API gateway',
          description: 'Return Retry-After and X-RateLimit-Remaining on 429 responses.',
          status: 'todo',
          priority: 'high',
          assignee: 'Bob',
          reporter: 'Alice',
          sprintId: 'spr-1',
          parentKey: 'TRK-1',
          points: 3,
          labels: ['api'],
          blockedBy: [],
          comments: [],
          trackerLinks: [],
        },
        {
          id: 'iss-3',
          key: 'TRK-3',
          type: 'bug',
          summary: 'Fix stale cache key on project rename',
          description: 'Renaming a board leaves an orphaned entry in local storage.',
          status: 'in_review',
          priority: 'high',
          assignee: 'Alice',
          reporter: 'Bob',
          sprintId: 'spr-1',
          parentKey: 'TRK-1',
          points: 2,
          labels: ['bug'],
          blockedBy: [],
          comments: [],
          trackerLinks: [],
        },
        {
          id: 'iss-4',
          key: 'TRK-4',
          type: 'task',
          summary: 'Document OTLP trace export schema',
          description: 'Add examples for span attributes and resource metadata.',
          status: 'backlog',
          priority: 'medium',
          assignee: '',
          reporter: 'Dirk',
          sprintId: 'spr-2',
          parentKey: null,
          points: 2,
          labels: ['docs'],
          blockedBy: ['TRK-2'],
          comments: [],
          trackerLinks: [],
        },
      ],
      requirements: [],
      evidence: [],
    };
  }

  function validate(candidate) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw Error('Expected a trackiX project object.');
    }
    const name = String(candidate.name || '').trim();
    if (!name || name.length > 160) throw Error('Project name must be 1–160 characters.');
    const projectKey = String(candidate.projectKey || 'TRK').trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9]{1,11}$/.test(projectKey)) {
      throw Error('Project key must be 2–12 uppercase alphanumeric characters starting with a letter.');
    }
    if (!Array.isArray(candidate.sprints)) throw Error('sprints must be an array.');
    if (!Array.isArray(candidate.issues)) throw Error('issues must be an array.');
    if (candidate.requirements !== undefined && !Array.isArray(candidate.requirements)) throw Error('requirements must be an array.');
    if ((candidate.requirements || []).length > 1000) throw Error('Acceptance requirements are limited to 1000 records.');
    if (candidate.evidence !== undefined && !Array.isArray(candidate.evidence)) throw Error('evidence must be an array.');
    if ((candidate.evidence || []).length > 2000) throw Error('Evidence is limited to 2000 records.');

    const sprintIds = new Set();
    const sprints = candidate.sprints.map((s, idx) => {
      if (!s || typeof s !== 'object') throw Error('Invalid sprint entry.');
      const id = String(s.id || `spr-${idx + 1}`).trim();
      const sName = String(s.name || '').trim();
      if (!id || !sName) throw Error('Each sprint needs an id and name.');
      if (sprintIds.has(id)) throw Error(`Duplicate sprint id: ${id}`);
      sprintIds.add(id);
      const state = ['active', 'planned', 'closed'].includes(s.state) ? s.state : 'planned';
      return { id, name: sName.slice(0, 120), goal: String(s.goal || '').slice(0, 500), state };
    });

    const issueIds = new Set();
    const issueKeys = new Set();
    let maxNum = 0;
    const issues = candidate.issues.map((raw, idx) => {
      if (!raw || typeof raw !== 'object') throw Error('Invalid issue entry.');
      const id = String(raw.id || `iss-${idx + 1}`).trim();
      const key = String(raw.key || `${projectKey}-${idx + 1}`).trim().toUpperCase();
      const summary = String(raw.summary || '').trim();
      if (!id || !key || !summary) throw Error('Each issue requires id, key, and summary.');
      if (issueIds.has(id)) throw Error(`Duplicate issue id: ${id}`);
      if (issueKeys.has(key)) throw Error(`Duplicate issue key: ${key}`);
      issueIds.add(id);
      issueKeys.add(key);
      const numMatch = /-(\d+)$/.exec(key);
      if (numMatch) maxNum = Math.max(maxNum, Number(numMatch[1]));
      const type = TYPES.includes(raw.type) ? raw.type : 'task';
      const status = STATUSES.includes(raw.status) ? raw.status : 'backlog';
      const priority = PRIORITIES.includes(raw.priority) ? raw.priority : 'medium';
      const sprintId = raw.sprintId && sprintIds.has(String(raw.sprintId)) ? String(raw.sprintId) : null;
      const points = raw.points === null || raw.points === undefined || raw.points === ''
        ? null
        : (Number.isFinite(Number(raw.points)) && Number(raw.points) >= 0 && Number(raw.points) <= 100 ? Number(raw.points) : null);
      const labels = Array.isArray(raw.labels)
        ? [...new Set(raw.labels.map(l => String(l || '').trim()).filter(Boolean).slice(0, 20))]
        : [];
      const blockedBy = Array.isArray(raw.blockedBy)
        ? [...new Set(raw.blockedBy.map(b => String(b || '').trim().toUpperCase()).filter(b => b && b !== key))]
        : [];
      const comments = Array.isArray(raw.comments)
        ? raw.comments.filter(c => c && typeof c === 'object' && String(c.text || '').trim()).map((c, ci) => ({
            id: String(c.id || `cmt-${ci + 1}`),
            author: String(c.author || 'User').slice(0, 120),
            text: String(c.text).slice(0, 4000),
            createdAt: String(c.createdAt || ''),
          }))
        : [];
      const trackerLinks = Array.isArray(raw.trackerLinks) ? raw.trackerLinks.slice(-20).map(link => {
        const provider = String(link?.provider || '');
        const id = String(link?.id || '').slice(0, 200);
        const url = String(link?.url || '').slice(0, 1000);
        const createdAt = String(link?.createdAt || '').slice(0, 40);
        const remoteKey = String(link?.remoteKey || id).slice(0, 200);
        const defaults = { github: 'https://api.github.com', gitlab: 'https://gitlab.com', linear: 'https://api.linear.app', plane: 'https://api.plane.so', taiga: 'https://api.taiga.io' };
        const baseUrl = String(link?.baseUrl || defaults[provider] || '').slice(0, 1000);
        const target = String(link?.target || '').slice(0, 500);
        const workspace = String(link?.workspace || '').slice(0, 200);
        const projectId = String(link?.projectId || '').slice(0, 200);
        const safeUrl = value => {
          if (!value) return true;
          try {
            const parsed = new URL(value);
            return (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)))
              && !parsed.username && !parsed.password && !parsed.search && !parsed.hash;
          } catch { return false; }
        };
        if (!['jira', 'linear', 'youtrack', 'github', 'gitlab', 'plane', 'openproject', 'redmine', 'taiga'].includes(provider) || !id
          || !/^[A-Za-z0-9._:-]{1,200}$/.test(remoteKey) || !safeUrl(url) || !safeUrl(baseUrl)) throw Error('Invalid external tracker issue reference.');
        const jiraVersion = String(link?.jiraVersion || '3');
        const jiraUser = String(link?.jiraUser || '').slice(0, 320);
        if (provider === 'jira' && !['2', '3'].includes(jiraVersion)) throw Error('Invalid Jira REST version.');
        return { provider, id, remoteKey, url, baseUrl, target, workspace, projectId, createdAt, ...(provider === 'jira' ? { jiraVersion, jiraUser } : {}) };
      }) : [];
      return {
        id,
        key,
        type,
        summary: summary.slice(0, 240),
        description: String(raw.description || '').slice(0, 8000),
        status,
        priority,
        assignee: String(raw.assignee || '').trim().slice(0, 120),
        reporter: String(raw.reporter || '').trim().slice(0, 120),
        sprintId,
        parentKey: raw.parentKey ? String(raw.parentKey).trim().toUpperCase() : null,
        points,
        labels,
        blockedBy,
        comments,
        trackerLinks,
      };
    });

    const activeId = candidate.activeId && issueIds.has(String(candidate.activeId))
      ? String(candidate.activeId)
      : (issues[0]?.id || null);
    const revisions = Object.fromEntries(issues.map(issue => [issue.key, issueRevision(issue)]));
    const requirementIds = new Set();
    const requirements = Array.isArray(candidate.requirements) ? candidate.requirements.map((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error('Invalid acceptance requirement.');
      const id = String(item.id || `requirement-${index + 1}`).trim();
      if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,99}$/.test(id) || requirementIds.has(id)) throw Error('Acceptance requirement IDs must be unique and safe.');
      requirementIds.add(id);
      const issueKey = String(item.issueKey || '').trim().toUpperCase();
      if (!issueKeys.has(issueKey)) throw Error(`Acceptance requirement references unknown issue: ${issueKey}`);
      const text = redactEvidenceText(item.text).trim();
      if (!text || text.length > 2000) throw Error('Acceptance requirement text must be 1–2000 characters.');
      const command = String(item.command || '').trim();
      if (command.length > 500 || command.includes('\0')) throw Error('Acceptance check executable must be at most 500 characters without NUL.');
      const args = item.args === undefined ? [] : item.args;
      if (!Array.isArray(args) || args.length > 100 || args.some(arg => typeof arg !== 'string' || arg.includes('\0') || arg.length > 20000)
        || args.reduce((total, arg) => total + new TextEncoder().encode(arg).length, 0) > 64000) throw Error('Acceptance check arguments must be up to 100 text arguments totaling at most 64 KB.');
      const version = item.version === undefined ? 1 : item.version;
      if (!Number.isInteger(version) || version < 1 || version > 1000000) throw Error('Acceptance requirement version must be 1–1000000.');
      const createdAt = String(item.createdAt || new Date(0).toISOString()).slice(0, 40);
      return { id, issueKey, text, ...(command ? { command, args: args.slice() } : {}), version, createdAt };
    }) : [];
    const requirementById = new Map(requirements.map(item => [item.id, item]));
    const evidence = Array.isArray(candidate.evidence) ? candidate.evidence.slice(-2000).map((item, index) => {
      if (!item || typeof item !== 'object') throw Error('Invalid evidence entry.');
      const type = ['goal', 'session', 'checkpoint', 'trace', 'commit', 'diff', 'check', 'review', 'merge'].includes(item.type) ? item.type : '';
      if (!type) throw Error('Evidence type is not supported.');
      const issueKey = String(item.issueKey || '').trim().toUpperCase();
      if (!issueKeys.has(issueKey)) throw Error(`Evidence references unknown issue: ${issueKey}`);
      const text = redactEvidenceText(item.text).trim();
      if (!text || text.length > 4000) throw Error('Evidence text must be 1–4000 characters.');
      const source = String(item.source || 'manual').slice(0, 40);
      const status = ['pass', 'fail', 'blocked', 'pending', 'stale'].includes(item.status) ? item.status : 'pending';
      const id = String(item.id || `evidence-${index + 1}`).slice(0, 100);
      const createdAt = String(item.createdAt || new Date(0).toISOString()).slice(0, 40);
      const version = Math.max(1, Math.min(1000000, Number.isInteger(item.version) ? item.version : 1));
      const inputRevision = String(item.inputRevision || revisions[issueKey]).slice(0, 64);
      const normalized = { id, type, issueKey, text, source, status, createdAt, version, inputRevision };
      if (item.finding !== undefined) {
        if (type !== 'review' || !item.finding || typeof item.finding !== 'object' || Array.isArray(item.finding)) throw Error('Review finding details are valid only on review evidence.');
        const path = String(item.finding.path || '').trim();
        const line = item.finding.line === undefined || item.finding.line === null || item.finding.line === '' ? null : item.finding.line;
        const severity = item.finding.severity || 'warning', findingStatus = item.finding.status || 'open';
        if (!path || path.length > 500 || path.startsWith('/') || path.includes('\\') || /^[A-Za-z]:/.test(path)
          || /[\u0000-\u001f\u007f]/.test(path) || !path.split('/').every(part => part && part !== '.' && part !== '..')) {
          throw Error('Review finding location must be a safe repository-relative path.');
        }
        if (line !== null && (!Number.isInteger(line) || line < 1 || line > 10000000)) throw Error('Review finding line must be 1–10000000.');
        if (!['error', 'warning', 'info'].includes(severity) || !['open', 'resolved', 'dismissed'].includes(findingStatus)) throw Error('Review finding severity or status is invalid.');
        normalized.finding = { path, ...(line === null ? {} : { line }), severity, status: findingStatus, updatedAt: String(item.finding.updatedAt || createdAt).slice(0, 40) };
      }
      if (item.requirementId !== undefined && item.requirementId !== '') {
        const requirementId = String(item.requirementId).trim();
        const requirementVersion = item.requirementVersion;
        if (type !== 'check' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,99}$/.test(requirementId)
          || !Number.isInteger(requirementVersion) || requirementVersion < 1 || requirementVersion > 1000000) {
          throw Error('Linked check evidence has invalid requirement revision details.');
        }
        const requirement = requirementById.get(requirementId);
        if (requirement && requirement.issueKey !== issueKey) throw Error('Linked check evidence references a requirement on another issue.');
        normalized.requirementId = requirementId;
        normalized.requirementVersion = requirementVersion;
        normalized.requirementRevision = String(item.requirementRevision || '').slice(0, 64);
      }
      return normalized;
    }) : [];
    if (new Set(evidence.map(item => item.id)).size !== evidence.length) throw Error('Duplicate evidence id.');
    if (new Set(evidence.filter(item => item.type === 'goal').map(item => item.issueKey)).size !== evidence.filter(item => item.type === 'goal').length) throw Error('Only one current goal record is allowed per issue.');
    const nextNumber = Math.max(Number.isInteger(candidate.nextNumber) ? candidate.nextNumber : 1, maxNum + 1);
    return { kind: 'trackix-project', version: 2, name, projectKey, nextNumber, activeId, sprints, issues, requirements, evidence };
  }

  function issueRevision(issue) {
    const text = JSON.stringify({ key: issue.key, summary: issue.summary, description: issue.description, status: issue.status, labels: issue.labels, blockedBy: issue.blockedBy });
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function redactEvidenceText(value) {
    return String(value || '')
      .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[REDACTED]')
      .replace(/\b(api[_-]?key|token|password|secret)\s*([=:]\s*|\s+)[^\s,;]+/gi, '$1$2[REDACTED]')
      .replace(/\b(?:sk|ghp|github_pat|xox[baprs]|AIza)[-_][A-Za-z0-9_-]{12,}\b/g, '[REDACTED]');
  }

  function requirementRevision(requirement) {
    const revision = { id: requirement.id, issueKey: requirement.issueKey, text: requirement.text, version: requirement.version };
    if (requirement.command) { revision.command = requirement.command; revision.args = requirement.args || []; }
    const text = JSON.stringify(revision);
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function evidenceStatus(item, doc) {
    const issue = doc.issues.find(entry => entry.key === item.issueKey);
    if (!issue || item.inputRevision !== issueRevision(issue)) return 'stale';
    if (item.requirementId) {
      const requirement = (doc.requirements || []).find(entry => entry.id === item.requirementId && entry.issueKey === item.issueKey);
      if (!requirement || requirement.version !== item.requirementVersion || requirementRevision(requirement) !== item.requirementRevision) return 'stale';
    }
    return item.status;
  }

  function importTrailBundle(bundle) {
    if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle) || bundle.kind !== 'codingagent-trail' || bundle.version !== 1) throw Error('Unsupported coding-agent trail bundle.');
    if (bundle.origin !== 'vscode-rabbithole-multiplexer') throw Error('Unrecognized trail bundle origin.');
    if (!Array.isArray(bundle.records) || bundle.records.length > 1000) throw Error('Trail bundle must contain at most 1000 records.');
    const seen = new Set();
    return bundle.records.map(record => {
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw Error('Invalid trail record.');
      const taskId = String(record.taskId || ''), sessionId = String(record.sessionId || '');
      const issueKey = String(record.issueKey || '').toUpperCase(), recordType = record.recordType || 'session';
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(taskId) || (sessionId && !/^[A-Za-z0-9_-]{1,160}$/.test(sessionId)) || (!['git', 'pull-request'].includes(recordType) && !sessionId)) throw Error('Trail record contains an invalid task or session ID.');
      if (!/^[A-Z][A-Z0-9]{1,11}-\d+$/.test(issueKey)) throw Error('Trail record contains an invalid issue key.');
      if (!['session', 'check', 'git', 'trace', 'checkpoint', 'pull-request'].includes(recordType)) throw Error('Trail record contains an invalid record type.');
      const identity = taskId + '\0' + sessionId + '\0' + recordType + '\0' + String(record.callId || record.checkName || '');
      if (seen.has(identity)) throw Error('Trail bundle contains a duplicate task/session record.');
      seen.add(identity);
      const dateValue = record.observedAt;
      const capturedAt = typeof dateValue === 'string' && Number.isFinite(Date.parse(dateValue)) ? new Date(dateValue).toISOString() : new Date(0).toISOString();
      const count = (value, label) => {
        if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000_000) throw Error(`Trail record has an invalid ${label}.`);
        return value;
      };
      if (recordType === 'git') {
        const commit = String(record.commit || '').toLowerCase();
        const branch = redactEvidenceText(record.branch || '').trim();
        const paths = record.paths;
        const count = (value, label) => {
          if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000_000) throw Error(`Trail Git snapshot has an invalid ${label}.`);
          return value;
        };
        if (!/^[a-f0-9]{40,64}$/.test(commit) || branch.length > 120 || /[\u0000-\u001f\u007f]/.test(branch)) throw Error('Trail Git snapshot contains invalid commit or branch metadata.');
        if (!Array.isArray(paths) || paths.length > 100) throw Error('Trail Git snapshot contains too many paths.');
        const safePaths = [...new Set(paths.map(value => {
          const file = redactEvidenceText(value).trim();
          if (!file || file.length > 240 || file.startsWith('/') || file.includes('\\') || /^[A-Za-z]:/.test(file)
            || /[\u0000-\u001f\u007f]/.test(file) || !file.split('/').every(part => part && part !== '.' && part !== '..')) {
            throw Error('Trail Git snapshot contains an unsafe repository-relative path.');
          }
          return file;
        }))];
        return {
          recordType, taskId, sessionId, issueKey, commit, branch, paths: safePaths,
          omittedPaths: count(record.omittedPaths ?? 0, 'omitted-path count'),
          insertions: count(record.insertions ?? 0, 'insertion count'),
          deletions: count(record.deletions ?? 0, 'deletion count'), createdAt: capturedAt,
        };
      }
      if (recordType === 'pull-request') {
        const pullRequestNumber = count(record.pullRequestNumber, 'pull request number');
        const status = String(record.status || ''), state = String(record.state || ''), reviewDecision = String(record.reviewDecision || ''), mergeable = String(record.mergeable || '');
        const url = record.url === null || record.url === undefined ? null : String(record.url);
        const checks = redactEvidenceText(record.checks || '').trim();
        if (pullRequestNumber < 1 || pullRequestNumber > 1_000_000 || !['available', 'unavailable'].includes(status)
          || !['OPEN', 'CLOSED', 'MERGED', 'UNKNOWN'].includes(state)
          || !['APPROVED', 'CHANGES_REQUESTED', 'REVIEW_REQUIRED', 'UNKNOWN'].includes(reviewDecision)
          || !['MERGEABLE', 'CONFLICTING', 'UNKNOWN'].includes(mergeable)
          || (url !== null && (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/[1-9]\d{0,6}$/.test(url) || url.length > 300))
          || checks.length > 240) throw Error('Trail pull request record contains invalid status details.');
        return { recordType, taskId, sessionId, issueKey, pullRequestNumber, status, state, reviewDecision, mergeable, url, checks, createdAt: capturedAt };
      }
      if (recordType === 'trace') {
        if (!Array.isArray(record.events) || record.events.length > 50) throw Error('Trail trace has too many events.');
        let previousIndex = -1;
        const events = record.events.map((event) => {
          if (!event || typeof event !== 'object' || Array.isArray(event)) throw Error('Trail trace contains an invalid event.');
          const index = count(event.index, 'trace event index');
          if (index <= previousIndex) throw Error('Trail trace event indexes must increase.');
          previousIndex = index;
          const kind = String(event.kind || '');
          if (kind === 'assistant') {
            const status = String(event.status || '');
            if (!['act', 'ask', 'done', 'unknown'].includes(status)) throw Error('Trail trace contains an invalid assistant status.');
            const step = event.step === undefined ? undefined : count(event.step, 'trace step');
            const tool = String(event.tool || '');
            if (tool && !/^[a-z][a-z0-9_]{0,63}$/.test(tool)) throw Error('Trail trace contains an invalid tool name.');
            return { index, kind, status, ...(step === undefined ? {} : { step }), ...(tool ? { tool } : {}) };
          }
          if (kind === 'observation') {
            const status = String(event.status || '');
            const tool = String(event.tool || ''), callId = String(event.callId || '');
            if (!['passed', 'failed', 'unknown'].includes(status) || (tool && !/^[a-z][a-z0-9_]{0,63}$/.test(tool))
              || (callId && !/^[A-Za-z0-9_.:-]{1,120}$/.test(callId))) throw Error('Trail trace contains invalid observation metadata.');
            return { index, kind, status, ...(tool ? { tool } : {}), ...(callId ? { callId } : {}) };
          }
          if (kind === 'user' && ['prompt', 'follow_up'].includes(event.status)) return { index, kind, status: event.status };
          throw Error('Trail trace contains an unsupported event kind.');
        });
        const omittedEvents = count(record.omittedEvents ?? 0, 'omitted-event count');
        const toolEvents = count(record.toolEvents ?? events.filter(event => event.kind === 'observation').length, 'tool-event count');
        const failedEvents = count(record.failedEvents ?? events.filter(event => event.kind === 'observation' && event.status === 'failed').length, 'failed-event count');
        if (failedEvents > toolEvents || toolEvents > events.length + omittedEvents) throw Error('Trail trace event counts are inconsistent.');
        const lastIndex = count(record.lastIndex ?? previousIndex, 'last trace index');
        if (events.length && lastIndex < previousIndex) throw Error('Trail trace last index precedes its final event.');
        return { recordType, taskId, sessionId, issueKey, events, omittedEvents, toolEvents, failedEvents, lastIndex, createdAt: capturedAt };
      }
      if (recordType === 'checkpoint') {
        const state = String(record.state || '');
        if (!['draft', 'queued', 'running', 'paused', 'completed', 'failed', 'cancelled', 'interrupted'].includes(state)) throw Error('Trail checkpoint contains an invalid task state.');
        if (!Array.isArray(record.verificationStatuses) || record.verificationStatuses.length > 50
          || record.verificationStatuses.some(status => !['missing', 'passed', 'failed', 'stale', 'unavailable'].includes(status))) throw Error('Trail checkpoint contains invalid verification statuses.');
        const eventCount = count(record.eventCount, 'checkpoint event count'), capturedEvents = count(record.capturedEvents, 'checkpoint captured-event count');
        const omittedEvents = count(record.omittedEvents, 'checkpoint omitted-event count'), toolEvents = count(record.toolEvents, 'checkpoint tool-event count');
        const failedEvents = count(record.failedEvents, 'checkpoint failed-event count'), lastIndex = count(record.lastIndex, 'checkpoint last-event index');
        if (eventCount !== capturedEvents + omittedEvents || failedEvents > toolEvents || toolEvents > capturedEvents
          || (eventCount > 0 && lastIndex >= eventCount)) throw Error('Trail checkpoint counts are inconsistent.');
        return { recordType, taskId, sessionId, issueKey, state, eventCount, capturedEvents, omittedEvents, toolEvents, failedEvents, lastIndex, verificationStatuses: [...record.verificationStatuses], createdAt: capturedAt };
      }
      const state = String(record.state || '');
      if (recordType === 'session' && !['draft', 'queued', 'running', 'paused', 'completed', 'failed', 'cancelled', 'interrupted'].includes(state)) throw Error('Trail record contains an invalid task state.');
      if (recordType === 'session') {
        const date = typeof record.updatedAt === 'string' && Number.isFinite(Date.parse(record.updatedAt)) ? new Date(record.updatedAt).toISOString() : capturedAt;
        return { recordType, taskId, sessionId, issueKey, state, createdAt: date };
      }
      const checkName = redactEvidenceText(record.checkName).trim();
      const status = String(record.status || 'unavailable');
      const callId = String(record.callId || '');
      if (!checkName || checkName.length > 120 || !['missing', 'passed', 'failed', 'stale', 'unavailable'].includes(status)) throw Error('Trail record contains invalid verification details.');
      if (callId && !/^[A-Za-z0-9_.:-]{1,120}$/.test(callId)) throw Error('Trail record contains an invalid verification receipt ID.');
      const reason = redactEvidenceText(record.reason).trim().slice(0, 240);
      return { recordType, taskId, sessionId, issueKey, checkName, status, callId, reason, createdAt: capturedAt };
    });
  }

  function metrics(doc) {
    const counts = Object.fromEntries(STATUSES.map(s => [s, 0]));
    let totalPoints = 0;
    let donePoints = 0;
    let blocked = 0;
    for (const iss of doc.issues || []) {
      counts[iss.status] = (counts[iss.status] || 0) + 1;
      const pts = Number(iss.points) || 0;
      totalPoints += pts;
      if (iss.status === 'done') donePoints += pts;
      if ((iss.blockedBy || []).length) blocked += 1;
    }
    return { total: (doc.issues || []).length, counts, totalPoints, donePoints, blocked };
  }

  function toCsv(doc) {
    const esc = v => {
      let s = String(v ?? '');
      if (/^(?:\s*[=+@-]|[\t\r])/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const header = ['Key', 'Type', 'Summary', 'Status', 'Priority', 'Assignee', 'Points', 'Sprint', 'Labels', 'BlockedBy'];
    const sprintName = new Map((doc.sprints || []).map(s => [s.id, s.name]));
    const rows = (doc.issues || []).map(i => [
      i.key, i.type, i.summary, i.status, i.priority, i.assignee, i.points ?? '',
      sprintName.get(i.sprintId) || '', (i.labels || []).join('; '), (i.blockedBy || []).join('; '),
    ]);
    return [header, ...rows].map(r => r.map(esc).join(',')).join('\r\n');
  }

  const api = { STATUSES, STATUS_LABELS, TYPES, PRIORITIES, schema, createDefault, validate, metrics, toCsv, issueRevision, requirementRevision, evidenceStatus, redactEvidenceText, importTrailBundle };
  root.Trackix = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
