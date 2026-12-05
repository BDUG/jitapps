(function (root) {
  'use strict';
  const STORAGE_KEY = 'tlal-trackix-v1';
  const $ = id => document.getElementById(id);
  const copy = v => JSON.parse(JSON.stringify(v));

  let doc = Trackix.createDefault();
  let viewMode = 'board';
  let undoStack = [];
  let redoStack = [];
  let busy = false;
  let trackiXInboxItems = [];
  let trackiXInboxPolling = false;
  let trackiXInboxTimer = null;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) doc = Trackix.validate(JSON.parse(saved));
  } catch {
    doc = Trackix.createDefault();
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
      $('save-state').textContent = 'Saved locally';
    } catch {
      $('save-state').textContent = 'Storage full';
    }
  }

  function commit(nextDoc, recordUndo = true) {
    const validated = Trackix.validate(nextDoc);
    if (recordUndo) {
      undoStack.push(copy(doc));
      if (undoStack.length > 60) undoStack.shift();
      redoStack = [];
    }
    doc = validated;
    persist();
    renderAll();
  }

  function selectedIssue() {
    return doc.issues.find(i => i.id === doc.activeId) || doc.issues[0] || null;
  }

  function selectedEvidence() {
    const issue = selectedIssue();
    return issue ? doc.evidence.filter(item => item.issueKey === issue.key).slice().reverse().sort((a, b) => Number(b.finding?.status === 'open') - Number(a.finding?.status === 'open')) : [];
  }

  function renderEvidence() {
    const list = $('trail-list');
    const goal = $('trail-goal');
    if (!list || !goal) return;
    const issue = selectedIssue();
    goal.value = issue ? (doc.evidence.find(item => item.type === 'goal' && item.issueKey === issue.key)?.text || '') : '';
    const requirementList = $('requirement-list');
    const requirementSelect = $('trail-requirement');
    const issueRequirements = issue ? (doc.requirements || []).filter(item => item.issueKey === issue.key) : [];
    if (requirementList) {
      requirementList.replaceChildren();
      for (const requirement of issueRequirements) {
        const row = document.createElement('li');
        const label = document.createElement('strong');
        label.textContent = `${requirement.id} · v${requirement.version}`;
        const detail = document.createElement('p');
        detail.textContent = requirement.text + (requirement.command ? ` · ${requirement.command} ${(requirement.args || []).join(' ')}` : ' · manual criterion');
        const edit = document.createElement('button');
        edit.type = 'button'; edit.textContent = 'Edit'; edit.dataset.editRequirement = requirement.id;
        const remove = document.createElement('button');
        remove.type = 'button'; remove.textContent = 'Remove'; remove.dataset.removeRequirement = requirement.id;
        remove.setAttribute('aria-label', `Remove acceptance requirement ${requirement.id}`);
        row.append(label, detail, edit);
        if (requirement.command) { const run = document.createElement('button'); run.type = 'button'; run.textContent = 'Run check'; run.dataset.runRequirement = requirement.id; row.append(run); }
        row.append(remove);
        requirementList.append(row);
      }
    }
    if (requirementSelect) {
      const selectedRequirement = requirementSelect.value;
      requirementSelect.replaceChildren(new Option('Unlinked evidence', ''), ...issueRequirements.map(item => new Option(`${item.id} · v${item.version}`, item.id)));
      if (issueRequirements.some(item => item.id === selectedRequirement)) requirementSelect.value = selectedRequirement;
      requirementSelect.disabled = $('trail-type')?.value !== 'check' || !issueRequirements.length;
    }
    list.replaceChildren();
    for (const item of selectedEvidence()) {
      const row = document.createElement('li');
      row.dataset.evidenceId = item.id;
      const label = document.createElement('strong');
      const state = Trackix.evidenceStatus(item, doc);
      label.textContent = `${item.type} · ${item.finding ? `${item.finding.status} · ${item.finding.severity} · ` : ''}${state}${item.requirementId ? ` · ${item.requirementId} v${item.requirementVersion}` : ''}`;
      const detail = document.createElement('p');
      detail.textContent = `${item.text}${item.finding ? ` · ${item.finding.path}${item.finding.line ? ':' + item.finding.line : ''}` : ''} · ${item.source} · ${item.createdAt}`;
      row.append(label, detail);
      if (item.finding) {
        const disposition = (status, text) => {
          const button = document.createElement('button'); button.type = 'button'; button.textContent = text;
          button.setAttribute('aria-label', `${text} finding ${item.id}`);
          button.onclick = () => {
            const next = copy(doc), finding = next.evidence.find(entry => entry.id === item.id)?.finding;
            if (!finding) return;
            finding.status = status; finding.updatedAt = new Date().toISOString(); commit(next);
            $('status').textContent = `Finding ${item.id} marked ${status}.`;
          };
          row.append(button);
        };
        if (item.finding.status === 'open') { disposition('resolved', 'Resolve'); disposition('dismissed', 'Dismiss'); }
        else disposition('open', 'Reopen');
      } else {
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Remove';
        remove.setAttribute('aria-label', `Remove ${item.type} evidence`);
        remove.onclick = () => { const next = copy(doc); next.evidence = next.evidence.filter(entry => entry.id !== item.id); commit(next); };
        row.append(remove);
      }
      list.append(row);
    }
  }

  function addEvidence(type, text, status = 'pending', source = 'manual', requirementId = '', binding = null, finding = null) {
    const issue = binding?.issueKey ? doc.issues.find(item => item.key === binding.issueKey) : selectedIssue();
    if (!issue) throw Error('Select an issue first.');
    const next = copy(doc);
    const evidence = {
      id: 'trail-' + (root.crypto?.randomUUID?.() || Date.now().toString(36)),
      type, issueKey: issue.key, text, status, source,
      createdAt: new Date().toISOString(), version: 1,
      inputRevision: binding?.inputRevision || Trackix.issueRevision(issue),
    };
    if (type === 'review' && finding) evidence.finding = finding;
    if (type === 'check' && requirementId) {
      const requirement = next.requirements.find(item => item.id === requirementId && item.issueKey === issue.key);
      if (!requirement && !binding) throw Error('Select a current acceptance requirement for this check result.');
      evidence.requirementId = requirement?.id || requirementId;
      evidence.requirementVersion = binding?.requirementVersion ?? requirement.version;
      evidence.requirementRevision = binding?.requirementRevision || Trackix.requirementRevision(requirement);
    }
    next.evidence.push(evidence);
    commit(next);
  }

  async function importTrailFile(file) {
    if (!file) return;
    if (file.size > 1024 * 1024) throw Error('Trail bundle exceeds the 1 MB import limit.');
    return importTrailBundle(JSON.parse(await file.text()));
  }

  function importTrailBundle(bundle) {
    const records = Trackix.importTrailBundle(bundle);
    const next = copy(doc);
    const hasImportedEvidence = (type, issueKey, source, marker) => next.evidence.some(item => item.type === type
      && item.issueKey === issueKey && item.source === source && item.text.startsWith(marker));
    const pullRequestDetails = record => record.status === 'available'
      ? `${record.state} · review ${record.reviewDecision} · mergeability ${record.mergeable} · ${record.checks}${record.url ? ` · ${record.url}` : ''}`
      : 'remote status unavailable';
    const pullRequestImportAction = record => {
      const marker = `task ${record.taskId} · GitHub PR #${record.pullRequestNumber} · `;
      const prior = next.evidence.filter(item => item.type === 'check' && item.issueKey === record.issueKey
        && item.source === 'VS Code multiplexer' && item.text.startsWith(marker));
      const observedTimestamp = Date.parse(record.createdAt);
      const latest = prior.map(item => ({ item, timestamp: Date.parse(item.createdAt) }))
        .filter(entry => Number.isFinite(entry.timestamp))
        .reduce((found, entry) => !found || entry.timestamp >= found.timestamp ? entry : found, null);
      if (latest && Number.isFinite(observedTimestamp) && latest.timestamp > observedTimestamp) return { action: 'skip' };
      const sameDetails = latest && latest.item.text.startsWith(`${marker}${pullRequestDetails(record)} · observed `);
      if (sameDetails && Number.isFinite(observedTimestamp) && observedTimestamp > latest.timestamp) return { action: 'refresh', item: latest.item };
      if (sameDetails) return { action: 'skip' };
      return { action: 'append' };
    };
    let incomingEvidence = 0;
    for (const record of records) {
      if (!next.issues.some(entry => entry.key === record.issueKey)) continue;
      if (record.recordType === 'git') {
        const commit = `task ${record.taskId} · workspace commit ${record.commit} ·`;
        const diff = `task ${record.taskId} · workspace diff ${record.commit} ·`;
        if (!hasImportedEvidence('commit', record.issueKey, 'VS Code workspace snapshot', commit)) incomingEvidence++;
        if (!hasImportedEvidence('diff', record.issueKey, 'VS Code workspace snapshot', diff)) incomingEvidence++;
      } else if (record.recordType === 'pull-request') {
        if (pullRequestImportAction(record).action === 'append') incomingEvidence++;
      } else {
        const isTrace = record.recordType === 'trace', isCheckpoint = record.recordType === 'checkpoint', isCheck = record.recordType === 'check';
        const type = isTrace ? 'trace' : isCheckpoint ? 'checkpoint' : isCheck ? 'check' : 'session';
        const source = 'VS Code multiplexer';
        const marker = isTrace
          ? `task ${record.taskId} · session ${record.sessionId} · trace through event ${record.lastIndex} · `
          : isCheckpoint
            ? `task ${record.taskId} · session ${record.sessionId} · checkpoint ${record.state} at event ${record.lastIndex} · `
            : isCheck ? `task ${record.taskId} · session ${record.sessionId} · check ${record.callId || record.checkName} · `
              : `task ${record.taskId} · session ${record.sessionId} · state `;
        if (!hasImportedEvidence(type, record.issueKey, source, marker)) incomingEvidence++;
      }
    }
    if (next.evidence.length + incomingEvidence > 2000) throw Error(`Import would exceed trackiX's 2,000 evidence limit. Remove ${next.evidence.length + incomingEvidence - 2000} existing evidence item${next.evidence.length + incomingEvidence - 2000 === 1 ? '' : 's'} before importing.`);
    let imported = 0, refreshed = 0, skipped = 0;
    for (const record of records) {
      const issue = next.issues.find(entry => entry.key === record.issueKey);
      if (!issue) { skipped++; continue; }
      if (record.recordType === 'git') {
        const commitMarker = `task ${record.taskId} · workspace commit ${record.commit} ·`;
        const diffMarker = `task ${record.taskId} · workspace diff ${record.commit} ·`;
        const add = (type, text) => {
          next.evidence.push({
            id: 'trail-' + (root.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + imported),
            type, issueKey: record.issueKey, text: Trackix.redactEvidenceText(text).slice(0, 4000),
            source: 'VS Code workspace snapshot', status: 'pending', createdAt: record.createdAt,
            version: 1, inputRevision: Trackix.issueRevision(issue),
          });
          imported++;
        };
        if (hasImportedEvidence('commit', record.issueKey, 'VS Code workspace snapshot', commitMarker)) skipped++;
        else add('commit', `${commitMarker} branch ${record.branch || '(detached)'} · observed ${record.createdAt}`);
        if (hasImportedEvidence('diff', record.issueKey, 'VS Code workspace snapshot', diffMarker)) skipped++;
        else {
          const files = record.paths.length ? record.paths.join(', ') : 'no tracked or untracked file paths';
          add('diff', `${diffMarker} ${record.paths.length} paths · +${record.insertions}/-${record.deletions} lines · ${files}${record.omittedPaths ? ` · ${record.omittedPaths} additional paths omitted` : ''} · observed ${record.createdAt}`);
        }
        continue;
      }
      if (record.recordType === 'pull-request') {
        const marker = `task ${record.taskId} · GitHub PR #${record.pullRequestNumber} · `;
        const importAction = pullRequestImportAction(record);
        if (importAction.action === 'skip') { skipped++; continue; }
        const details = pullRequestDetails(record);
        const text = Trackix.redactEvidenceText(`${marker}${details} · observed ${record.createdAt}`).slice(0, 4000);
        if (importAction.action === 'refresh') {
          importAction.item.createdAt = record.createdAt;
          importAction.item.text = text;
          refreshed++;
          continue;
        }
        const prior = next.evidence.filter(item => item.type === 'check' && item.issueKey === record.issueKey
          && item.source === 'VS Code multiplexer' && item.text.startsWith(marker));
        const status = 'pending';
        // Keep the audit trail, but make an older observation visibly stale when
        // a newer PR state arrives. trackiX evidence status is not a PR verdict.
        for (const item of prior) {
          if (item.status !== 'stale') item.status = 'stale';
        }
        next.evidence.push({
          id:'trail-' + (root.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + imported),
          type:'check', issueKey:record.issueKey,
          text,
          source:'VS Code multiplexer', status, createdAt:record.createdAt,
          version:1, inputRevision:Trackix.issueRevision(issue),
        });
        imported++;
        continue;
      }
      if (record.recordType === 'trace' || record.recordType === 'checkpoint') {
        const isTrace = record.recordType === 'trace';
        const type = isTrace ? 'trace' : 'checkpoint';
        const marker = isTrace
          ? `task ${record.taskId} · session ${record.sessionId} · trace through event ${record.lastIndex} · `
          : `task ${record.taskId} · session ${record.sessionId} · checkpoint ${record.state} at event ${record.lastIndex} · `;
        if (next.evidence.some(item => item.type === type && item.issueKey === record.issueKey
          && item.source === 'VS Code multiplexer' && item.text.startsWith(marker))) { skipped++; continue; }
        const timeline = isTrace ? record.events.map(event => {
          const parts = [`#${event.index}`, event.kind, event.status];
          if (event.step !== undefined) parts.push(`step ${event.step}`);
          if (event.tool) parts.push(event.tool);
          if (event.callId) parts.push(`call ${event.callId}`);
          return parts.join(' ');
        }).join('\n') : `state ${record.state} · ${record.eventCount} total events (${record.capturedEvents} captured, ${record.omittedEvents} omitted) · ${record.toolEvents} captured tool calls · ${record.failedEvents} captured failures · verification ${record.verificationStatuses.join(', ') || 'none'}`;
        const omissions = isTrace && record.omittedEvents ? ` · ${record.omittedEvents} earlier events omitted` : '';
        next.evidence.push({
          id: 'trail-' + (root.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + imported),
          type, issueKey: record.issueKey,
          text: Trackix.redactEvidenceText(`${marker}${timeline}${omissions} · observed ${record.createdAt}`).slice(0, 4000),
          source: 'VS Code multiplexer', status: 'pending', createdAt: record.createdAt,
          version: 1, inputRevision: Trackix.issueRevision(issue),
        });
        imported++;
        continue;
      }
      const isCheck = record.recordType === 'check';
      const marker = isCheck
        ? `task ${record.taskId} · session ${record.sessionId} · check ${record.callId || record.checkName} · `
        : `task ${record.taskId} · session ${record.sessionId} · state `;
      const type = isCheck ? 'check' : 'session';
      const status = isCheck ? ({ passed: 'pass', failed: 'fail', stale: 'stale', missing: 'pending', unavailable: 'pending' })[record.status] : 'pending';
      if (next.evidence.some(item => item.type === type && item.issueKey === record.issueKey && item.source === 'VS Code multiplexer' && item.text.startsWith(marker))) { skipped++; continue; }
      const text = isCheck
        ? `${marker}${record.checkName} · ${record.status}${record.reason ? ` · ${record.reason}` : ''}`
        : marker + record.state;
      next.evidence.push({
        id: 'trail-' + (root.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + imported),
        type, issueKey: record.issueKey, text, source: 'VS Code multiplexer', status,
        createdAt: record.createdAt, version: 1, inputRevision: Trackix.issueRevision(issue),
      });
      imported++;
    }
    if (imported || refreshed) commit(next);
    $('status').textContent = `Imported ${imported} trail record${imported === 1 ? '' : 's'}; refreshed ${refreshed} existing observation${refreshed === 1 ? '' : 's'}; skipped ${skipped} duplicate, out-of-date, or unlinked record${skipped === 1 ? '' : 's'}. Session completion is not acceptance verification.`;
    return { imported, refreshed, skipped };
  }

  function renderTrackixInbox() {
    const section = $('live-trails'), list = $('live-trails-list'), status = $('live-trails-status');
    if (!section || !list || !status) return;
    section.hidden = !trackiXInboxItems.length;
    list.replaceChildren();
    for (const item of trackiXInboxItems) {
      const row = document.createElement('li');
      const summary = document.createElement('div'); summary.className = 'live-trail-summary';
      const keys = [...new Set((item.bundle?.records || []).map(record => String(record.issueKey || '').toUpperCase()))].filter(Boolean).sort();
      const matching = keys.filter(key => doc.issues.some(issue => issue.key === key));
      const title = document.createElement('strong'); title.textContent = `${item.recordCount} evidence records · ${keys.join(', ') || 'no issue keys'}`;
      const detail = document.createElement('p'); detail.textContent = `${matching.length} issue key${matching.length === 1 ? '' : 's'} match this board · received ${new Date(item.createdAt * 1000).toLocaleString()}`;
      summary.append(title, detail);
      const actions = document.createElement('div'); actions.className = 'live-trail-actions';
      const apply = document.createElement('button'); apply.type = 'button'; apply.textContent = 'Review and import'; apply.disabled = matching.length === 0;
      apply.onclick = async () => {
        if (!matching.length) return;
        if (!confirm(`Import ${item.recordCount} VS Code evidence records for ${matching.join(', ')} into this trackiX board? Records for other issues will be skipped. Nothing runs when evidence is imported.`)) return;
        try {
          const result = importTrailBundle(item.bundle);
          await acknowledgeTrackixInboxItem(item.id);
          status.textContent = `Imported ${result.imported} pending VS Code trail records; refreshed ${result.refreshed} existing observations; skipped ${result.skipped} duplicates, out-of-date, or unlinked records.`;
        } catch (error) { status.textContent = 'Pending trail import failed: ' + String(error.message || error).slice(0, 240); }
      };
      const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.textContent = 'Dismiss';
      dismiss.onclick = async () => {
        if (!confirm('Remove this pending VS Code evidence bundle from the local inbox without importing it?')) return;
        try { await acknowledgeTrackixInboxItem(item.id); status.textContent = 'Pending evidence bundle dismissed.'; }
        catch (error) { status.textContent = 'Could not dismiss pending evidence: ' + String(error.message || error).slice(0, 240); }
      };
      actions.append(apply, dismiss); row.append(summary, actions); list.append(row);
    }
    if (!trackiXInboxItems.length) status.textContent = 'No pending evidence bundles.';
    else status.textContent = `${trackiXInboxItems.length} local bundle${trackiXInboxItems.length === 1 ? '' : 's'} pending. Import is explicit; nothing runs.`;
  }

  function localSuiteOriginAvailable() {
    return ['localhost', '127.0.0.1', '::1'].includes(location.hostname) && ['http:', 'https:'].includes(location.protocol);
  }

  async function refreshTrackixInbox() {
    if (trackiXInboxPolling || !localSuiteOriginAvailable()) return;
    trackiXInboxPolling = true;
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch('/api/trackix-trails', { cache: 'no-store', signal: controller.signal, headers: { 'X-Architex-Request': '1' } });
      if (!response.ok) return;
      const data = await response.json();
      if (!data || !Array.isArray(data.items) || data.items.length > 20) throw Error('Invalid local inbox response.');
      trackiXInboxItems = data.items.filter(item => item && typeof item.id === 'string' && item.bundle && Array.isArray(item.bundle.records)).slice(0, 20);
      renderTrackixInbox();
    } catch { /* The local suite server or inbox may be unavailable; manual file import remains available. */ }
    finally { clearTimeout(timer); trackiXInboxPolling = false; }
  }

  async function acknowledgeTrackixInboxItem(id) {
    const response = await fetch('/api/trackix-trails?id=' + encodeURIComponent(id), { method: 'DELETE', cache: 'no-store', headers: { 'X-Architex-Request': '1' } });
    if (!response.ok) throw Error('The local inbox did not acknowledge the imported or dismissed bundle.');
    trackiXInboxItems = trackiXInboxItems.filter(item => item.id !== id);
    renderTrackixInbox();
  }

  function filteredIssues() {
    const q = ($('search')?.value || '').trim().toLowerCase();
    const sprint = $('filter-sprint')?.value || '';
    const type = $('filter-type')?.value || '';
    return doc.issues.filter(i => {
      if (sprint && (sprint === '__none__' ? i.sprintId : i.sprintId !== sprint)) return false;
      if (type && i.type !== type) return false;
      const comments = (i.comments || []).map(comment => `${comment.author} ${comment.text}`).join(' ');
      const trail = doc.evidence.filter(item => item.issueKey === i.key)
        .map(item => `${item.type} ${item.status} ${item.source} ${item.text}`).join(' ');
      const requirements = (doc.requirements || []).filter(item => item.issueKey === i.key).map(item => `${item.id} ${item.text}`).join(' ');
      if (q && !`${i.key} ${i.summary} ${i.description} ${i.assignee} ${i.reporter} ${(i.labels || []).join(' ')} ${comments} ${requirements} ${trail} ${(doc.evidence || []).filter(item => item.issueKey === i.key).map(item => item.finding?.path || '').join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderSprints() {
    const list = $('sprint-list');
    const filter = $('filter-sprint');
    const propSprint = $('issue-sprint');
    if (!list || !filter || !propSprint) return;

    const currentFilter = filter.value;
    list.replaceChildren();
    filter.replaceChildren(new Option('All sprints & backlog', ''), new Option('No sprint (Backlog)', '__none__'));
    propSprint.replaceChildren(new Option('No sprint (Backlog)', ''));

    for (const s of doc.sprints) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sprint-item' + (currentFilter === s.id ? ' active' : '');
      const count = doc.issues.filter(i => i.sprintId === s.id).length;
      btn.textContent = `${s.name} · ${s.state} (${count})`;
      btn.onclick = () => {
        filter.value = filter.value === s.id ? '' : s.id;
        renderBoardOnly();
        renderSprints();
      };
      list.append(btn);
      filter.append(new Option(`${s.name} (${s.state})`, s.id));
      propSprint.append(new Option(`${s.name} (${s.state})`, s.id));
    }
    if (currentFilter) filter.value = currentFilter;
  }

  function renderInspector() {
    const iss = selectedIssue();
    const has = Boolean(iss);
    for (const id of ['issue-summary', 'issue-type', 'issue-status', 'issue-priority', 'issue-assignee', 'issue-points', 'issue-sprint', 'issue-labels', 'issue-blocked', 'issue-desc', 'comment-text', 'add-comment', 'duplicate-issue', 'delete-issue']) {
      if ($(id)) $(id).disabled = !has;
    }
    if (!iss) {
      if ($('issue-key-label')) $('issue-key-label').textContent = 'No issue selected';
      return;
    }
    $('issue-key-label').textContent = iss.key;
    $('issue-summary').value = iss.summary;
    $('issue-type').value = iss.type;
    $('issue-status').value = iss.status;
    $('issue-priority').value = iss.priority;
    $('issue-assignee').value = iss.assignee || '';
    $('issue-points').value = iss.points ?? '';
    $('issue-sprint').value = iss.sprintId || '';
    $('issue-labels').value = (iss.labels || []).join(', ');
    $('issue-blocked').value = (iss.blockedBy || []).join(', ');
    $('issue-desc').value = iss.description || '';

    const commentsEl = $('issue-comments');
    if (commentsEl) {
      commentsEl.replaceChildren();
      for (const c of iss.comments || []) {
        const li = document.createElement('li');
        li.textContent = `${c.author}: ${c.text}`;
        commentsEl.append(li);
      }
    }
    const trackerLinks = $('tracker-links');
    if (trackerLinks) {
      trackerLinks.replaceChildren();
      for (const ref of iss.trackerLinks || []) {
        const row = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = `${ref.provider} · ${ref.id}`;
        row.append(name);
        if (ref.url) {
          const link = document.createElement('a');
          link.href = ref.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
          link.textContent = ' Open';
          row.append(link);
        }
        trackerLinks.append(row);
      }
    }
  }

  function renderBoardOnly() {
    const m = Trackix.metrics(doc);
    if ($('metrics-bar')) {
      $('metrics-bar').textContent = `${m.total} issues · ${m.counts.in_progress} in progress · ${m.donePoints}/${m.totalPoints} pts done · ${m.blocked} blocked`;
    }
    const trackerLinks = doc.issues.flatMap(issue => issue.trackerLinks || []);
    const trackerMode = $('tracker-mode');
    if (trackerMode) {
      trackerMode.textContent = trackerLinks.length
        ? `Local Kanban active · ${trackerLinks.length} issue${trackerLinks.length === 1 ? '' : 's'} linked to external trackers`
        : 'Standalone local Kanban · no external tracker needed';
      trackerMode.dataset.connected = trackerLinks.length ? 'true' : 'false';
    }
    TrackixRender.renderBoard($('board-wrap'), doc, {
      issues: filteredIssues(),
      activeId: doc.activeId,
      viewMode,
      onSelect: id => {
        doc.activeId = id;
        renderBoardOnly();
        renderInspector();
      },
      onMove: (id, status) => {
        const next = copy(doc);
        const item = next.issues.find(i => i.id === id);
        if (item) {
          item.status = status;
          commit(next);
          $('status').textContent = `Moved ${item.key} to ${Trackix.STATUS_LABELS[status]}`;
        }
      },
    });
  }

  function renderAll() {
    $('name').value = doc.name;
    if ($('project-key')) $('project-key').value = doc.projectKey;
    $('undo').disabled = undoStack.length === 0;
    $('redo').disabled = redoStack.length === 0;
    renderSprints();
    renderBoardOnly();
    renderInspector();
    renderEvidence();
  }

  function updateSelected(patchFn) {
    const iss = selectedIssue();
    if (!iss) return;
    const next = copy(doc);
    const target = next.issues.find(i => i.id === iss.id);
    if (!target) return;
    patchFn(target);
    commit(next);
  }

  function bindEvents() {
    $('refresh-live-trails')?.addEventListener('click', refreshTrackixInbox);
    $('name').onchange = () => {
      const next = copy(doc);
      next.name = $('name').value.trim() || 'Untitled Board';
      commit(next);
    };
    $('project-key').onchange = () => {
      const next = copy(doc);
      next.projectKey = $('project-key').value.trim().toUpperCase() || 'TRK';
      commit(next);
    };
    $('undo').onclick = () => {
      if (!undoStack.length) return;
      redoStack.push(copy(doc));
      doc = Trackix.validate(undoStack.pop());
      persist();
      renderAll();
    };
    $('redo').onclick = () => {
      if (!redoStack.length) return;
      undoStack.push(copy(doc));
      doc = Trackix.validate(redoStack.pop());
      persist();
      renderAll();
    };
    $('view-board').onclick = () => { viewMode = 'board'; renderBoardOnly(); };
    $('view-list').onclick = () => { viewMode = 'list'; renderBoardOnly(); };
    $('search').oninput = renderBoardOnly;
    $('filter-sprint').onchange = () => { renderBoardOnly(); renderSprints(); };
    $('filter-type').onchange = renderBoardOnly;
    $('save-requirement').onclick = () => {
      const issue = selectedIssue();
      if (!issue) return;
      let id = $('requirement-id').value.trim();
      const text = $('requirement-text').value.trim();
      if (!text) { $('requirement-text').focus(); return; }
      const command = $('requirement-command').value.trim();
      let args;
      try { args = JSON.parse($('requirement-args').value || '[]'); } catch { $('status').textContent = 'Check arguments must be a JSON string array.'; return; }
      if (!Array.isArray(args) || args.some(arg => typeof arg !== 'string')) { $('status').textContent = 'Check arguments must be a JSON string array.'; return; }
      if (!id) id = 'req-' + (root.crypto?.randomUUID?.() || Date.now().toString(36));
      const existing = doc.requirements.find(item => item.id === id);
      if (existing && existing.issueKey !== issue.key) { $('status').textContent = 'Requirement IDs are project-wide; choose a different ID.'; return; }
      if (existing && existing.text === text && (existing.command || '') === command && JSON.stringify(existing.args || []) === JSON.stringify(args)) { $('status').textContent = `${id} is already at version ${existing.version}.`; return; }
      if (!existing && doc.requirements.length >= 1000) { $('status').textContent = 'The project is limited to 1,000 acceptance requirements.'; return; }
      const next = copy(doc);
      const previous = next.requirements.find(item => item.id === id);
      const value = { id, issueKey: issue.key, text, ...(command ? { command, args } : {}), version: previous ? previous.version + 1 : 1, createdAt: previous?.createdAt || new Date().toISOString() };
      if (previous) Object.assign(previous, value); else next.requirements.push(value);
      try {
        commit(next);
        $('requirement-id').value = id;
        $('requirement-text').value = doc.requirements.find(item => item.id === id)?.text || text;
        $('requirement-command').value = command;
        $('requirement-args').value = JSON.stringify(args);
        $('status').textContent = previous ? `Saved ${id} as version ${value.version}; older linked results are stale.` : `Added acceptance requirement ${id}.`;
      } catch (error) { $('status').textContent = error.message; }
    };
    $('requirement-list').onclick = async e => {
      const edit = e.target.closest('[data-edit-requirement]');
      if (edit) {
        const requirement = doc.requirements.find(item => item.id === edit.dataset.editRequirement);
        if (requirement) { $('requirement-id').value = requirement.id; $('requirement-text').value = requirement.text; $('requirement-command').value = requirement.command || ''; $('requirement-args').value = JSON.stringify(requirement.args || []); $('requirement-text').focus(); }
        return;
      }
      const run = e.target.closest('[data-run-requirement]');
      if (run) {
        const requirement = doc.requirements.find(item => item.id === run.dataset.runRequirement && item.issueKey === selectedIssue()?.key);
        if (!requirement?.command) return;
        if (!confirm(`Run ${requirement.command} ${(requirement.args || []).join(' ')} using the local server account's permissions in its configured workspace? This executable must be on the server allowlist. No shell is used; the process may access the network. Continue?`)) return;
        run.disabled = true;
        const snapshot = copy(requirement), issueSnapshot = copy(selectedIssue()), binding = { issueKey: issueSnapshot.key, inputRevision: Trackix.issueRevision(issueSnapshot), requirementVersion: snapshot.version, requirementRevision: Trackix.requirementRevision(snapshot) };
        const startedAt = Date.now(); $('status').textContent = `Running ${snapshot.id}…`;
        try {
          const response = await fetch(new URL('/api/workflow/command', location.origin), { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Architex-Request': '1' }, credentials: 'same-origin', redirect: 'error', body: JSON.stringify({ id: 'trackix-' + (root.crypto?.randomUUID?.() || Date.now().toString(36)), command: snapshot.command, args: snapshot.args || [], stdin: '', timeout: 30000, sandbox: false }) });
          const result = await response.json();
          if (!response.ok) throw Error(result.error || `Local command server returned HTTP ${response.status}.`);
          const issueNow = doc.issues.find(item => item.key === issueSnapshot.key);
          const status = result.cancelled ? 'blocked' : result.timedOut || result.truncated ? 'blocked' : result.exitCode === 0 ? 'pass' : 'fail';
          const stdout = Trackix.redactEvidenceText(String(result.stdout || '')).slice(0, 1000), stderr = Trackix.redactEvidenceText(String(result.stderr || '')).slice(0, 500);
          const summary = `exit ${result.exitCode}; ${Date.now() - startedAt} ms${result.timedOut ? '; timed out' : ''}${result.truncated ? '; output truncated' : ''}${stdout ? `\nstdout: ${stdout}` : ''}${stderr ? `\nstderr: ${stderr}` : ''}`.slice(0, 3500);
          if (!issueNow) throw Error('Issue was deleted while the command ran; receipt cannot be attached.');
          addEvidence('check', summary, status, 'local command: ' + snapshot.command, snapshot.id, binding);
          const recorded = doc.evidence.at(-1), actualStatus = Trackix.evidenceStatus(recorded, doc);
          $('status').textContent = `Check ${snapshot.id}: ${actualStatus}.`;
        } catch (error) {
          $('status').textContent = 'Check could not be recorded: ' + Trackix.redactEvidenceText(error.message || String(error));
        } finally { run.disabled = false; }
        return;
      }
      const remove = e.target.closest('[data-remove-requirement]');
      if (!remove) return;
      const requirement = doc.requirements.find(item => item.id === remove.dataset.removeRequirement);
      if (!requirement || !confirm(`Remove ${requirement.id}? Linked check results will remain in the trail and become stale.`)) return;
      const next = copy(doc);
      next.requirements = next.requirements.filter(item => item.id !== requirement.id);
      commit(next);
      if ($('requirement-id').value === requirement.id) { $('requirement-id').value = ''; $('requirement-text').value = ''; }
      $('status').textContent = `Removed ${requirement.id}; linked check results are stale.`;
    };
    $('trail-type').onchange = () => { if ($('trail-type').value !== 'check') $('trail-requirement').value = ''; $('finding-fields').hidden = $('trail-type').value !== 'review'; renderEvidence(); };

    $('new-board').onclick = () => {
      commit(Trackix.createDefault());
      $('status').textContent = 'Reset to default board';
    };

    $('add-issue').onclick = () => {
      const next = copy(doc);
      const num = next.nextNumber || (next.issues.length + 1);
      const id = 'iss-' + (root.crypto?.randomUUID?.() || Date.now().toString(36));
      const key = `${next.projectKey}-${num}`;
      const activeSprint = next.sprints.find(s => s.state === 'active')?.id || null;
      next.issues.unshift({
        id,
        key,
        type: 'story',
        summary: 'New issue ' + key,
        description: '',
        status: 'todo',
        priority: 'medium',
        assignee: '',
        reporter: 'User',
        sprintId: activeSprint,
        parentKey: null,
        points: 1,
        labels: [],
        blockedBy: [],
        comments: [],
      });
      next.activeId = id;
      next.nextNumber = num + 1;
      commit(next);
      $('issue-summary').focus();
      $('status').textContent = 'Created ' + key;
    };

    $('duplicate-issue').onclick = () => {
      const iss = selectedIssue();
      if (!iss) return;
      const next = copy(doc);
      const num = next.nextNumber || (next.issues.length + 1);
      const id = 'iss-' + (root.crypto?.randomUUID?.() || Date.now().toString(36));
      const key = `${next.projectKey}-${num}`;
      next.issues.unshift({ ...copy(iss), id, key, summary: iss.summary + ' (copy)', comments: [], trackerLinks: [] });
      next.activeId = id;
      next.nextNumber = num + 1;
      commit(next);
      $('status').textContent = 'Duplicated as ' + key;
    };

    $('delete-issue').onclick = () => {
      const iss = selectedIssue();
      if (!iss) return;
      const linkedEvidence = doc.evidence.filter(item => item.issueKey === iss.key).length;
      const linkedRequirements = (doc.requirements || []).filter(item => item.issueKey === iss.key).length;
      const linkedTrackers = (iss.trackerLinks || []).length;
      if ((linkedEvidence || linkedRequirements || linkedTrackers) && !confirm(`Delete ${iss.key} and its ${linkedRequirements} acceptance requirement${linkedRequirements === 1 ? '' : 's'}, ${linkedEvidence} trail record${linkedEvidence === 1 ? '' : 's'}, and ${linkedTrackers} saved tracker reference${linkedTrackers === 1 ? '' : 's'}? Remote tracker issues will remain. Undo can restore local data while this page remains open.`)) return;
      const next = copy(doc);
      next.issues = next.issues.filter(i => i.id !== iss.id);
      next.requirements = (next.requirements || []).filter(item => item.issueKey !== iss.key);
      next.evidence = next.evidence.filter(item => item.issueKey !== iss.key);
      next.activeId = next.issues[0]?.id || null;
      commit(next);
      $('status').textContent = 'Deleted ' + iss.key;
    };

    $('add-sprint').onclick = () => {
      const next = copy(doc);
      const n = next.sprints.length + 1;
      next.sprints.push({ id: 'spr-' + Date.now().toString(36), name: 'Sprint ' + (13 + n), goal: '', state: 'planned' });
      commit(next);
      $('status').textContent = 'Added sprint';
    };

    $('issue-summary').onchange = () => updateSelected(i => { i.summary = $('issue-summary').value.trim() || i.summary; });
    $('issue-type').onchange = () => updateSelected(i => { i.type = $('issue-type').value; });
    $('issue-status').onchange = () => updateSelected(i => { i.status = $('issue-status').value; });
    $('issue-priority').onchange = () => updateSelected(i => { i.priority = $('issue-priority').value; });
    $('issue-assignee').onchange = () => updateSelected(i => { i.assignee = $('issue-assignee').value.trim(); });
    $('issue-points').onchange = () => updateSelected(i => { i.points = $('issue-points').value === '' ? null : Number($('issue-points').value); });
    $('issue-sprint').onchange = () => updateSelected(i => { i.sprintId = $('issue-sprint').value || null; });
    $('issue-labels').onchange = () => updateSelected(i => { i.labels = $('issue-labels').value.split(',').map(s => s.trim()).filter(Boolean); });
    $('issue-blocked').onchange = () => updateSelected(i => { i.blockedBy = $('issue-blocked').value.split(',').map(s => s.trim().toUpperCase()).filter(Boolean); });
    $('issue-desc').onchange = () => updateSelected(i => { i.description = $('issue-desc').value; });

    $('save-goal').onclick = () => {
      const issue = selectedIssue();
      if (!issue) return;
      const old = doc.evidence.find(item => item.type === 'goal' && item.issueKey === issue.key);
      const text = $('trail-goal').value.trim();
      const next = copy(doc);
      next.evidence = next.evidence.filter(item => !(item.type === 'goal' && item.issueKey === issue.key));
      if (text) next.evidence.push({ id: old?.id || 'goal-' + Date.now().toString(36), type: 'goal', issueKey: issue.key, text, source: 'manual', status: 'pending', createdAt: new Date().toISOString(), version: (old?.version || 0) + 1, inputRevision: Trackix.issueRevision(issue) });
      commit(next);
    };
    $('add-trail').onclick = () => {
      const type = $('trail-type').value;
      const status = $('trail-status').value;
      const text = $('trail-text').value.trim();
      if (!text) { $('trail-text').focus(); return; }
      try {
        const finding = type === 'review' ? { severity: $('finding-severity').value, path: $('finding-path').value.trim(), ...( $('finding-line').value ? { line: Number($('finding-line').value) } : {}), status: 'open', updatedAt: new Date().toISOString() } : null;
        addEvidence(type, text, status, 'manual', $('trail-requirement').value, null, finding);
        $('trail-text').value = '';
        if (type === 'review') { $('finding-path').value = ''; $('finding-line').value = ''; }
        $('status').textContent = type === 'review' ? 'Actionable review finding linked to issue' : 'Evidence linked to issue';
      } catch (error) { $('status').textContent = error.message; }
    };

    $('add-comment').onclick = () => {
      const text = $('comment-text').value.trim();
      if (!text) return;
      $('comment-text').value = '';
      updateSelected(i => {
        i.comments = [...(i.comments || []), { id: 'cmt-' + Date.now().toString(36), author: 'User', text, createdAt: new Date().toISOString() }];
      });
    };

    $('import').onclick = () => $('file').click();
    $('import-trail').onclick = () => $('trail-file').click();
    $('trail-file').onchange = async e => {
      const file = e.target.files?.[0]; e.target.value = '';
      try { await importTrailFile(file); }
      catch (error) { $('status').textContent = 'Trail import failed: ' + error.message; }
    };
    $('file').onchange = async e => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        commit(parsed);
        $('status').textContent = 'Project imported';
      } catch (err) {
        $('status').textContent = 'Import failed: ' + err.message;
      }
    };

    $('open-export').onclick = () => $('export-dialog').showModal();
    $('export-close').onclick = () => $('export-dialog').close();
    $('doExport').onclick = () => {
      const fmt = $('format').value;
      const content = fmt === 'csv' ? Trackix.toCsv(doc) : JSON.stringify(doc, null, 2);
      const mime = fmt === 'csv' ? 'text/csv' : 'application/json';
      const ext = fmt === 'csv' ? 'csv' : 'json';
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.projectKey.toLowerCase()}-board.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      $('export-dialog').close();
    };

    const trackerProvider = $('tracker-provider');
    const trackerDialog = $('tracker-dialog');
    const trackerUi = () => {
      const provider = trackerProvider.value;
      const currentIssue = selectedIssue();
      const importing = $('tracker-action').value === 'import';
      const savedLink = currentIssue?.trackerLinks?.find(ref => ref.provider === provider) || null;
      $('tracker-base').value = savedLink?.baseUrl || '';
      $('tracker-target').value = savedLink?.target || '';
      $('tracker-workspace').value = savedLink?.workspace || '';
      $('tracker-project').value = savedLink?.projectId || '';
      $('tracker-jira-user').value = savedLink?.jiraUser || '';
      $('tracker-jira-version').value = savedLink?.jiraVersion || '3';
      const special = ['youtrack', 'openproject', 'taiga'].includes(provider);
      $('tracker-target-row').hidden = special;
      $('tracker-workspace-row').hidden = provider !== 'plane';
      $('tracker-project-row').hidden = !special;
      $('tracker-jira-user-row').hidden = provider !== 'jira';
      $('tracker-jira-version-row').hidden = provider !== 'jira';
      $('tracker-jira-type-row').hidden = provider !== 'jira' || importing;
      $('tracker-target').required = !special;
      $('tracker-project').required = special;
      $('tracker-workspace').required = provider === 'plane';
      $('tracker-base').required = ['jira', 'youtrack', 'openproject', 'redmine'].includes(provider);
      const defaults = { jira: 'PROJ', github: 'owner/repository', gitlab: 'project path or numeric project ID', linear: 'team UUID', plane: 'project UUID', redmine: 'project identifier' };
      $('tracker-target-row').firstChild.textContent = `${({ jira: 'Jira project key', github: 'GitHub repository', gitlab: 'GitLab project', linear: 'Linear team ID', plane: 'Plane project ID', redmine: 'Redmine project ID' })[provider] || 'Project or repository'} `;
      $('tracker-target').placeholder = defaults[provider] || '';
      $('tracker-help').textContent = provider === 'jira' ? 'Use your Jira site URL, project key, and API token. Jira Cloud requires your account email; Data Center can use a personal access token. Import uses API v3 for Cloud or v2 for Data Center.'
        : provider === 'taiga' ? 'Use a Taiga API access token. The project ID is numeric.'
        : provider === 'openproject' ? 'Use an OpenProject API key and numeric project ID.'
          : provider === 'youtrack' ? 'Use a permanent YouTrack token and project ID (for example 0-0).'
            : provider === 'plane' ? 'Use a Plane personal access token, workspace slug, and project UUID.'
              : provider === 'linear' ? 'Use a Linear API key and team UUID.'
                : provider === 'redmine' ? 'Use a Redmine API key and project identifier.'
                  : provider === 'gitlab' ? 'Use a GitLab access token with permission to create project issues.'
                    : 'Use a GitHub token with Issues write permission.';
      if (savedLink) $('tracker-help').textContent += ' This issue is already linked here; the action will update its remote title and description.';
      $('do-tracker').textContent = importing ? 'Import remote issues' : (savedLink ? 'Update linked issue' : 'Create remote issue');
      $('tracker-description').textContent = importing
        ? 'Adds remote issues that are not already linked to this board. Existing local issues are left unchanged. Credentials are sent once to the local connector and are not saved.'
        : 'Creates or updates the selected remote issue. The action cannot be undone from trackiX. Credentials are sent once to the local connector and are not saved in this board.';
    };
    $('open-tracker').onclick = () => {
      $('tracker-action').value = 'send';
      trackerUi(); trackerDialog.showModal(); $('tracker-token').focus();
    };
    $('tracker-action').onchange = trackerUi;
    trackerProvider.onchange = () => { $('tracker-token').value = ''; trackerUi(); };
    $('tracker-close').onclick = () => { trackerDialog.close(); $('tracker-token').value = ''; };
    trackerDialog.onclose = () => { $('tracker-token').value = ''; };
    $('do-tracker').onclick = async () => {
      const issue = selectedIssue();
      const importing = $('tracker-action').value === 'import';
      if (!issue && !importing) return;
      const provider = trackerProvider.value;
      const savedLink = issue?.trackerLinks?.find(ref => ref.provider === provider) || null;
      if (!$('tracker-token').value.trim()) { $('tracker-token').focus(); $('status').textContent = 'Enter an access token for this request.'; return; }
      if (['jira', 'youtrack', 'openproject', 'redmine'].includes(provider) && !$('tracker-base').value.trim()) { $('tracker-base').focus(); $('status').textContent = 'Enter the tracker instance URL.'; return; }
      if ((importing || !savedLink || ['github', 'gitlab', 'plane'].includes(provider)) && !['youtrack', 'openproject', 'taiga'].includes(provider) && !$('tracker-target').value.trim()) { $('tracker-target').focus(); $('status').textContent = 'Enter the destination project or team.'; return; }
      if ((importing || !savedLink) && ['youtrack', 'openproject', 'taiga'].includes(provider) && !$('tracker-project').value.trim()) { $('tracker-project').focus(); $('status').textContent = 'Enter the destination project ID.'; return; }
      if (provider === 'plane' && !($('tracker-workspace').value.trim() || savedLink?.workspace)) { $('tracker-workspace').focus(); $('status').textContent = 'Enter the Plane workspace slug.'; return; }
      const button = $('do-tracker');
      button.disabled = true;
      $('status').textContent = `${importing ? 'Loading issues from' : 'Sending issue to'} ${provider}…`;
      const payload = {
        ...(importing ? { action: 'list', provider, baseUrl: $('tracker-base').value.trim(), target: $('tracker-target').value.trim(), workspace: $('tracker-workspace').value.trim(), projectId: $('tracker-project').value.trim(), jiraUser: $('tracker-jira-user').value.trim(), jiraVersion: $('tracker-jira-version').value }
          : savedLink ? { action: 'update', reference: {
          ...savedLink,
          baseUrl: $('tracker-base').value.trim() || savedLink.baseUrl,
          target: $('tracker-target').value.trim() || savedLink.target,
          workspace: $('tracker-workspace').value.trim() || savedLink.workspace,
          projectId: $('tracker-project').value.trim() || savedLink.projectId,
          jiraVersion: $('tracker-jira-version').value,
          jiraUser: $('tracker-jira-user').value.trim() || savedLink.jiraUser || '',
        } } : {
          provider, baseUrl: $('tracker-base').value.trim(), target: $('tracker-target').value.trim(),
          workspace: $('tracker-workspace').value.trim(), projectId: $('tracker-project').value.trim(),
          jiraUser: $('tracker-jira-user').value.trim(), jiraVersion: $('tracker-jira-version').value,
          issueType: $('tracker-jira-type').value.trim() || 'Task',
        }),
        token: $('tracker-token').value,
        ...(!importing ? { issue: { summary: issue.summary, description: issue.description } } : {}),
      };
      try {
        const response = await fetch(new URL('/api/trackers', location.origin), {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Architex-Request': '1' },
          credentials: 'same-origin', redirect: 'error', body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!response.ok) throw Error(result.error || `Connector returned HTTP ${response.status}.`);
        if (importing) {
          if (!Array.isArray(result.issues)) throw Error('Tracker returned an invalid issue list.');
          const next = copy(doc);
          let imported = 0;
          const trackerIdentity = ref => `${ref.provider}:${ref.baseUrl || ''}:${ref.workspace || ''}:${ref.target || ''}:${ref.projectId || ''}:${ref.remoteKey || ref.id}`;
          const existing = new Set(next.issues.flatMap(local => (local.trackerLinks || []).map(trackerIdentity)));
          for (const remote of result.issues.slice(0, 100)) {
            const identity = trackerIdentity({ ...remote, provider });
            if (existing.has(identity)) continue;
            const number = next.nextNumber || (next.issues.length + 1);
            const id = 'iss-' + (root.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + imported);
            next.issues.push({ id, key: `${next.projectKey}-${number}`, type: ['epic', 'story', 'task', 'bug', 'subtask'].includes(remote.type) ? remote.type : 'task', summary: String(remote.summary || '').slice(0, 240), description: String(remote.description || '').slice(0, 8000), status: ['backlog', 'todo', 'in_progress', 'in_review', 'done'].includes(remote.status) ? remote.status : 'backlog', priority: ['lowest', 'low', 'medium', 'high', 'highest'].includes(remote.priority) ? remote.priority : 'medium', assignee: String(remote.assignee || '').slice(0, 120), reporter: provider, sprintId: null, parentKey: null, points: null, labels: Array.isArray(remote.labels) ? remote.labels.slice(0, 20).map(label => String(label).slice(0, 40)) : [], blockedBy: [], comments: [], trackerLinks: [{ provider, id: String(remote.id || remote.remoteKey), remoteKey: String(remote.remoteKey || remote.id), url: String(remote.url || ''), baseUrl: String(remote.baseUrl || payload.baseUrl || ''), target: String(remote.target || payload.target || ''), workspace: String(remote.workspace || payload.workspace || ''), projectId: String(remote.projectId || payload.projectId || ''), ...(provider === 'jira' ? { jiraVersion: String(remote.jiraVersion || payload.jiraVersion || '3'), jiraUser: String(remote.jiraUser || payload.jiraUser || '') } : {}), createdAt: new Date().toISOString() }] });
            next.nextNumber = number + 1;
            existing.add(identity);
            imported++;
          }
          commit(next);
          $('status').textContent = `Imported ${imported} new ${provider} issue${imported === 1 ? '' : 's'}; existing linked issues were skipped.`;
        } else {
          const latest = doc.issues.find(item => item.id === issue.id);
          if (!latest) throw Error('The local issue was removed during the request. The remote issue may already exist.');
          const next = copy(doc);
          const target = next.issues.find(item => item.id === issue.id);
          if (savedLink) target.trackerLinks = (target.trackerLinks || []).map(ref => ref.provider === provider ? { ...ref, ...result } : ref);
          else target.trackerLinks = [...(target.trackerLinks || []), { ...result, createdAt: new Date().toISOString() }].slice(-20);
          commit(next);
          $('status').textContent = `${savedLink ? 'Updated' : 'Created'} ${result.id} in ${provider}.`;
        }
        trackerDialog.close();
      } catch (error) {
        $('status').textContent = `Tracker integration failed: ${error.message}`;
      } finally {
        $('tracker-token').value = '';
        button.disabled = false;
      }
    };
  }

  root.TrackixApp = {
    snapshot: () => copy(doc),
    addEvidence: (type, issueKey, text, status = 'pending', source = 'manual') => {
      const issue = doc.issues.find(item => item.key === issueKey);
      if (!issue) throw Error('Unknown issue key.');
      const next = copy(doc);
      next.evidence.push({ id: 'trail-' + (root.crypto?.randomUUID?.() || Date.now().toString(36)), type, issueKey, text, status, source, createdAt: new Date().toISOString(), version: 1, inputRevision: Trackix.issueRevision(issue) });
      commit(next);
    },
    selection: () => selectedIssue(),
    validate: async candidate => Trackix.validate(candidate),
    apply: async next => { commit(next); },
    restore: async prev => { commit(prev, false); },
    isBusy: () => busy,
  };

  if (typeof document !== 'undefined') {
    bindEvents();
    renderAll();
    refreshTrackixInbox();
    trackiXInboxTimer = setInterval(() => {
      if (document.visibilityState !== 'hidden') refreshTrackixInbox();
    }, 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden') refreshTrackixInbox();
    });
  }
})(typeof window === 'undefined' ? globalThis : window);
