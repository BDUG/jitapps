const assert = require('node:assert/strict');
const Trackix = require('./model.js');

const doc = Trackix.createDefault();
assert.equal(doc.version, 2, 'new boards start in the current native document version');
assert.ok(doc.issues.every(issue => Array.isArray(issue.trackerLinks)), 'new issues initialize tracker-link collections');
const validated = Trackix.validate(doc);
assert.equal(validated.kind, 'trackix-project');
assert.equal(validated.projectKey, 'TRK');
assert.equal(validated.issues.length, 4);

const m = Trackix.metrics(validated);
assert.equal(m.total, 4);
assert.equal(m.blocked, 1);

const csv = Trackix.toCsv(validated);
assert.ok(csv.includes('TRK-1'));
assert.ok(csv.includes('Sprint 14'));

assert.throws(() => Trackix.validate({ ...validated, projectKey: '1BAD' }), /Project key/);
assert.throws(
  () => Trackix.validate({ ...validated, issues: [validated.issues[0], validated.issues[0]] }),
  /Duplicate issue/
);

const withTrail = Trackix.validate({ ...validated, evidence: [{ id: 'check-1', type: 'check', issueKey: 'TRK-1', text: 'unit suite passed', source: 'manual', status: 'pass', version: 1, inputRevision: Trackix.issueRevision(validated.issues[0]) }] });
assert.equal(withTrail.version, 2);

assert.equal(Trackix.evidenceStatus(withTrail.evidence[0], withTrail), 'pass');
const requirement = { id: 'auth-token-expiry', issueKey: 'TRK-1', text: 'Expired tokens are rejected by the API.', version: 1, createdAt: '2026-12-02T10:00:00.000Z' };
const linkedCheck = { id: 'check-linked', type: 'check', issueKey: 'TRK-1', text: 'API test run 48 passed', source: 'local test receipt', status: 'pass', version: 1, inputRevision: Trackix.issueRevision(validated.issues[0]), requirementId: requirement.id, requirementVersion: requirement.version, requirementRevision: Trackix.requirementRevision(requirement) };
const finding = { id: 'review-auth-1', type: 'review', issueKey: 'TRK-1', text: 'Token expiry is not checked before cache lookup.', source: 'manual review', status: 'pending', finding: { path: 'src/auth/token-cache.js', line: 84, severity: 'error', status: 'open', updatedAt: '2026-12-03T10:00:00.000Z' } };
const findingDoc = Trackix.validate({ ...validated, evidence: [finding] });
assert.deepEqual(findingDoc.evidence[0].finding, finding.finding);
const findingStale = Trackix.validate({ ...findingDoc, issues: findingDoc.issues.map(issue => issue.key === 'TRK-1' ? { ...issue, summary: issue.summary + ' revised' } : issue) });
assert.equal(Trackix.evidenceStatus(findingStale.evidence[0], findingStale), 'stale');
assert.equal(findingStale.evidence[0].finding.status, 'open', 'stale issue inputs must not silently resolve a finding');
for (const status of ['resolved', 'dismissed', 'open']) {
  const updated = Trackix.validate({ ...findingDoc, evidence: [{ ...finding, finding: { ...finding.finding, status } }] });
  assert.equal(updated.evidence[0].finding.status, status);
}
assert.throws(() => Trackix.validate({ ...validated, evidence: [{ ...finding, finding: { ...finding.finding, path: '../outside.js' } }] }), /repository-relative path/);
assert.throws(() => Trackix.validate({ ...validated, evidence: [{ ...finding, finding: { ...finding.finding, path: 'C:/outside.js' } }] }), /repository-relative path/);
assert.throws(() => Trackix.validate({ ...validated, evidence: [{ ...finding, finding: { ...finding.finding, line: 0 } }] }), /line must be/);
assert.throws(() => Trackix.validate({ ...validated, evidence: [{ ...finding, finding: { ...finding.finding, severity: 'critical' } }] }), /severity or status/);
assert.throws(() => Trackix.validate({ ...validated, evidence: [{ ...finding, type: 'commit' }] }), /only on review evidence/);
const requirementDoc = Trackix.validate({ ...validated, requirements: [requirement], evidence: [linkedCheck] });
assert.deepEqual(requirementDoc.requirements[0], requirement);
assert.equal(Trackix.requirementRevision(requirement), '49dc59fa', 'legacy text-only requirement revisions remain stable after optional command fields are added');
assert.equal(Trackix.evidenceStatus(requirementDoc.evidence[0], requirementDoc), 'pass');
const executableRequirement = Trackix.validate({ ...validated, requirements: [{ ...requirement, command: 'npm', args: ['test', '--', '--runInBand'] }] });
assert.deepEqual(executableRequirement.requirements[0].args, ['test', '--', '--runInBand']);
assert.notEqual(Trackix.requirementRevision(executableRequirement.requirements[0]), Trackix.requirementRevision(requirement), 'changing executable or arguments revises the acceptance check');
assert.throws(() => Trackix.validate({ ...validated, requirements: [{ ...requirement, command: 'npm\u0000evil' }] }), /without NUL/);
assert.throws(() => Trackix.validate({ ...validated, requirements: [{ ...requirement, args: ['ok', 3] }] }), /text arguments/);
const staleRunReceipt = Trackix.validate({ ...executableRequirement, issues: executableRequirement.issues.map(issue => issue.key === 'TRK-1' ? { ...issue, summary: issue.summary + ' changed during check' } : issue), evidence: [{ ...linkedCheck, requirementId: executableRequirement.requirements[0].id, requirementVersion: executableRequirement.requirements[0].version, requirementRevision: Trackix.requirementRevision(executableRequirement.requirements[0]), inputRevision: Trackix.issueRevision(validated.issues.find(issue => issue.key === 'TRK-1')) }] });
assert.equal(Trackix.evidenceStatus(staleRunReceipt.evidence[0], staleRunReceipt), 'stale', 'a result must stale when issue inputs changed during command execution');
const roundTripRequirementDoc = Trackix.validate(JSON.parse(JSON.stringify(requirementDoc)));
assert.deepEqual(roundTripRequirementDoc.requirements, requirementDoc.requirements);
assert.equal(Trackix.evidenceStatus(roundTripRequirementDoc.evidence[0], roundTripRequirementDoc), 'pass');
const revisedRequirement = Trackix.validate({ ...requirementDoc, requirements: [{ ...requirement, text: 'Expired and revoked tokens are rejected by every API route.', version: 2 }] });
assert.equal(Trackix.evidenceStatus(revisedRequirement.evidence[0], revisedRequirement), 'stale', 'a new criterion revision must stale the previous result');
const removedRequirement = Trackix.validate({ ...requirementDoc, requirements: [] });
assert.equal(Trackix.evidenceStatus(removedRequirement.evidence[0], removedRequirement), 'stale', 'removing a requirement must preserve its linked result as stale');
assert.throws(() => Trackix.validate({ ...validated, requirements: [requirement, requirement] }), /unique and safe/);
assert.throws(() => Trackix.validate({ ...validated, requirements: [{ ...requirement, id: '../unsafe' }] }), /unique and safe/);
assert.throws(() => Trackix.validate({ ...validated, requirements: [{ ...requirement, issueKey: 'OTHER-1' }] }), /unknown issue/);
assert.throws(() => Trackix.validate({ ...validated, requirements: [requirement], evidence: [{ ...linkedCheck, type: 'session' }] }), /invalid requirement revision/);
assert.throws(() => Trackix.validate({ ...validated, requirements: [requirement], evidence: [{ ...linkedCheck, issueKey: 'TRK-2' }] }), /another issue/);
const requirementSecret = Trackix.validate({ ...validated, requirements: [{ ...requirement, text: 'Never use API_KEY=sk-test_12345678901234567890' }] });
assert.doesNotMatch(requirementSecret.requirements[0].text, /sk-test_/);

const edited = Trackix.validate({ ...withTrail, issues: withTrail.issues.map(i => i.key === 'TRK-1' ? { ...i, summary: i.summary + ' revised' } : i) });
assert.equal(Trackix.evidenceStatus(edited.evidence[0], edited), 'stale');
assert.throws(() => Trackix.validate({ ...validated, evidence: [{ id: 'bad', type: 'commit', issueKey: 'OTHER-1', text: 'abc' }] }), /unknown issue/);
const redacted = Trackix.validate({ ...validated, evidence: [{ id: 'secret', type: 'session', issueKey: 'TRK-1', text: 'Bearer abcdef123 API_KEY=sk-test_12345678901234567890' }] });
assert.doesNotMatch(redacted.evidence[0].text, /abcdef123|sk-test_/);
assert.equal(redacted.evidence[0].text.match(/\[REDACTED\]/g).length, 2);
const importedRecords = Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ taskId: 'mux_task_1', issueKey: 'TRK-1', sessionId: 'session_1', state: 'completed', updatedAt: '2026-12-02T10:00:00Z' }] });
assert.deepEqual(importedRecords[0], { recordType: 'session', taskId: 'mux_task_1', issueKey: 'TRK-1', sessionId: 'session_1', state: 'completed', createdAt: '2026-12-02T10:00:00.000Z' });
const importedCheck = Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ recordType: 'check', taskId: 'mux_task_1', issueKey: 'TRK-1', sessionId: 'session_1', checkName: 'unit suite', status: 'passed', callId: 'call:1', reason: 'Bearer sensitivevalue', observedAt: '2026-12-02T10:01:00Z' }] });
assert.deepEqual(importedCheck[0], { recordType: 'check', taskId: 'mux_task_1', issueKey: 'TRK-1', sessionId: 'session_1', checkName: 'unit suite', status: 'passed', callId: 'call:1', reason: 'Bearer [REDACTED]', createdAt: '2026-12-02T10:01:00.000Z' });
assert.throws(() => Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ recordType: 'check', taskId: 'mux_task_1', issueKey: 'TRK-1', sessionId: 'session_1', checkName: 'suite', status: 'approved' }] }), /invalid verification details/);
assert.throws(() => Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ taskId: '../x', issueKey: 'TRK-1', sessionId: 's1', state: 'completed' }] }), /invalid task or session ID/);
assert.throws(() => Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'foreign', records: [] }), /origin/);
const importedGit = Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ recordType: 'git', taskId: 'mux_task_9', issueKey: 'TRK-1', commit: 'a'.repeat(40), branch: 'feature/local', paths: ['src/change.js'], omittedPaths: 0, insertions: 4, deletions: 1, observedAt: '2026-12-02T10:00:00Z' }] });
assert.deepEqual(importedGit[0], { recordType: 'git', taskId: 'mux_task_9', sessionId: '', issueKey: 'TRK-1', commit: 'a'.repeat(40), branch: 'feature/local', paths: ['src/change.js'], omittedPaths: 0, insertions: 4, deletions: 1, createdAt: '2026-12-02T10:00:00.000Z' });
assert.throws(() => Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ recordType: 'git', taskId: 'mux_task_9', issueKey: 'TRK-1', commit: 'a'.repeat(40), paths: ['../secret'], observedAt: '2026-12-02T10:00:00Z' }] }), /unsafe repository-relative path/);
assert.throws(() => Trackix.importTrailBundle({ kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [{ recordType: 'git', taskId: 'mux_task_9', issueKey: 'TRK-1', commit: 'a'.repeat(40), paths: Array.from({ length: 101 }, (_, index) => `f${index}`), observedAt: '2026-12-02T10:00:00Z' }] }), /too many paths/);
const importedPullRequest = Trackix.importTrailBundle({ kind:'codingagent-trail', version:1, origin:'vscode-rabbithole-multiplexer', records:[{ recordType:'pull-request', taskId:'mux_task_pr', issueKey:'TRK-1', pullRequestNumber:42, status:'available', state:'OPEN', reviewDecision:'CHANGES_REQUESTED', mergeable:'CONFLICTING', url:'https://github.com/acme/project/pull/42', checks:'2 checks: FAILURE', observedAt:'2026-12-02T10:00:00Z' }] });
assert.equal(importedPullRequest[0].recordType, 'pull-request');
assert.equal(importedPullRequest[0].reviewDecision, 'CHANGES_REQUESTED');
assert.throws(() => Trackix.importTrailBundle({ kind:'codingagent-trail', version:1, origin:'vscode-rabbithole-multiplexer', records:[{ recordType:'pull-request', taskId:'mux_task_pr', issueKey:'TRK-1', pullRequestNumber:42, status:'available', state:'OPEN', reviewDecision:'APPROVED', mergeable:'MERGEABLE', url:'https://attacker.example/pull/42', checks:'ok' }] }), /invalid status details/);
const traceBundle = { kind: 'codingagent-trail', version: 1, origin: 'vscode-rabbithole-multiplexer', records: [
  { recordType: 'trace', taskId: 'mux_task_10', issueKey: 'TRK-1', sessionId: 'session_10', events: [
    { index: 4, kind: 'assistant', status: 'act', step: 2, tool: 'read_file' },
    { index: 5, kind: 'observation', status: 'passed', tool: 'read_file', callId: 'call:10' },
    { index: 6, kind: 'user', status: 'follow_up' },
  ], omittedEvents: 4, toolEvents: 1, failedEvents: 0, lastIndex: 6, observedAt: '2026-12-02T10:02:00Z' },
  { recordType: 'checkpoint', taskId: 'mux_task_10', issueKey: 'TRK-1', sessionId: 'session_10', state: 'completed', eventCount: 7, capturedEvents: 3, omittedEvents: 4, toolEvents: 1, failedEvents: 0, lastIndex: 6, verificationStatuses: ['passed', 'stale'], observedAt: '2026-12-02T10:02:00Z' },
] };
const importedTrace = Trackix.importTrailBundle(traceBundle);
assert.deepEqual(importedTrace[0].events.map(event => [event.index, event.kind, event.status]), [[4, 'assistant', 'act'], [5, 'observation', 'passed'], [6, 'user', 'follow_up']]);
assert.equal(importedTrace[0].omittedEvents, 4);
assert.equal(importedTrace[1].state, 'completed');
assert.equal(importedTrace[1].capturedEvents, 3);
assert.equal(importedTrace[1].omittedEvents, 4);
assert.deepEqual(importedTrace[1].verificationStatuses, ['passed', 'stale']);
assert.throws(() => Trackix.importTrailBundle({ ...traceBundle, records: [{ ...traceBundle.records[0], events: Array.from({ length: 51 }, (_, index) => ({ index, kind: 'user', status: 'prompt' })) }] }), /too many events/);
assert.throws(() => Trackix.importTrailBundle({ ...traceBundle, records: [{ ...traceBundle.records[0], events: [{ index: 1, kind: 'assistant', status: 'act', tool: '../bad' }] }] }), /invalid tool name/);

console.log('PASS: trackiX model validation, metrics, and CSV export.');
