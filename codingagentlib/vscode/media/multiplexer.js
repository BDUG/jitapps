'use strict';
(() => {
  const vscode = acquireVsCodeApi();
  const $ = (id) => document.getElementById(id);
  const state = { tasks: [], fleet: [], agents: [], skills: [], providers: [], toolChoices: [], selectedId: '', selectedTaskIds: [], queueActive: false, activeTaskId: '', fleetFilter: 'all', graphZoom: 1 };
  const post = (command, extra = {}) => vscode.postMessage({ command, ...extra });
  const statusText = (text, error = false) => { $('status').textContent = text || ''; $('status').classList.toggle('error', error); };

  function option(select, value, label) { const item = document.createElement('option'); item.value = value; item.textContent = label; select.append(item); }
  function fillChoices() {
    const agent = $('agent'), provider = $('provider'); agent.replaceChildren(); provider.replaceChildren();
    option(agent, '', 'Workspace default');
    for (const item of state.agents) option(agent, item.id, item.name);
    for (const item of state.providers) option(provider, item.id, item.label);
    if (!provider.options.length) option(provider, 'default', 'Default provider');
    for (const id of ['graph-agent', 'graph-provider']) $(id).replaceChildren();
    option($('graph-agent'), '', 'Workspace default');
    for (const item of state.agents) option($('graph-agent'), item.id, item.name);
    for (const item of state.providers) option($('graph-provider'), item.id, item.label);
    if (!$('graph-provider').options.length) option($('graph-provider'), 'default', 'Default provider');
    const graphSkills = $('graph-skills'); graphSkills.replaceChildren();
    for (const item of state.skills) option(graphSkills, item.name, item.name);
    const roleSelect = $('multi-agent-roles'), currentTask = state.tasks.find((task) => task.id === state.selectedId), selectedRoles = currentTask?.multiAgentRoles || [];
    roleSelect.replaceChildren();
    const enabledRoles = (state.multiAgentRoles || []).filter((role) => role.enabled);
    if (!enabledRoles.length) option(roleSelect, '', 'Configure enabled roles in Multi-Agent settings');
    for (const role of state.multiAgentRoles || []) {
      const item = document.createElement('option'); item.value = role.id; item.textContent = `${role.title}${role.enabled ? '' : ' · disabled'}`; item.disabled = !role.enabled && !selectedRoles.includes(role.id); item.selected = selectedRoles.includes(role.id); roleSelect.append(item);
    }
    roleSelect.disabled = !enabledRoles.length;
  }
  function renderToolChoices(preserveSelections = false) {
    const current = state.tasks.find((task) => task.id === state.selectedId);
    const selected = (state.selectedTaskIds || []).map((id) => state.tasks.find((task) => task.id === id)).filter((task) => task && !task.archived);
    const toolSelect = $('tool-names'), graphTools = $('graph-tools');
    const formTools = preserveSelections ? [...toolSelect.selectedOptions].map((item) => item.value) : current?.toolNames || [];
    const sharedTools = preserveSelections ? [...graphTools.selectedOptions].map((item) => item.value) : selected[0]?.toolNames || [];
    for (const [select, selectedNames] of [[toolSelect, formTools], [graphTools, sharedTools]]) {
      select.replaceChildren();
      const available = new Set((state.toolChoices || []).map((tool) => tool.name));
      for (const tool of state.toolChoices || []) {
        const item = document.createElement('option'); item.value = tool.name; item.textContent = tool.name; item.title = tool.description || tool.name;
        item.selected = selectedNames.includes(tool.name); select.append(item);
      }
      for (const name of selectedNames) if (!available.has(name)) {
        const item = document.createElement('option'); item.value = name; item.textContent = `Saved: ${name} · refresh catalog`; item.title = 'This saved task tool is not in the current discovery result. Refresh the catalog before changing this selection.';
        item.selected = true; select.append(item);
      }
    }
    $('discover-task-tools').disabled = !state.hasWorkspace || state.queueActive;
    toolSelect.disabled = $('executor').value === 'cli' || !state.toolChoices.length;
    $('graph-apply-tools').disabled = selected.length < 2 || !selected.every((task) => task.executor !== 'cli' && task.status !== 'running') || state.queueActive || !state.toolChoices.length;
    $('tool-discovery-status').textContent = state.toolChoices.length ? `${state.toolChoices.length} native and task-browser tools discovered. Browser actions require per-action review.` : 'Discover native and task-browser tools. This starts the local worker only; it sends no model request.';
  }
  function readForm() {
    const id = $('task-id').value;
    if (!id) throw Error('Create a task before saving.');
    return {
      id, title: $('title').value, goal: $('goal').value, agentId: $('agent').value,
      issueKey: $('issue-key').value,
      providerId: $('provider').value || 'default',
      executor: $('executor').value || 'builtin', mode: $('mode').value || 'build',
      cliMode: $('cli-mode').value || 'detached',
      toolNames: $('executor').value === 'cli' ? null : ([...$('tool-names').selectedOptions].map((item) => item.value).length ? [...$('tool-names').selectedOptions].map((item) => item.value) : null),
      ...( $('executor').value === 'cli' ? { cli: { executable: $('cli-executable').value, args: JSON.parse($('cli-args').value || '[]') } } : {}),
      skillNames: [...$('skills').querySelectorAll('input:checked')].map((input) => input.value),
      edits: $('edits').checked, commands: $('commands').checked, multiAgent: $('multi-agent').checked,
      multiAgentRoles: [...$('multi-agent-roles').selectedOptions].map((item) => item.value),
      resumeOnRateLimit: $('executor').value !== 'cli' && $('resume-on-rate-limit').checked,
      maxRunSeconds: Number($('timeout').value || 0),
      verificationCommands: $('verification-commands').value.trim() ? JSON.parse($('verification-commands').value) : [],
      dependsOn: [...$('dependencies').selectedOptions].map((item) => item.value),
      inputSchema: $('input-schema').value.trim() ? JSON.parse($('input-schema').value) : null,
      outputSchema: $('output-schema').value.trim() ? JSON.parse($('output-schema').value) : null,
    };
  }
  function setForm(task) {
    $('task-id').value = task?.id || ''; $('title').value = task?.title || '';
    $('goal').value = task?.goal || ''; $('agent').value = task?.agentId || '';
    $('issue-key').value = task?.issueKey || '';
    $('input-schema').value = task?.inputSchema ? JSON.stringify(task.inputSchema, null, 2) : ''; $('output-schema').value = task?.outputSchema ? JSON.stringify(task.outputSchema, null, 2) : '';
    $('input-schema').disabled = $('executor').value === 'cli'; $('output-schema').disabled = $('executor').value === 'cli';
    for (const option of $('dependencies').options) option.selected = (task?.dependsOn || []).includes(option.value);
    $('provider').value = task?.providerId || 'default'; $('mode').value = task?.mode || 'build'; $('edits').checked = task?.edits === true;
    $('executor').value = task?.executor || 'builtin'; $('cli-mode').value = task?.cliMode || 'detached'; $('cli-executable').value = task?.cli?.executable || '';
    $('cli-args').value = JSON.stringify(task?.cli?.args || ['--prompt', '{{goal}}'], null, 2);
    for (const option of $('tool-names').options) option.selected = (task?.toolNames || []).includes(option.value);
    document.querySelectorAll('.cli-config').forEach((item) => { item.hidden = $('executor').value !== 'cli'; });
    $('commands').checked = task?.commands === true; $('multi-agent').checked = task?.multiAgent === true; $('resume-on-rate-limit').checked = task?.resumeOnRateLimit !== false; $('resume-on-rate-limit').disabled = $('executor').value === 'cli'; syncModeControls();
    for (const option of $('multi-agent-roles').options) option.selected = (task?.multiAgentRoles || []).includes(option.value);
    $('multi-agent-roles').disabled = !state.multiAgentRoles?.some((role) => role.enabled);
    $('timeout').value = String(task?.maxRunSeconds || 0);
    $('verification-commands').value = task?.verificationCommands?.length ? JSON.stringify(task.verificationCommands, null, 2) : '';
    const minSchedule = Date.now() + 60_000;
    $('schedule-at').min = new Date(minSchedule - new Date(minSchedule).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    const scheduleDefault = task?.scheduledAt || Date.now() + 10 * 60_000;
    $('schedule-at').value = new Date(scheduleDefault - new Date(scheduleDefault).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    for (const input of $('skills').querySelectorAll('input')) input.checked = (task?.skillNames || []).includes(input.value);
    $('save-task').disabled = !!task && task.status === 'running';
    $('queue-task').disabled = !!task && (task.status === 'running' || task.status === 'interrupted' && task.executor === 'builtin' && !!task.sessionId);
    $('run-task').disabled = !task || task.status === 'running' || task.status === 'scheduled' || task.status === 'interrupted' && !(task.executor === 'builtin' && task.sessionId) || task.archived;
    $('schedule-task').disabled = !task || task.status === 'running' || task.status === 'scheduled' || task.archived;
  }
  function syncModeControls() {
    if ($('executor').value === 'cli') $('mode').value = 'build';
    $('mode').disabled = $('executor').value === 'cli'; $('input-schema').disabled = $('executor').value === 'cli'; $('output-schema').disabled = $('executor').value === 'cli'; $('tool-names').disabled = $('executor').value === 'cli' || !state.toolChoices.length;
    const readOnly = $('mode').value === 'plan';
    $('edits').disabled = readOnly; $('commands').disabled = readOnly;
    if (readOnly) { $('edits').checked = false; $('commands').checked = false; }
  }
  function renderSkills(selected = []) {
    const host = $('skills'); host.replaceChildren();
    if (!state.skills.length) { const empty = document.createElement('p'); empty.className = 'hint'; empty.textContent = 'No workspace skills found. Add skills under .agents/skills or refresh this view.'; host.append(empty); return; }
    for (const skill of state.skills) {
      const label = document.createElement('label'); label.className = 'skill-choice';
      const input = document.createElement('input'); input.type = 'checkbox'; input.value = skill.name; input.checked = selected.includes(skill.name);
      const name = document.createElement('span'); name.textContent = skill.name;
      const desc = document.createElement('small'); desc.textContent = skill.description || 'Workspace skill guidance';
      label.append(input, name, desc); host.append(label);
    }
  }
  function button(label, command, id, disabled = false) {
    const item = document.createElement('button'); item.type = 'button'; item.textContent = label; item.disabled = disabled;
    item.onclick = () => post(command, { id }); return item;
  }
  function renderTasks() {
    const host = $('tasks'); host.replaceChildren();
    const visible = state.tasks.filter((task) => !task.archived);
    renderTaskGraph(visible);
    if (!visible.length) { const empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'No tasks yet. Create a draft, configure its agent and permissions, then queue it for an explicit run.'; host.append(empty); }
    for (const task of visible) {
      const card = document.createElement('article'); card.className = 'task-card'; card.setAttribute('role', 'listitem'); card.dataset.taskId = task.id; card.dataset.status = task.status;
      const header = document.createElement('div'); header.className = 'task-header';
      const title = document.createElement('button'); title.type = 'button'; title.className = 'task-title'; title.textContent = task.title; title.setAttribute('aria-label', 'Edit ' + task.title); title.onclick = () => { state.selectedId = task.id; setForm(task); renderSkills(task.skillNames); };
      const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = task.status; header.append(title, badge);
      const summary = document.createElement('p'); summary.className = 'task-goal'; summary.textContent = task.goal || 'Task goal not written yet.';
      const meta = document.createElement('p'); meta.className = 'task-meta';
      meta.textContent = [task.agentId || 'Workspace default agent', task.providerId || 'default', (task.skillNames || []).length + ' skills', task.toolNames == null ? 'all native tools' : task.toolNames.length + ' native tools', task.sessionId ? 'session ' + task.sessionId.slice(0, 10) : 'no session'].join(' · ');
      if (task.usage?.calls) { const usage = document.createElement('p'); usage.className = 'task-meta task-usage'; const total = task.usage.fields?.totalTokens; const tokens = !total?.reports ? 'token usage unreported' : total.tokens === null ? 'token count unavailable' : total.tokens.toLocaleString() + ' tokens'; const elapsed = task.usage.elapsedMs === null ? 'time unavailable' : (task.usage.elapsedMs / 1000).toFixed(1) + ' s'; usage.textContent = `${task.usage.calls} model attempts · ${task.usage.failures} failed · ${task.usage.retries} retries · ${tokens} · ${elapsed}`; card.append(usage); }
      const actions = document.createElement('div'); actions.className = 'actions task-actions';
      actions.append(button('Edit', 'editTask', task.id, state.queueActive));
      if (task.sessionId) actions.append(button('Inspect session', 'inspectTask', task.id));
      if (task.pendingQuestion && task.status === 'paused') actions.append(button('Answer question', 'answerTask', task.id, state.queueActive));
      else if (task.status === 'paused') actions.append(button('Resume', 'runTask', task.id, state.queueActive));
      else if (task.status === 'interrupted' && task.executor === 'builtin' && task.sessionId) actions.append(button('Resume saved session', 'runTask', task.id, state.queueActive));
      else if (task.status === 'interrupted') actions.append(button('Queue fresh retry', 'queueTask', task.id, state.queueActive));
      else if (['queued', 'failed'].includes(task.status)) actions.append(button(task.status === 'failed' ? 'Retry' : 'Run', 'runTask', task.id, state.queueActive));
      if (task.status === 'running') actions.append(button('Stop task', 'stopTask', task.id));
      if (task.executor === 'cli') { const runtime = document.createElement('span'); runtime.className = 'badge'; runtime.textContent = task.cliMode === 'terminal' ? 'CLI · terminal' : 'CLI · detached'; actions.append(runtime); if (task.cliMode === 'terminal' && task.status === 'running') actions.append(button('Show terminal', 'focusCliTask', task.id)); }
      if (!task.worktree) actions.append(button('Prepare worktree', 'prepareWorktree', task.id, state.queueActive));
      else if (task.worktree.status === 'ready') {
        actions.append(button('Inspect worktree', 'inspectWorktree', task.id));
        actions.append(button('Browse files', 'listTaskFiles', task.id));
        actions.append(button('Show diff', 'showTaskDiff', task.id));
        actions.append(button('Merge branch', 'mergeWorktree', task.id, state.queueActive));
        actions.append(button('Close worktree', 'closeWorktree', task.id, state.queueActive));
      } else actions.append(button('Worktree ' + task.worktree.status, 'inspectWorktree', task.id));

      if (task.status !== 'running') {
        const hasDependents = state.tasks.some((item) => item.dependsOn?.includes(task.id));
        const archive = button('Archive', 'archiveTask', task.id, state.queueActive || hasDependents);
        if (hasDependents) archive.title = 'Remove this task as a prerequisite from dependent tasks before archiving it.';
        actions.append(archive);
      }
      if (task.status !== 'running') actions.append(button('Delete', 'deleteTask', task.id, state.queueActive));
      card.append(header, summary, meta);
      if (task.pendingQuestion) { const question = document.createElement('p'); question.className = 'task-question'; question.textContent = 'Agent asks: ' + task.pendingQuestion; card.append(question); }
      if (task.dependsOn?.length) { const edges = document.createElement('p'); edges.className = 'task-meta task-edges'; edges.textContent = 'After: ' + task.dependsOn.map((id) => state.tasks.find((item) => item.id === id)?.title || id).join(' → '); card.append(edges); }
      if (task.worktree?.baseChangesExcluded) { const baseNote = document.createElement('p'); baseNote.className = 'task-meta task-base-note'; baseNote.textContent = `Worktree starts at ${task.worktree.baseCommit.slice(0, 12)} · uncommitted base changes were excluded`; card.append(baseNote); }
      if (task.dependsOn?.length) {
        const byId = new Map(state.tasks.map((item) => [item.id, item]));
        const prerequisites = task.dependsOn.map((id) => byId.get(id)).filter(Boolean);
        const unresolved = prerequisites.filter((item) => item.status !== 'completed');
        const blocked = unresolved.filter((item) => ['failed', 'cancelled', 'interrupted'].includes(item.status));
        const missingResults = prerequisites.filter((item) => item.status === 'completed' && !item.resultSummary && !item.resultData);
        const readiness = document.createElement('p'); readiness.className = 'task-dependency-status';
        if (blocked.length) {
          readiness.dataset.state = 'blocked';
          readiness.textContent = 'Blocked by prerequisite: ' + blocked.map((item) => `${item.title} (${item.status})${item.lastMessage ? ' · ' + item.lastMessage : ''}`).join('; ');
        } else if (unresolved.length) {
          readiness.dataset.state = 'waiting';
          readiness.textContent = 'Waiting for prerequisite: ' + unresolved.map((item) => `${item.title} (${item.status})`).join('; ');
        } else if (missingResults.length) {
          readiness.dataset.state = 'ready';
          readiness.textContent = 'Prerequisites complete; no result summary from: ' + missingResults.map((item) => item.title).join(', ');
        } else {
          readiness.dataset.state = 'ready';
          readiness.textContent = 'Prerequisites complete · ' + prerequisites.length;
        }
        card.append(readiness);
      }
      if (task.lastMessage) { const detail = document.createElement('small'); detail.className = 'task-detail'; detail.textContent = task.lastMessage; card.append(detail); }
      if (task.resultData) { const structured = document.createElement('pre'); structured.className = 'task-result-summary'; structured.textContent = 'Structured output · ' + JSON.stringify(task.resultData); card.append(structured); }
      if (task.resultSummary) { const result = document.createElement('p'); result.className = 'task-result-summary'; result.textContent = task.resultSummary; card.append(result); }
      renderTaskOutput(card, task.id);
      for (const message of (task.messages || [])) {
        const inbox = document.createElement('section'); inbox.className = 'task-message';
        const messageHead = document.createElement('strong'); messageHead.textContent = `Handoff · ${message.senderTitle} · ${message.status}`;
        const messageBody = document.createElement('p'); messageBody.textContent = message.text;
        inbox.append(messageHead, messageBody);
        const messageActions = document.createElement('div'); messageActions.className = 'actions';
        if (message.status === 'pending') { messageActions.append(button('Accept for next run', 'acceptTaskMessage', task.id)); messageActions.lastChild.onclick = () => post('acceptTaskMessage', { id: task.id, messageId: message.id }); messageActions.append(button('Accept and run task', 'acceptAndRunTaskMessage', task.id)); messageActions.lastChild.onclick = () => post('acceptAndRunTaskMessage', { id: task.id, messageId: message.id }); messageActions.append(button('Dismiss', 'dismissTaskMessage', task.id)); messageActions.lastChild.onclick = () => post('dismissTaskMessage', { id: task.id, messageId: message.id }); }
        if (message.status === 'uncertain') { const note = document.createElement('small'); note.textContent = 'The prior host stopped during delivery; confirm before retrying.'; inbox.append(note); messageActions.append(button('Retry handoff', 'retryTaskMessage', task.id)); messageActions.lastChild.onclick = () => post('retryTaskMessage', { id: task.id, messageId: message.id }); messageActions.append(button('Dismiss', 'dismissTaskMessage', task.id)); messageActions.lastChild.onclick = () => post('dismissTaskMessage', { id: task.id, messageId: message.id }); }
        if (messageActions.childElementCount) inbox.append(messageActions);
        card.append(inbox);
      }
      card.append(actions); host.append(card);
    }
    if (state.activeTaskId) {
      const current = state.tasks.find((task) => task.id === state.activeTaskId);
      if (current) { $('stop-queue').hidden = !state.queueActive; $('run-queue').disabled = true; $('run-queue').textContent = 'Task running'; $('pauseTask').hidden = current.executor === 'cli'; $('stopTask').hidden = false; }
    } else { $('stop-queue').hidden = !state.queueActive; $('run-queue').disabled = state.queueActive || !visible.some((task) => task.status === 'queued'); $('run-queue').textContent = state.queueActive ? 'Queue active' : 'Run queued tasks'; $('pauseTask').hidden = true; $('stopTask').hidden = true; }
    const parallel = $('parallel-cli'), queuedCli = visible.filter((task) => task.status === 'queued' && task.executor === 'cli').length;
    parallel.checked = state.parallelCli === true; parallel.disabled = state.queueActive || queuedCli < 2;
  }
  function renderTaskGraph(tasks) {
    const host = $('task-graph'); host.replaceChildren();
    state.graphResizeObserver?.disconnect(); state.graphResizeObserver = null;
    const minimap = $('graph-minimap'); minimap.replaceChildren(); minimap.hidden = !tasks.length;
    if (!tasks.length) { host.hidden = true; state.graphPositions = {}; updateGraphControls(); return; }
    host.hidden = false;
    let connectingFrom = '', drag = null, dragFrame = 0, marquee = null, suppressClick = '';
    const byId = new Map(tasks.map((task) => [task.id, task])), layers = new Map(), positions = new Map();
    const layer = (task, seen = new Set()) => { if (layers.has(task.id)) return layers.get(task.id); if (seen.has(task.id)) return 0; seen.add(task.id); const value = task.dependsOn?.length ? 1 + Math.max(...task.dependsOn.map((id) => layer(byId.get(id) || { id, dependsOn: [] }, seen))) : 0; layers.set(task.id, value); return value; };
    tasks.forEach((task) => layer(task));
    const rows = [];
    for (const task of tasks) {
      const col = layers.get(task.id), row = rows[col] || 0; rows[col] = row + 1;
      const automatic = { x: 24 + col * 250, y: 24 + row * 104 };
      const point = task.position || automatic;
      positions.set(task.id, { x: point.x, y: point.y });
    }
    state.graphPositions = Object.fromEntries(positions);
    let width = Math.max(274, ...[...positions.values()].map((point) => point.x + 250));
    let height = Math.max(120, ...[...positions.values()].map((point) => point.y + 108));
    const svgNS = 'http://www.w3.org/2000/svg', zoom = state.graphZoom || 1;
    const svg = document.createElementNS(svgNS, 'svg');
    const sizeCanvas = () => { svg.setAttribute('viewBox', `0 0 ${width} ${height}`); svg.setAttribute('width', String(Math.round(width * zoom))); svg.setAttribute('height', String(Math.round(height * zoom))); };
    sizeCanvas(); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Task dependency flow editor');
    minimap.setAttribute('viewBox', `0 0 ${width} ${height}`); minimap.setAttribute('width', '180'); minimap.setAttribute('height', '110'); minimap.setAttribute('preserveAspectRatio', 'none');
    const connect = (sourceId, targetId) => {
      if (!sourceId || !targetId || sourceId === targetId) { statusText('Choose two different tasks for a dependency.', true); return; }
      const target = byId.get(targetId);
      if (!target || target.status === 'running' || state.queueActive) { statusText('Stop the queue before changing task dependencies.', true); return; }
      const dependencies = [...new Set([...(target.dependsOn || []), sourceId])];
      if (dependencies.length === (target.dependsOn || []).length) { statusText('That dependency already exists.'); return; }
      post('saveTask', { task: { id: targetId, dependsOn: dependencies } });
      statusText(`Added “${byId.get(sourceId)?.title || sourceId}” as a prerequisite for “${target.title}”.`);
    };
    const disconnect = (sourceId, targetId) => {
      const target = byId.get(targetId);
      if (!target || target.status === 'running' || state.queueActive) { statusText('Stop the queue before changing task dependencies.', true); return; }
      post('saveTask', { task: { id: targetId, dependsOn: (target.dependsOn || []).filter((id) => id !== sourceId) } });
      statusText(`Removed prerequisite “${byId.get(sourceId)?.title || sourceId}” from “${target.title}”.`);
    };
    const finishConnection = (targetId) => { if (!connectingFrom) return; connect(connectingFrom, targetId); connectingFrom = ''; };
    const edges = [], edgesByTask = new Map(), miniNodes = new Map(), nodeGroups = new Map();
    const addIncidentEdge = (id, edge) => { if (!edgesByTask.has(id)) edgesByTask.set(id, new Set()); edgesByTask.get(id).add(edge); };
    const updateMinimapViewport = () => {
      const viewport = minimap.querySelector('.graph-minimap-viewport'); if (!viewport) return;
      const viewWidth = Math.min(width, host.clientWidth / zoom), viewHeight = Math.min(height, host.clientHeight / zoom);
      viewport.setAttribute('x', String(Math.max(0, Math.min(width - viewWidth, host.scrollLeft / zoom))));
      viewport.setAttribute('y', String(Math.max(0, Math.min(height - viewHeight, host.scrollTop / zoom))));
      viewport.setAttribute('width', String(viewWidth)); viewport.setAttribute('height', String(viewHeight));
    };
    const syncMinimap = (changedIds = null) => {
      minimap.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const changed = changedIds ? new Set(changedIds) : null;
      const nodeIds = changed || miniNodes.keys();
      for (const id of nodeIds) { const rect = miniNodes.get(id), point = positions.get(id); if (rect && point) { rect.setAttribute('x', String(point.x)); rect.setAttribute('y', String(point.y)); } }
      const affectedEdges = changed ? new Set([...changed].flatMap((id) => [...(edgesByTask.get(id) || [])])) : edges;
      for (const edge of affectedEdges) { const a = positions.get(edge.from), b = positions.get(edge.to); edge.line.setAttribute('x1', String(a.x + 190)); edge.line.setAttribute('y1', String(a.y + 32)); edge.line.setAttribute('x2', String(b.x)); edge.line.setAttribute('y2', String(b.y + 32)); }
      updateMinimapViewport();
    };
    const syncEdges = (changedIds = null) => {
      const affectedEdges = changedIds ? new Set([...new Set(changedIds)].flatMap((id) => [...(edgesByTask.get(id) || [])])) : edges;
      for (const edge of affectedEdges) { const a = positions.get(edge.from), b = positions.get(edge.to); edge.path.setAttribute('d', `M ${a.x + 190} ${a.y + 32} C ${a.x + 225} ${a.y + 32}, ${b.x - 25} ${b.y + 32}, ${b.x} ${b.y + 32}`); }
      syncMinimap(changedIds);
    };
    const flushDragFrame = () => {
      dragFrame = 0; if (!drag) return;
      const points = drag.ids.map((id) => { const origin = drag.origins.get(id); return [id, { x: Math.max(0, Math.min(10000, origin.x + (drag.dx || 0))), y: Math.max(0, Math.min(10000, origin.y + (drag.dy || 0))) }]; });
      if (points.every(([id, point]) => point.x === positions.get(id).x && point.y === positions.get(id).y)) return;
      drag.moved = true;
      for (const [id, point] of points) { positions.set(id, point); nodeGroups.get(id)?.setAttribute('transform', `translate(${point.x},${point.y})`); width = Math.max(width, point.x + 250); height = Math.max(height, point.y + 108); }
      sizeCanvas(); syncEdges(points.map(([id]) => id));
    };
    for (const task of tasks) for (const id of task.dependsOn || []) {
      const from = byId.get(id), to = task; if (!from) continue;
      const path = document.createElementNS(svgNS, 'path'); path.setAttribute('class', 'task-edge'); path.setAttribute('marker-end', 'url(#task-arrow)'); path.setAttribute('tabindex', '0'); path.setAttribute('role', 'button'); path.setAttribute('aria-label', `Prerequisite ${from.title} to ${to.title}. Activate or press Delete to remove.`);
      path.onclick = (event) => { event.stopPropagation(); disconnect(from.id, to.id); };
      path.onpointerdown = (event) => event.stopPropagation();
      path.onkeydown = (event) => { if (event.key === 'Enter' || event.key === ' ' || event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); disconnect(from.id, to.id); } };
      const miniLine = document.createElementNS(svgNS, 'line'); miniLine.setAttribute('class', 'graph-minimap-edge'); minimap.append(miniLine);
      const edge = { from: from.id, to: to.id, path, line: miniLine };
      edges.push(edge); addIncidentEdge(from.id, edge); addIncidentEdge(to.id, edge); svg.append(path);
    }
    const defs = document.createElementNS(svgNS, 'defs'), marker = document.createElementNS(svgNS, 'marker'), arrow = document.createElementNS(svgNS, 'path'); marker.id = 'task-arrow'; marker.setAttribute('markerWidth', '8'); marker.setAttribute('markerHeight', '8'); marker.setAttribute('refX', '7'); marker.setAttribute('refY', '4'); marker.setAttribute('orient', 'auto'); marker.setAttribute('markerUnits', 'strokeWidth'); arrow.setAttribute('d', 'M0,0 L8,4 L0,8 z'); arrow.setAttribute('class', 'task-arrow'); marker.append(arrow); defs.append(marker); svg.prepend(defs);
    for (const task of tasks) {
      const group = document.createElementNS(svgNS, 'g'); group.setAttribute('class', 'task-node'); group.dataset.taskId = task.id;
      nodeGroups.set(task.id, group);
      const miniNode = document.createElementNS(svgNS, 'rect'); miniNode.setAttribute('class', 'graph-minimap-node'); miniNode.setAttribute('width', '190'); miniNode.setAttribute('height', '96'); miniNode.dataset.taskId = task.id; minimap.append(miniNode); miniNodes.set(task.id, miniNode);
      const rect = document.createElementNS(svgNS, 'rect'); rect.setAttribute('width', '190'); rect.setAttribute('height', '96'); rect.setAttribute('rx', '8');
      const title = document.createElementNS(svgNS, 'text'); title.setAttribute('x', '12'); title.setAttribute('y', '25'); title.textContent = task.title.slice(0, 24);
      const meta = document.createElementNS(svgNS, 'text'); meta.setAttribute('x', '12'); meta.setAttribute('y', '46'); meta.textContent = `${task.status} · ${task.mode || 'build'} · ${task.agentId || task.providerId}`;
      const providerId = task.providerId || 'default';
      const providerLabel = state.providers.find((provider) => provider.id === providerId)?.label || providerId;
      const config = document.createElementNS(svgNS, 'text'); config.setAttribute('x', '12'); config.setAttribute('y', '62'); config.setAttribute('class', 'task-node-config'); config.textContent = `${providerLabel} · ${(task.skillNames || []).length} skills · ${task.toolNames == null ? 'all tools' : task.toolNames.length + ' tools'}`;
      const runtime = document.createElementNS(svgNS, 'text'); runtime.setAttribute('x', '12'); runtime.setAttribute('y', '80'); runtime.setAttribute('class', 'task-node-runtime');
      const permissions = [task.edits ? 'edits' : 'read-only', task.commands ? 'commands' : 'no commands'];
      const roleSummary = task.multiAgentRoles?.length ? ` · roles: ${task.multiAgentRoles.join(', ')}` : '';
      runtime.textContent = `${task.executor === 'cli' ? 'CLI' : 'Built-in'} · ${permissions.join(' · ')}${task.multiAgent ? ` · multi-agent${roleSummary}` : ''}${task.verificationCommands?.length ? ` · ${task.verificationCommands.length} checks` : ''}`;
      const details = document.createElementNS(svgNS, 'title');
      details.textContent = `${task.title}
${task.status} · ${task.mode || 'build'} · agent ${task.agentId || 'workspace default'}
Model ${providerLabel} (${providerId}) · skills ${(task.skillNames || []).join(', ') || 'none'} · tools ${task.toolNames == null ? 'all host-available' : task.toolNames.join(', ') || 'none'}
${task.executor === 'cli' ? 'External CLI' : 'Built-in Coding Agent'} · ${permissions.join(' · ')}${task.multiAgent ? ` · multi-agent enabled${roleSummary}` : ''}${task.executor === 'builtin' ? ` · rate-limit resume ${task.resumeOnRateLimit === false ? 'off' : 'on'}` : ''}${task.verificationCommands?.length ? ` · ${task.verificationCommands.length} verification checks` : ''}`;
      group.setAttribute('aria-label', details.textContent.replace(/\n/g, '. ') + '. Activate to edit task.');
      group.append(details, rect, title, meta, config, runtime);
      const input = document.createElementNS(svgNS, 'circle'); input.setAttribute('class', 'task-port task-port-input'); input.setAttribute('cx', '0'); input.setAttribute('cy', '32'); input.setAttribute('r', '7'); input.setAttribute('tabindex', '0'); input.setAttribute('role', 'button'); input.setAttribute('aria-label', `Prerequisite input for ${task.title}. Press Enter after selecting an output task.`); input.onpointerdown = (event) => event.stopPropagation(); input.onpointerup = (event) => { event.stopPropagation(); finishConnection(task.id); }; input.onkeydown = (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); finishConnection(task.id); } };
      const output = document.createElementNS(svgNS, 'circle'); output.setAttribute('class', 'task-port task-port-output'); output.setAttribute('cx', '190'); output.setAttribute('cy', '32'); output.setAttribute('r', '7'); output.setAttribute('tabindex', '0'); output.setAttribute('role', 'button'); output.setAttribute('aria-label', `Dependency output for ${task.title}. Drag or press Enter, then choose a prerequisite input.`); output.onpointerdown = (event) => { event.stopPropagation(); if (task.status === 'running' || state.queueActive) return; connectingFrom = task.id; statusText(`Choose a prerequisite input for “${task.title}”.`); }; output.onpointerup = (event) => event.stopPropagation(); output.onkeydown = (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); connectingFrom = task.id; statusText(`Choose a prerequisite input for “${task.title}”.`); } };
      group.append(input, output); group.setAttribute('transform', `translate(${positions.get(task.id).x},${positions.get(task.id).y})`); group.setAttribute('tabindex', '0'); group.setAttribute('role', 'button'); group.setAttribute('aria-label', details.textContent.replace(/\n/g, '. ') + '. Drag to arrange, or activate to edit task.');
      if ((state.selectedTaskIds || []).includes(task.id)) group.classList.add('selected');
      group.onpointerdown = (event) => {
        if (event.target === input || event.target === output || event.button !== 0 || task.status === 'running' || state.queueActive) return;
        event.preventDefault(); group.setPointerCapture?.(event.pointerId);
        const ids = (state.selectedTaskIds || []).includes(task.id) ? state.selectedTaskIds : [task.id];
        drag = { id: task.id, group, ids, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, origins: new Map(ids.map((id) => [id, { ...positions.get(id) }])), moved: false };
      };
      group.onpointermove = (event) => {
        if (!drag || drag.id !== task.id || drag.pointerId !== event.pointerId) return;
        const box = svg.getBoundingClientRect(), scaleX = width / Math.max(1, box.width), scaleY = height / Math.max(1, box.height);
        drag.dx = Math.round((event.clientX - drag.startX) * scaleX); drag.dy = Math.round((event.clientY - drag.startY) * scaleY);
        if (!dragFrame) dragFrame = requestAnimationFrame(flushDragFrame);
      };
      group.onpointerup = (event) => {
        if (!drag || drag.id !== task.id || drag.pointerId !== event.pointerId) return;
        if (dragFrame) cancelAnimationFrame(dragFrame); flushDragFrame();
        const ended = drag; drag = null;
        if (ended.moved) { const updates = ended.ids.map((id) => { const position = positions.get(id); const item = byId.get(id); item.position = position; return { id, position }; }); suppressClick = task.id; post('saveTaskPositions', { positions: updates }); statusText(updates.length === 1 ? `Moved “${task.title}” on the flow canvas.` : `Moved ${updates.length} selected tasks.`); }
      };
      group.onpointercancel = (event) => { if (!drag || drag.id !== task.id || drag.pointerId !== event.pointerId) return; if (dragFrame) cancelAnimationFrame(dragFrame); dragFrame = 0; const changedIds = [...drag.origins.keys()]; for (const [id, point] of drag.origins) { positions.set(id, point); nodeGroups.get(id)?.setAttribute('transform', `translate(${point.x},${point.y})`); } drag = null; syncEdges(changedIds); };
      group.onclick = (event) => { if (event.target === input || event.target === output) return; if (suppressClick === task.id) { suppressClick = ''; return; } if (event.shiftKey || event.ctrlKey || event.metaKey) { const selected = new Set(state.selectedTaskIds || []); if (selected.has(task.id)) selected.delete(task.id); else selected.add(task.id); state.selectedTaskIds = [...selected]; renderTaskGraph(state.tasks.filter((item) => !item.archived)); updateGraphControls(); return; } state.selectedTaskIds = [task.id]; state.selectedId = task.id; setForm(task); renderSkills(task.skillNames); renderTaskGraph(state.tasks.filter((item) => !item.archived)); updateGraphControls(); };
      group.onkeydown = (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); group.onclick(event); } };
      svg.append(group);
    }
    syncEdges();
    const miniViewport = document.createElementNS(svgNS, 'rect'); miniViewport.setAttribute('class', 'graph-minimap-viewport'); minimap.append(miniViewport); updateMinimapViewport();
    minimap.onclick = (event) => { const box = minimap.getBoundingClientRect(); if (!box.width || !box.height) return; const x = (event.clientX - box.left) / box.width * width, y = (event.clientY - box.top) / box.height * height; host.scrollLeft = Math.max(0, Math.min(host.scrollWidth - host.clientWidth, x * zoom - host.clientWidth / 2)); host.scrollTop = Math.max(0, Math.min(host.scrollHeight - host.clientHeight, y * zoom - host.clientHeight / 2)); };
    minimap.onkeydown = (event) => { const stepX = Math.max(40, host.clientWidth * 0.6), stepY = Math.max(40, host.clientHeight * 0.6); if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); host.scrollLeft += event.key === 'ArrowLeft' ? -stepX : event.key === 'ArrowRight' ? stepX : 0; host.scrollTop += event.key === 'ArrowUp' ? -stepY : event.key === 'ArrowDown' ? stepY : 0; } };
    host.onscroll = updateMinimapViewport;
    if (typeof ResizeObserver === 'function') { state.graphResizeObserver = new ResizeObserver(updateMinimapViewport); state.graphResizeObserver.observe(host); }
    const canvasPoint = (event) => { const box = svg.getBoundingClientRect(); return { x: Math.max(0, Math.min(width, (event.clientX - box.left) * width / Math.max(1, box.width))), y: Math.max(0, Math.min(height, (event.clientY - box.top) * height / Math.max(1, box.height))) }; };
    svg.onpointerdown = (event) => {
      if (event.target !== svg || event.button !== 0) return;
      event.preventDefault(); svg.setPointerCapture?.(event.pointerId);
      let panOrigin = null;
      if (event.shiftKey) {
        const start = canvasPoint(event), rect = document.createElementNS(svgNS, 'rect');
        rect.setAttribute('class', 'graph-selection-marquee'); rect.setAttribute('x', String(start.x)); rect.setAttribute('y', String(start.y)); rect.setAttribute('width', '0'); rect.setAttribute('height', '0'); svg.append(rect);
        marquee = { pointerId: event.pointerId, start, rect, additive: event.ctrlKey || event.metaKey, original: new Set(state.selectedTaskIds || []) };
      } else {
        panOrigin = { x: event.clientX, y: event.clientY, left: host.scrollLeft, top: host.scrollTop };
      }
      svg.onpointermove = (next) => {
        if (next.pointerId !== event.pointerId) return;
        if (marquee?.pointerId === event.pointerId) { const point = canvasPoint(next), x = Math.min(point.x, marquee.start.x), y = Math.min(point.y, marquee.start.y); marquee.rect.setAttribute('x', String(x)); marquee.rect.setAttribute('y', String(y)); marquee.rect.setAttribute('width', String(Math.abs(point.x - marquee.start.x))); marquee.rect.setAttribute('height', String(Math.abs(point.y - marquee.start.y))); }
        else if (panOrigin) { host.scrollLeft = panOrigin.left - (next.clientX - panOrigin.x); host.scrollTop = panOrigin.top - (next.clientY - panOrigin.y); }
      };
      svg.onpointerup = (up) => {
        if (up.pointerId !== event.pointerId) return;
        if (marquee?.pointerId === event.pointerId) {
          const end = canvasPoint(up), box = { left: Math.min(end.x, marquee.start.x), top: Math.min(end.y, marquee.start.y), right: Math.max(end.x, marquee.start.x), bottom: Math.max(end.y, marquee.start.y) };
          const selected = marquee.additive ? new Set(marquee.original) : new Set();
          for (const task of tasks) { const point = positions.get(task.id); if (point.x <= box.right && point.x + 190 >= box.left && point.y <= box.bottom && point.y + 96 >= box.top) selected.add(task.id); }
          marquee.rect.remove(); marquee = null; state.selectedTaskIds = [...selected];
          svg.onpointermove = null; svg.onpointerup = null; svg.onpointercancel = null;
          renderTaskGraph(state.tasks.filter((task) => !task.archived)); updateGraphControls();
        } else { svg.onpointermove = null; svg.onpointerup = null; svg.onpointercancel = null; }
      };
      svg.onpointercancel = (cancel) => { if (cancel.pointerId !== event.pointerId) return; marquee?.rect.remove(); marquee = null; svg.onpointermove = null; svg.onpointerup = null; svg.onpointercancel = null; };
    };
    svg.classList.add('flow-canvas'); host.append(svg); updateGraphControls();
  }
  function updateGraphControls() {
    const count = (state.selectedTaskIds || []).length;
    const busy = state.queueActive || !!state.activeTaskId;
    const label = $('graph-selection-count'); if (label) label.textContent = `${count} selected`;
    for (const id of ['graph-align-left', 'graph-align-top', 'graph-distribute']) { const button = $(id); if (button) button.disabled = busy || count < (id === 'graph-distribute' ? 3 : 2); }
    const duplicate = $('graph-duplicate'); if (duplicate) duplicate.disabled = busy || !count;
    const layout = $('graph-auto-layout'); if (layout) layout.disabled = busy || !state.tasks.some((task) => !task.archived);
  }
  function applyPositions(updates, label) {
    if (!updates.length) return;
    const active = new Map(state.tasks.map((task) => [task.id, task]));
    for (const update of updates) { const task = active.get(update.id); if (task) task.position = update.position; }
    post('saveTaskPositions', { positions: updates });
    renderTaskGraph(state.tasks.filter((task) => !task.archived)); statusText(label);
  }
  function alignSelected(axis) {
    const selected = state.tasks.filter((task) => (state.selectedTaskIds || []).includes(task.id) && !task.archived);
    if (selected.length < 2) return;
    const points = selected.map((task) => task.position || state.graphPositions?.[task.id] || { x: 24, y: 24 });
    const target = Math.min(...points.map((point) => point[axis]));
    const updates = selected.map((task, index) => ({ id: task.id, position: { ...points[index], [axis]: target } }));
    applyPositions(updates, axis === 'x' ? `Aligned ${selected.length} tasks to the left.` : `Aligned ${selected.length} tasks to the top.`);
  }
  function distributeSelected() {
    const selected = state.tasks.filter((task) => (state.selectedTaskIds || []).includes(task.id) && !task.archived).map((task) => ({ task, position: task.position || state.graphPositions?.[task.id] || { x: 24, y: 24 } })).sort((a, b) => a.position.x - b.position.x);
    if (selected.length < 3) return;
    const left = selected[0].position.x, right = selected.at(-1).position.x, step = (right - left) / (selected.length - 1);
    applyPositions(selected.map(({ task, position }, index) => ({ id: task.id, position: { ...position, x: Math.round(left + step * index) } })), `Distributed ${selected.length} tasks horizontally.`);
  }
  function autoLayout() {
    const tasks = state.tasks.filter((task) => !task.archived), byId = new Map(tasks.map((task) => [task.id, task])), layers = new Map(), rows = [];
    const layer = (task, seen = new Set()) => { if (layers.has(task.id)) return layers.get(task.id); if (seen.has(task.id)) return 0; seen.add(task.id); const value = task.dependsOn?.length ? 1 + Math.max(...task.dependsOn.map((id) => layer(byId.get(id) || { id, dependsOn: [] }, seen))) : 0; layers.set(task.id, value); return value; };
    for (const task of tasks) layer(task);
    const updates = tasks.map((task) => { const col = layers.get(task.id), row = rows[col] || 0; rows[col] = row + 1; return { id: task.id, position: { x: 24 + col * 250, y: 24 + row * 104 } }; });
    state.selectedTaskIds = [];
    applyPositions(updates, 'Restored automatic flow layout.');
  }
  function updateGraphZoom(delta) {
    state.graphZoom = Math.max(0.6, Math.min(1.8, Math.round(((state.graphZoom || 1) + delta) * 10) / 10));
    renderTaskGraph(state.tasks.filter((task) => !task.archived));
  }
  function render() {
    $('workspace').textContent = state.workspace ? 'Workspace · ' + state.workspace : 'Choose an open workspace folder to manage tasks.';
    const picker=$('workspace-picker'),wrap=$('workspace-picker-wrap');picker.replaceChildren();for(const item of state.workspaces||[]){const entry=document.createElement('option');entry.value=item.root;entry.textContent=item.name;picker.append(entry);}picker.value=state.workspaceRoot||'';wrap.hidden=(state.workspaces||[]).length<2;
    $('runtime-note').textContent = state.hasWorkspace
      ? 'Built-in Coding Agent · schedules still require normal run approval. Worktrees support isolated task files. Opt-in parallel CLI batches run at most eight tasks in clean, distinct prepared worktrees; a worktree is not an OS sandbox.'
      : 'Open a workspace folder to create a task. This view never starts an agent by itself.';
    $('new-task').disabled = !state.hasWorkspace || state.tasks.length >= 100;
    $('editor-title').textContent = state.selectedId ? 'Task configuration' : 'Task configuration';
    fillChoices();
    const current = state.tasks.find((task) => task.id === state.selectedId);
    const selected = (state.selectedTaskIds || []).map((id) => state.tasks.find((task) => task.id === id)).filter((task) => task && !task.archived);
    const builtInOnly = selected.length >= 2 && selected.every((task) => task.executor !== 'cli' && task.status !== 'running');
    const editableSelection = selected.length >= 2 && selected.every((task) => task.status !== 'running');
    $('graph-agent').value = selected[0]?.agentId || '';
    $('graph-provider').value = selected[0]?.providerId || 'default';
    for (const option of $('graph-skills').options) option.selected = (selected[0]?.skillNames || []).includes(option.value);
    for (const option of $('graph-tools').options) option.selected = (selected[0]?.toolNames || []).includes(option.value);
    $('graph-apply-model').disabled = !editableSelection || state.queueActive;
    $('graph-apply-skills').disabled = !builtInOnly || state.queueActive;
    $('graph-apply-tools').disabled = !builtInOnly || state.queueActive || !state.toolChoices.length;
    renderSkills(current?.skillNames || []);
    const deps = $('dependencies'); deps.replaceChildren(); for (const item of state.tasks) if (item.id !== current?.id && !item.archived) { const opt = document.createElement('option'); opt.value = item.id; opt.textContent = `${item.title} · ${item.status}`; deps.append(opt); }
    renderToolChoices();
    setForm(current);
    renderTasks();
    renderFleet();
    if (state.loadError) statusText(state.loadError, true);
    else if (!state.hasWorkspace) statusText('No workspace is open.');
    else statusText(state.queueActive ? state.parallelCli ? 'Queue is active; approved CLI batches use up to eight distinct worktrees.' : 'Queue is running sequentially.' : 'Changes save locally to VS Code workspace state.');
  }
  function applySelectedConfiguration(patch) {
    const ids = [...new Set(state.selectedTaskIds || [])];
    if (ids.length < 2) { statusText('Select at least two tasks on the graph.', true); return; }
    post('applyTaskConfiguration', { ids, patch });
    statusText(`Applying configuration to ${ids.length} tasks…`);
  }
  function renderFleet() {
    const entries = Array.isArray(state.fleet) ? state.fleet : [];
    const groups = {
      all: entries,
      attention: entries.filter((item) => ['interrupted', 'failed', 'paused'].includes(item.status)),
      review: entries.filter((item) => item.status === 'completed'),
      running: entries.filter((item) => item.status === 'running'),
      idle: entries.filter((item) => ['draft', 'queued', 'scheduled', 'cancelled'].includes(item.status)),
    };
    document.querySelectorAll('[data-fleet-filter]').forEach((button) => {
      const key = button.dataset.fleetFilter;
      const label = { all: 'All', attention: 'Needs you', review: 'Ready to review', running: 'Running', idle: 'Idle' }[key];
      button.textContent = `${label} · ${groups[key]?.length || 0}`;
      button.setAttribute('aria-pressed', String(state.fleetFilter === key));
    });
    const host = $('fleet-tasks'); host.replaceChildren();
    const filtered = groups[state.fleetFilter] || groups.all;
    $('fleet-summary').textContent = `${entries.length} tasks across ${new Set(entries.map((item) => item.workspaceRoot)).size} open projects${state.fleetOmitted ? ` · ${state.fleetOmitted} tasks omitted by the 500-task view limit` : ''}${state.fleetWorkspacesOmitted ? ` · ${state.fleetWorkspacesOmitted} projects beyond the 50-project scan limit` : ''}${state.fleetUnavailable?.length ? ` · ${state.fleetUnavailable.length} project boards could not be read` : ''}.`;
    if (!filtered.length) {
      const empty = document.createElement('p'); empty.className = 'empty';
      empty.textContent = entries.length ? 'No tasks match this Fleet filter.' : 'No tasks are saved in the open projects yet.';
      host.append(empty); return;
    }
    for (const task of filtered.slice(0, 100)) {
      const card = document.createElement('article'); card.className = 'fleet-card'; card.setAttribute('role', 'listitem');
      card.dataset.status = task.status;
      const info = document.createElement('div'); info.className = 'fleet-info';
      const title = document.createElement('strong'); title.textContent = task.title;
      const meta = document.createElement('small'); meta.textContent = `${task.workspace} · ${task.status}${task.hasSession ? ' · saved session' : ''}`;
      info.append(title, meta);
      if (task.lastMessage) { const note = document.createElement('small'); note.className = 'fleet-note'; note.textContent = task.lastMessage; info.append(note); }
      if (task.pendingQuestion) { const question = document.createElement('p'); question.className = 'task-question'; question.textContent = 'Agent asks: ' + task.pendingQuestion; info.append(question); }
      const open = document.createElement('button'); open.type = 'button'; open.textContent = 'Open task'; open.setAttribute('aria-label', `Open ${task.title} in ${task.workspace}`);
      open.onclick = () => post('openFleetTask', { id: task.id, workspaceRoot: task.workspaceRoot });
      card.append(info);
      if (task.pendingQuestion && task.status === 'paused') { const answer = document.createElement('button'); answer.type = 'button'; answer.textContent = 'Answer'; answer.setAttribute('aria-label', `Answer ${task.title} in ${task.workspace}`); answer.onclick = () => post('answerFleetTask', { id: task.id, workspaceRoot: task.workspaceRoot }); card.append(answer); }
      card.append(open); host.append(card);
    }
    if (filtered.length > 100) { const note = document.createElement('p'); note.className = 'hint'; note.textContent = `Showing the 100 most recently updated of ${filtered.length} matching tasks.`; host.append(note); }
  }
  function renderDiffReview(entries) {
    const host = $('diff-files'); host.replaceChildren(); $('diff-review').hidden = false;
    let count = 0;
    for (const entry of entries || []) for (const file of entry.files || []) for (const hunk of file.hunks || []) {
      count++;
      const card = document.createElement('article'); card.className = 'diff-hunk';
      const label = document.createElement('label'); label.className = 'diff-hunk-select';
      const input = document.createElement('input'); input.type = 'checkbox'; input.dataset.hunkId = hunk.id;
      const title = document.createElement('span'); title.textContent = `${entry.taskTitle} · ${file.path} · ${hunk.header}`;
      label.append(input, title); card.append(label);
      const pre = document.createElement('pre'); pre.textContent = hunk.lines.join('\n'); card.append(pre); host.append(card);
    }
    if (!count) { const empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'No task worktree changes are ready to review.'; host.append(empty); }
    $('adopt-hunks').disabled = count === 0;
  }
  function renderTaskFiles(data) {
    const host = $('task-file-list'); host.replaceChildren(); $('task-files-title').textContent = 'Task files · ' + String(data.title || data.id || 'worktree'); $('task-files').hidden = false;
    for (const file of data.files || []) {
      const row = document.createElement('div'); row.className = 'task-file-row'; row.setAttribute('role', 'listitem');
      const open = document.createElement('button'); open.type = 'button'; open.textContent = file.path; open.title = 'Open read-only task worktree file in VS Code'; open.onclick = () => post('openTaskFile', { id: data.id, path: file.path });
      const size = document.createElement('small'); size.textContent = Number(file.size || 0).toLocaleString() + ' bytes'; row.append(open, size); host.append(row);
    }
    if (!data.files?.length) { const empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'No tracked or non-ignored regular files were found in this worktree.'; host.append(empty); }
    if (data.truncated) { const note = document.createElement('p'); note.className = 'hint'; note.textContent = 'File listing is truncated by the task file or scan limit.'; host.append(note); }
  }
  const outputBuffers = new Map(), outputPanelOpen = new Map(), pendingOutputIds = new Set();
  let outputFrame = 0;
  function boundedOutputTail(value, limit) {
    const text = String(value); let start = Math.max(0, text.length - limit);
    if (start > 0 && /[\uD800-\uDBFF]/.test(text[start - 1]) && /[\uDC00-\uDFFF]/.test(text[start])) start++;
    return text.slice(start);
  }
  function renderTaskOutput(card, taskId, openOnCreate = false) {
    let text = outputBuffers.get(taskId);
    if (!text) {
      text = state.tasks.find((task) => task.id === taskId)?.outputTail || '';
      if (text) outputBuffers.set(taskId, text);
    }
    if (!text) return null;
    let panel = card.querySelector('.task-live-output');
    if (!panel) {
      panel = document.createElement('details'); panel.className = 'task-live-output'; panel.dataset.taskOutput = taskId;
      const summary = document.createElement('summary'); summary.textContent = 'Recent CLI output · saved with task';
      const pre = document.createElement('pre'); pre.className = 'task-live-output-text';
      panel.append(summary, pre);
      panel.open = outputPanelOpen.has(taskId) ? outputPanelOpen.get(taskId) : openOnCreate;
      summary.addEventListener('click', () => setTimeout(() => outputPanelOpen.set(taskId, panel.open), 0));
      card.append(panel);
    }
    const summary = panel.querySelector('summary'), pre = panel.querySelector('pre');
    summary.textContent = `Recent CLI output · ${text.length.toLocaleString()} character tail · saved with task`;
    pre.textContent = text;
    return { panel, pre };
  }
  function flushTaskOutput() {
    outputFrame = 0;
    let updated = '';
    for (const taskId of pendingOutputIds) {
      const card = [...$('tasks').querySelectorAll('.task-card')].find((item) => item.dataset.taskId === taskId);
      if (!card) continue;
      const output = renderTaskOutput(card, taskId, true);
      if (output?.panel && !outputPanelOpen.has(taskId)) output.panel.open = true;
      if (output?.panel.open) output.pre.scrollTop = output.pre.scrollHeight;
      updated = taskId;
    }
    pendingOutputIds.clear();
    const tail = outputBuffers.get(updated);
    if (updated && tail) statusText(`[${updated}] CLI output received · ${tail.length.toLocaleString()} character tail`);
  }
  function scheduleTaskOutput(taskId) {
    pendingOutputIds.add(taskId);
    if (!outputFrame) outputFrame = requestAnimationFrame(flushTaskOutput);
  }
  $('new-task').onclick = () => post('newTask');
  $('executor').onchange = () => { document.querySelectorAll('.cli-config').forEach((item) => { item.hidden = $('executor').value !== 'cli'; }); $('resume-on-rate-limit').disabled = $('executor').value === 'cli'; syncModeControls(); };
  $('mode').onchange = syncModeControls;
  $('refresh').onclick = () => post('refresh');
  $('fleet-filters').onclick = (event) => {
    const button = event.target.closest('[data-fleet-filter]'); if (!button) return;
    state.fleetFilter = button.dataset.fleetFilter; renderFleet();
  };
  $('review-diffs').onclick = () => post('reviewTaskDiffs');
  $('close-task-files').onclick = () => { $('task-files').hidden = true; $('task-file-list').replaceChildren(); };
  $('close-diff-review').onclick = () => { $('diff-review').hidden = true; $('diff-files').replaceChildren(); };
  $('select-all-hunks').onclick = () => $('diff-files').querySelectorAll('input[type=checkbox]').forEach((input) => { input.checked = true; });
  $('clear-hunks').onclick = () => $('diff-files').querySelectorAll('input[type=checkbox]').forEach((input) => { input.checked = false; });
  $('adopt-hunks').onclick = () => { const selection = [...$('diff-files').querySelectorAll('input[type=checkbox]:checked')].map((input) => input.dataset.hunkId); if (selection.length) post('adoptDiffHunks', { selection }); };
  $('diff-files').addEventListener('change', (event) => { if (event.target.matches('input[type=checkbox]')) $('adopt-hunks').disabled = !$('diff-files').querySelector('input[type=checkbox]:checked'); });
  $('import-flow').onclick = () => post('importFlowBoard');
  $('export-flow').onclick = () => post('exportFlowBoard');
  $('import-muxix').onclick = () => post('importMuxixBoard');
  $('export-muxix').onclick = () => post('exportMuxixBoard');
  $('open-chat').onclick = () => post('openChat');
  $('export-trail').onclick = () => post('exportTrail');
  $('workspace-picker').onchange = () => post('selectWorkspace', { root: $('workspace-picker').value });
  $('discover-task-tools').onclick = () => { $('tool-discovery-status').textContent = 'Inspecting the local native tool catalog…'; post('discoverTools'); };
  $('graph-zoom-in').onclick = () => updateGraphZoom(0.2);
  $('graph-zoom-out').onclick = () => updateGraphZoom(-0.2);
  $('graph-fit').onclick = () => { state.graphZoom = 1; $('task-graph').scrollTo?.({ left: 0, top: 0 }); renderTaskGraph(state.tasks.filter((task) => !task.archived)); };
  $('graph-align-left').onclick = () => alignSelected('x');
  $('graph-align-top').onclick = () => alignSelected('y');
  $('graph-distribute').onclick = distributeSelected;
  $('graph-duplicate').onclick = () => { if (state.selectedTaskIds?.length) post('duplicateTasks', { ids: state.selectedTaskIds }); };
  $('graph-auto-layout').onclick = autoLayout;
  $('graph-apply-model').onclick = () => applySelectedConfiguration({ agentId: $('graph-agent').value, providerId: $('graph-provider').value || 'default' });
  $('graph-apply-skills').onclick = () => applySelectedConfiguration({ skillNames: [...$('graph-skills').selectedOptions].map((item) => item.value) });
  $('graph-apply-tools').onclick = () => applySelectedConfiguration({ toolNames: [...$('graph-tools').selectedOptions].map((item) => item.value) });
  $('save-task').onclick = () => { try { post('saveTask', { task: readForm() }); statusText('Draft saved locally.'); } catch (error) { statusText(error.message, true); } };
  $('queue-task').onclick = () => { try { post('saveAndQueueTask', { task: readForm() }); } catch (error) { statusText(error.message, true); } };
  $('schedule-task').onclick = () => { try { post('saveAndScheduleTask', { task: readForm(), scheduledAt: $('schedule-at').value }); } catch (error) { statusText(error.message, true); } };
  $('run-task').onclick = () => { try { post('saveAndRunTask', { task: readForm() }); } catch (error) { statusText(error.message, true); } };
  $('parallel-cli').onchange = () => { state.parallelCli = $('parallel-cli').checked; };
  $('run-queue').onclick = () => post('runQueue', { parallelCli: $('parallel-cli').checked });
  $('stop-queue').onclick = () => post('stopQueue');
  $('pauseTask').onclick = () => post('pauseTask');
  $('stopTask').onclick = () => post('stopTask');
  window.addEventListener('message', ({ data }) => {
    if (!data || typeof data !== 'object') return;
    if (data.kind === 'multiplexerState') {
      const previousWorkspaceRoot = state.workspaceRoot;
      Object.assign(state, data); state.tasks = Array.isArray(data.tasks) ? data.tasks : [];
      if (previousWorkspaceRoot && state.workspaceRoot && previousWorkspaceRoot !== state.workspaceRoot) { outputBuffers.clear(); outputPanelOpen.clear(); pendingOutputIds.clear(); }
      for (const task of state.tasks) if (task.outputTail) outputBuffers.set(task.id, boundedOutputTail(task.outputTail, 12000));
      const taskIds = new Set(state.tasks.map((task) => task.id));
      for (const id of outputBuffers.keys()) if (!taskIds.has(id)) { outputBuffers.delete(id); outputPanelOpen.delete(id); pendingOutputIds.delete(id); }
      state.selectedTaskIds = (state.selectedTaskIds || []).filter((id) => state.tasks.some((task) => task.id === id && !task.archived));
      if (!state.selectedId || !state.tasks.some((task) => task.id === state.selectedId)) state.selectedId = state.tasks[0]?.id || '';
      render(); return;
    }
    if (data.kind === 'toolChoices') { state.toolChoices = Array.isArray(data.tools) ? data.tools : []; renderToolChoices(true); return; }
    if (data.kind === 'state') { state.running = !!data.running; state.preparing = !!data.preparing; state.pauseRequested = !!data.pauseRequested; renderTasks(); return; }
    if (data.kind === 'editTask' && data.task) { state.selectedId = data.task.id; render(); setForm(data.task); $('title').focus(); return; }
    if (data.kind === 'selectTasks' && Array.isArray(data.ids)) { state.selectedTaskIds = data.ids.filter((id) => typeof id === 'string'); state.selectedId = state.selectedTaskIds[0] || ''; render(); const task = state.tasks.find((item) => item.id === state.selectedId); if (task) setForm(task); return; }
    if (data.kind === 'diffReview') { renderDiffReview(data.entries); return; }
    if (data.kind === 'taskFiles') { renderTaskFiles(data); return; }
    if (data.kind === 'taskProgress' && data.task) { const i = state.tasks.findIndex((task) => task.id === data.task.id); if (i >= 0) state.tasks[i] = data.task; if (data.task.outputTail) outputBuffers.set(data.task.id, boundedOutputTail(data.task.outputTail, 12000)); renderTasks(); return; }
    if (data.kind === 'fleetProgress' && data.item) { const i = state.fleet.findIndex((item) => item.id === data.item.id && item.workspaceRoot === data.item.workspaceRoot); if (i >= 0) state.fleet[i] = { ...state.fleet[i], ...data.item }; else state.fleet.push(data.item); state.fleet.sort((a, b) => ({ interrupted: 0, failed: 1, paused: 2, completed: 3, running: 4, queued: 5, scheduled: 6, draft: 7, cancelled: 8 }[a.status] ?? 9) - ({ interrupted: 0, failed: 1, paused: 2, completed: 3, running: 4, queued: 5, scheduled: 6, draft: 7, cancelled: 8 }[b.status] ?? 9) || b.updatedAt - a.updatedAt); state.fleet = state.fleet.slice(0, 500); renderFleet(); return; }
    if (data.kind === 'agentEvent') { statusText((data.event?.kind || 'Agent') + (data.event?.text ? ' · ' + data.event.text : '')); return; }
    if (data.kind === 'cliOutput') {
      const text = boundedOutputTail(data.event?.text || '', 16000);
      const buffer = typeof data.outputTail === 'string' ? boundedOutputTail(data.outputTail, 12000) : boundedOutputTail((outputBuffers.get(data.id) || '') + text, 12000);
      outputBuffers.set(data.id, buffer);
      const task = state.tasks.find((item) => item.id === data.id); if (task) task.outputTail = buffer;
      scheduleTaskOutput(data.id);
      return;
    }
    if (data.kind === 'error') { statusText(data.text || 'Multiplexer operation failed.', true); return; }
    if (data.kind === 'status') statusText(data.text || '');
  });
  window.addEventListener('keydown', (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'enter' && !$('run-task').disabled) { event.preventDefault(); $('run-task').click(); } });
  post('ready');
})();
