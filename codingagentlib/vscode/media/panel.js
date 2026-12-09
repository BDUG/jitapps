(() => {
 'use strict';
 const api=acquireVsCodeApi(),$=id=>document.getElementById(id);
 let running=false,preparing=false,sessionLoading=false,session='',conversationTaskId='',count=0,resolutionSuggestionSerial=0,maxInputCharacters=64000,workspaceKey='',pendingGoal=null,permsInitialized=false,slashCommands=[],mentionSuggestions=[],menuItems=[],menuIndex=0,menuToken=null,browserCatalog=null,browserTab='memory',editingResourceKey=null,skillSeed=null,browserEditorDraft=null,workflowOrigin=null,visualWorkflow={id:'visual-workflow',name:'automatiX Agent Workflow',nodes:[]},selectedWfNodeId=null,maConfig={enabled:false,maxConcurrency:3,roles:[]},sessionItems=[],sessionsRequested=false,conversationTasks=[],followupSuggestions=[],followupIndex=-1,followupRequestId='',followupRequestSession='',followupSuggestionsSession='',followupSuggestionMessage='',followupPreview=false,followupAccepted=false,followupIdlePending=false,followupSessionEligible=false,followupOriginalDraft='';
 const saved=api.getState?.()||{},drafts=saved.drafts&&typeof saved.drafts==='object'&&!Array.isArray(saved.drafts)?saved.drafts:{};
 if($('sessions-filter')){$('sessions-filter').placeholder='Search goals, status, questions, outcomes or ID…';$('sessions-filter').setAttribute('aria-label','Search saved session goals, status, pending questions, outcomes or IDs');}
 const modeExplanation=document.createElement('span');modeExplanation.id='mode-explanation';modeExplanation.className='mode-explanation';modeExplanation.setAttribute('role','status');modeExplanation.setAttribute('aria-live','polite');modeExplanation.hidden=true;$('execution-controls')?.append(modeExplanation);
 let drawerReturnFocus=null,outputInspectorReturnFocus=null,outputInspectorFocusId='',pendingSessionFocusId='',pendingConversationNavFocusId='',pendingBrowserSave=null,pendingMultiAgentSave=null,pendingSnapshotCreate=false,pendingResourceToggle=null;
 const drawerFocusTargets={'sessions-drawer':'#sessions-filter','snapshots-drawer':'#create-snapshot','browser-drawer':'#browser-filter','workflow-drawer':'#wf-name','reviewer-drawer':'#run-review-btn','multi-agent-drawer':'#ma-add-btn'};
 const focusDrawer=id=>setTimeout(()=>$(drawerFocusTargets[id])?.focus?.(),0);
 const seenDrafts=new Set(Array.isArray(saved.seenDrafts)?saved.seenDrafts:[]);

 function post(command,extra={}){api.postMessage({command,...extra});}
 function beginBrowserSave(form,button,validation,command,payload){if(pendingBrowserSave)return false;pendingBrowserSave={form,button,validation,buttonText:button.textContent,controls:[...form.querySelectorAll('input,textarea,select,button')].map(control=>[control,control.disabled])};for(const [control]of pendingBrowserSave.controls)control.disabled=true;button.textContent='Saving…';button.setAttribute('aria-busy','true');validation.textContent='Saving…';validation.classList?.remove('is-error');post(command,payload);return true;}
 function settleBrowserSave(errorText=''){if(!pendingBrowserSave)return;const pending=pendingBrowserSave;pendingBrowserSave=null;if(!errorText)return;for(const [control,disabled]of pending.controls)if(control.isConnected)control.disabled=disabled;if(pending.button.isConnected){pending.button.textContent=pending.buttonText;pending.button.removeAttribute('aria-busy');}pending.validation.textContent=errorText;pending.validation.classList?.add('is-error');pending.validation.tabIndex=-1;pending.validation.focus({preventScroll:true});}
 function settleMultiAgentSave(errorText=''){if(!pendingMultiAgentSave)return;const pending=pendingMultiAgentSave;pendingMultiAgentSave=null;if(errorText){for(const [control,disabled]of pending.controls)if(control.isConnected)control.disabled=disabled;if(pending.button.isConnected){pending.button.textContent=pending.buttonText;pending.button.removeAttribute('aria-busy');}const status=$('ma-save-status');if(status){status.hidden=false;status.textContent=errorText;status.classList.add('is-error');status.tabIndex=-1;status.focus({preventScroll:true});}return;}pending.drawer.hidden=true;$('multi-agent-btn')?.focus?.({preventScroll:true});}
 function settleSnapshotCreate(){if(!pendingSnapshotCreate)return;pendingSnapshotCreate=false;const button=$('create-snapshot');if(button){button.textContent=button.dataset.originalText||'+ New snapshot';delete button.dataset.originalText;button.removeAttribute('aria-busy');button.disabled=running||preparing;}}
 function settleResourceToggle(){if(!pendingResourceToggle)return;const list=$('browser-list'),restoreFocus=!!list?.contains(document.activeElement),key=document.activeElement?.dataset?.resourceToggleKey||pendingResourceToggle.key;pendingResourceToggle=null;renderBrowser();if(restoreFocus){const target=[...document.querySelectorAll('[data-resource-toggle]')].find(button=>button.dataset.resourceToggleKey===key);(target||$('browser-filter'))?.focus({preventScroll:true});}}
 function setLocalStatusError(message){const status=$('status');if(!status)return;status.textContent=message;status.dataset.localErrorText=message;delete status.dataset.failureText;status.classList?.remove('is-actionable');status.classList?.add('has-error');}
 function updateInputCount(){const goal=$('goal'),count=goal?.value?.length||0,label=$('input-character-count');if(!label)return;const overLimit=count>maxInputCharacters,wasOver=label.dataset.overLimit==='true';label.textContent=`${count.toLocaleString()} / ${maxInputCharacters.toLocaleString()} characters`;label.dataset.nearLimit=String(!overLimit&&count>=maxInputCharacters*.9);label.dataset.overLimit=String(overLimit);if(overLimit){goal?.setAttribute('aria-invalid','true');goal?.setAttribute('aria-errormessage','status');}else{goal?.removeAttribute('aria-invalid');goal?.removeAttribute('aria-errormessage');}const status=$('status'),limitMessage=`Task prompt exceeds the ${maxInputCharacters.toLocaleString()} character limit. Shorten it before sending.`;if(overLimit&&status&&(!wasOver||status.textContent.startsWith('Task prompt exceeds the '))&&status.textContent!==limitMessage)setLocalStatusError(limitMessage);else if(!overLimit&&wasOver&&status?.textContent?.startsWith('Task prompt exceeds the ')){status.textContent='Ready';delete status.dataset.localErrorText;delete status.dataset.failureText;status.classList?.remove('has-error','is-actionable');}}
 function syncComposerActions(sessionStatus){const show={pause:running,stop:running,resume:!!session&&sessionStatus!=='complete'&&!running&&!preparing&&!sessionLoading};for(const [id,visible]of Object.entries(show)){const button=$(id);if(!button)continue;if(!visible&&document.activeElement===button)$('goal')?.focus?.({preventScroll:true});button.hidden=!visible;}}
 syncComposerActions();
 updateInputCount();
 function conversationNavigationItems(){return conversationTasks.length>1?conversationTasks:sessionItems;}
 function updateConversationControls(){const items=conversationNavigationItems(),taskMode=conversationTasks.length>1&&conversationTasks.some(item=>item.taskId===conversationTaskId),index=taskMode?items.findIndex(item=>item.taskId===conversationTaskId):items.findIndex(item=>item.id===session),prev=$('conversation-prev'),next=$('conversation-next'),kind=taskMode?'task conversation':'saved conversation',position=index>=0?`${index+1} of ${items.length}`:'no current selection';for(const [button,direction]of [[prev,'Previous'],[next,'Next']])if(button){button.disabled=sessionLoading||(direction==='Previous'?index<=0:index<0||index>=items.length-1);button.setAttribute('aria-label',`${direction} ${kind} · ${position}`);button.title=`${direction} ${kind} · ${position}`;}if(!sessionLoading&&pendingConversationNavFocusId){const same=$(pendingConversationNavFocusId),other=$(pendingConversationNavFocusId==='conversation-prev'?'conversation-next':'conversation-prev'),target=same&&!same.disabled?same:other&&!other.disabled?other:null;target?.focus?.({preventScroll:true});pendingConversationNavFocusId='';}}
 function navigateConversation(delta,focusId){const items=conversationNavigationItems(),taskMode=conversationTasks.length>1&&conversationTasks.some(item=>item.taskId===conversationTaskId),index=taskMode?items.findIndex(item=>item.taskId===conversationTaskId):items.findIndex(item=>item.id===session),target=items[index+delta];if(!target||sessionLoading||!confirmBrowserDrawerExit())return false;pendingConversationNavFocusId=focusId;if(taskMode)post('openTaskConversation',{taskId:target.taskId});else post('selectSession',{id:target.id});return true;}
 function renderFollowupSuggestions(){
  const list=$('followup-suggestions');if(!list)return;list.replaceChildren();
  if(!followupSuggestions.length){
   list.hidden=!followupSessionEligible;
   if(followupSessionEligible){
    const button=document.createElement('button');button.type='button';button.className='followup-option followup-recover';button.textContent=followupRequestId?'Suggesting next steps…':'Suggest next steps';button.title='Send this completed session and available local repository facts to the selected provider for draft suggestions. Nothing will run.';button.disabled=!!followupRequestId||running||preparing||sessionLoading;button.onclick=()=>{followupSuggestionMessage='';followupIdlePending=true;requestFollowupsWhenReady();renderFollowupSuggestions();};list.append(button);
    if(followupSuggestionMessage){const feedback=document.createElement('span');feedback.className='followup-suggestion-feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.textContent=followupSuggestionMessage;list.append(feedback);}
   }
   return;
  }
  list.hidden=false;list.setAttribute('aria-label',`${followupSuggestions.length} suggested next prompts. Focus the composer and press Tab to preview them. Tab after the last suggestion moves to composer actions; Shift+Tab moves backward.`);
  followupSuggestions.forEach((suggestion,index)=>{const button=document.createElement('button');button.type='button';button.className='followup-option';button.setAttribute('aria-pressed',String(followupPreview&&index===followupIndex));button.setAttribute('aria-label',`Suggested next prompt ${index+1} of ${followupSuggestions.length}: ${suggestion}`);button.title=suggestion;const text=document.createElement('span');text.className='followup-option-text';text.textContent=suggestion.length>112?suggestion.slice(0,111)+'…':suggestion;const key=document.createElement('kbd');key.textContent='Tab';button.append(text,key);button.onclick=()=>showFollowup(index);list.append(button);});
 }
 function showFollowup(index,{select=true}={}){if(!followupSuggestions.length)return;const goal=$('goal'),nextIndex=(index+followupSuggestions.length)%followupSuggestions.length,suggestion=followupSuggestions[nextIndex];if(suggestion.length>maxInputCharacters){setLocalStatusError(`Suggested prompt exceeds the ${maxInputCharacters.toLocaleString()} character limit.`);return;}if(!followupPreview)followupOriginalDraft=goal.value;followupIndex=nextIndex;goal.value=suggestion;followupPreview=true;followupAccepted=false;updateInputCount();$('status').textContent=`Previewing suggested prompt ${nextIndex+1} of ${followupSuggestions.length}. Press Enter to accept, or Ctrl/Cmd+Z to restore your previous draft.`;$('status').classList?.remove('has-error','is-actionable');goal.focus();if(select)goal.setSelectionRange?.(0,goal.value.length);renderFollowupSuggestions();}
 function clearFollowups(){followupPreview=false;followupAccepted=false;followupIdlePending=false;followupSessionEligible=false;followupRequestId='';followupRequestSession='';followupSuggestionsSession='';followupSuggestionMessage='';followupSuggestions=[];followupIndex=-1;followupOriginalDraft='';$('followup-preview')?.remove?.();renderFollowupSuggestions();}
 function requestFollowupsWhenReady(){if(!followupIdlePending||!session||running||preparing||sessionLoading||count<=1||followupSuggestions.length||followupRequestId)return;followupIdlePending=false;followupRequestId='followup-'+Date.now();followupRequestSession=session;post('suggestFollowups',{id:followupRequestId});}
 function saveDraft(){updateInputCount();if(!workspaceKey)return;drafts[workspaceKey]=$('goal').value;api.setState?.({drafts,seenDrafts:[...seenDrafts]});post('saveDraft',{workspaceKey,text:$('goal').value});}

 function hideMenu(){menuItems=[];menuIndex=0;menuToken=null;const m=$('composer-menu'),goal=$('goal');if(m){m.hidden=true;m.replaceChildren();}goal?.setAttribute('aria-expanded','false');goal?.removeAttribute('aria-activedescendant');}
 function applyMenuItem(item){if(!item||!menuToken)return;const g=$('goal'),v=g.value,next=v.slice(0,menuToken.start)+item.insert+v.slice(menuToken.end);if(next.length>maxInputCharacters){setLocalStatusError(`Suggestion exceeds the ${maxInputCharacters.toLocaleString()} character limit.`);return;}g.value=next;const pos=menuToken.start+item.insert.length;g.setSelectionRange?.(pos,pos);saveDraft();hideMenu();g.focus();}
 function renderMenu(){const m=$('composer-menu'),goal=$('goal');if(!m)return;if(!menuItems.length){hideMenu();return;}m.replaceChildren();menuItems.forEach((item,idx)=>{const option=document.createElement('div');option.id='composer-option-'+idx;option.setAttribute('role','option');option.setAttribute('aria-selected',String(idx===menuIndex));const lbl=document.createElement('span');lbl.textContent=item.label;const desc=document.createElement('span');desc.className='menu-desc';desc.textContent=item.description||'';option.append(lbl,desc);option.onclick=()=>applyMenuItem(item);m.append(option);});m.hidden=false;goal.setAttribute('aria-expanded','true');goal.setAttribute('aria-activedescendant','composer-option-'+menuIndex);m.querySelector(`#composer-option-${menuIndex}`)?.scrollIntoView?.({block:'nearest'});}
 function updateMenu(){const g=$('goal'),pos=g.selectionStart??g.value.length,before=g.value.slice(0,pos);const slash=/^\/([a-z0-9_-]*)$/i.exec(before);if(slash){const q=slash[1].toLowerCase();menuToken={start:0,end:pos};menuItems=slashCommands.filter(c=>c.name.startsWith(q)).map(c=>({label:'/'+c.name,description:c.description,insert:'/'+c.name+' '}));menuIndex=0;renderMenu();return;}const at=/(?:^|\s)(@[a-z0-9_./:-]*)$/i.exec(before);if(at){const q=at[1].toLowerCase(),start=pos-at[1].length;menuToken={start,end:pos};menuItems=mentionSuggestions.filter(m=>m.token.toLowerCase().includes(q)).slice(0,12).map(m=>({label:m.token,description:m.description,insert:m.token+(m.token.endsWith(':')?'':' ')}));menuIndex=0;renderMenu();return;}hideMenu();}

 function add(kind,text,{resolve=false}={}){
  const chat=$('chat'),follow=kind==='user'||chat.scrollHeight-chat.scrollTop-chat.clientHeight<48;
  const card=document.createElement('article');card.className=kind;
  if(kind==='user'||kind==='plan')card.dataset.taskGroup='1';
  const title=document.createElement('strong');
  title.textContent={user:'You',plan:'Plan',result:'Observation',error:'Error',status:'Status',info:'Info'}[kind]||kind;
  card.setAttribute('aria-label',`${title.textContent} message`);
  const body=document.createElement('pre');body.textContent=text;
  const copy=document.createElement('button'),copyLabel=kind==='user'?'your prompt':({plan:'plan',result:'observation',error:'error',status:'status',info:'information'}[kind]||`${kind} message`);copy.type='button';copy.className='copy-btn';copy.textContent='Copy';copy.title=`Copy ${copyLabel}`;copy.setAttribute('aria-label',`Copy ${copyLabel}`);
  copy.onclick=async e=>{e?.stopPropagation?.();try{if(navigator?.clipboard?.writeText)await navigator.clipboard.writeText(text);else post('copyText',{text});}catch{post('copyText',{text});}copy.textContent='Copied';copy.title=`Copied ${copyLabel}`;copy.setAttribute('aria-label',`Copied ${copyLabel}`);setTimeout(()=>{copy.textContent='Copy';copy.title=`Copy ${copyLabel}`;copy.setAttribute('aria-label',`Copy ${copyLabel}`);},1200);};
  card.append(title,copy,body);
  const threadMatches=String(text||'').match(/(?:thread|agent):\/\/([a-zA-Z0-9_-]+)/g);
  if(threadMatches?.length){
   const links=document.createElement('div');links.className='quick-replies';
   for(const raw of [...new Set(threadMatches)].slice(0,5)){
    const sid=raw.replace(/^(?:thread|agent):\/\//,'');
    const btn=document.createElement('button');btn.type='button';btn.className='mini-btn';btn.textContent='Open thread '+sid;
    btn.onclick=e=>{e?.stopPropagation?.();if(confirmBrowserDrawerExit())post('openThread',{sessionId:sid});};
    links.append(btn);
   }
   card.append(links);
  }
  if(kind==='error'&&resolve){const action=document.createElement('button'),summary=String(text||'').replace(/\s+/gu,' ').trim().slice(0,100);action.type='button';action.className='mini-btn resolve-failure';action.textContent='Resolve failure';action.setAttribute('aria-label',summary?`Resolve failure: ${summary}`:'Resolve failure');action.setAttribute('aria-description','Opens recovery choices in VS Code.');action.title='Use this failure as context for the next recovery attempt.';action.onclick=()=>post('resolveFailure',{text});card.append(action);}
  chat.append(card);updateEmptyState();
  if(++count>250){chat.firstElementChild?.remove();count--;}
  if(follow)chat.scrollTop=chat.scrollHeight;
  updateLatestButton();
  return card;
 }

 function updateLatestButton(){const chat=$('chat'),button=$('latest');if(!chat||!button)return;button.hidden=chat.scrollHeight-chat.scrollTop-chat.clientHeight<48;}

 function updateEmptyState(){const empty=$('empty-state');if(empty)empty.hidden=!!$('chat')?.children?.length;}

 function renderOutputView(view){
  const host=$('output-inspector');if(!host)return;const wasHidden=host.hidden,focusedInHost=!!host.contains?.(document.activeElement),focusedOnStatus=focusedInHost&&document.activeElement.id==='output-load-status';if(focusedInHost&&!focusedOnStatus)outputInspectorFocusId=document.activeElement.id||'';else if(!focusedInHost&&outputInspectorFocusId)outputInspectorFocusId='';host.replaceChildren();if(!view){host.hidden=true;outputInspectorFocusId='';if(focusedInHost){const target=outputInspectorReturnFocus?.isConnected?outputInspectorReturnFocus:$('chat');outputInspectorReturnFocus=null;target?.focus?.();}else outputInspectorReturnFocus=null;return;}host.hidden=false;
  const heading=document.createElement('strong');heading.textContent='Retained command output';const close=document.createElement('button');close.type='button';close.id='output-close';close.className='mini-btn';close.textContent='Close';close.setAttribute('aria-label','Close retained command output');close.onclick=()=>{host.hidden=true;const target=outputInspectorReturnFocus?.isConnected?outputInspectorReturnFocus:$('chat');outputInspectorReturnFocus=null;outputInspectorFocusId='';target?.focus?.();};host.append(heading,close);
  const controls=document.createElement('div');controls.className='output-controls';
  const job=document.createElement('select');job.id='output-job';job.setAttribute('aria-label','Recorded command job');
  for(const item of view.jobs||[]){const option=document.createElement('option');option.value=item.id;option.textContent=[item.tool,item.step?'step '+item.step:'',item.exitCode!==null&&item.exitCode!==undefined?'exit '+item.exitCode:'',item.cancelled?'cancelled':'',item.timedOut?'timed out':'',item.outputLimited?'output limited':''].filter(Boolean).join(' · ');job.append(option);}job.value=view.jobId||'';
  const stream=document.createElement('select');stream.id='output-stream';stream.setAttribute('aria-label','Output stream');for(const name of ['stdout','stderr']){const o=document.createElement('option');o.value=name;o.textContent=name;stream.append(o);}stream.value=view.stream||'stdout';
  const request=(offset=0)=>post('inspectOutput',{jobId:job.value,stream:stream.value,offset});job.disabled=stream.disabled=!!view.busy;job.onchange=()=>request(0);stream.onchange=()=>request(0);
  const first=document.createElement('button');first.type='button';first.id='output-first';first.textContent='First page';first.onclick=()=>request(0);
  const prev=document.createElement('button');prev.type='button';prev.id='output-prev';prev.textContent='Previous page';prev.onclick=()=>request(Math.max(0,(view.page?.offset||0)-(view.limit||12000)));
  const next=document.createElement('button');next.type='button';next.id='output-next';next.textContent='Next page';next.onclick=()=>request(view.page?.nextOffset||0);
  const last=document.createElement('button');last.type='button';last.id='output-last';last.textContent='Last page';last.onclick=()=>{const limit=view.limit||12000,total=view.page?.totalCharacters||0;request(Math.floor(Math.max(0,total-1)/limit)*limit);};
  const offset=document.createElement('input');offset.id='output-offset';offset.type='number';offset.min='0';offset.max=String(view.page?.totalCharacters||0);offset.value=String(view.page?.offset||view.offset||0);offset.setAttribute('aria-label','Character position');const go=document.createElement('button');go.type='button';go.id='output-go';go.textContent='Go to position';const positionError=document.createElement('span');positionError.className='output-error';positionError.setAttribute('role','status');go.onclick=()=>{const n=Number(offset.value),total=view.page?.totalCharacters||0;if(Number.isSafeInteger(n)&&n>=0&&n<=total){positionError.textContent='';request(n);}else positionError.textContent=`Enter a character position from 0 to ${total}.`;};offset.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go.click();}};
  for(const control of [job,stream,first,prev,next,last,offset,go]){control.disabled=!!view.busy;controls.append(control);}first.disabled=prev.disabled=!!view.busy||!view.page||view.page.offset<=0;next.disabled=last.disabled=!!view.busy||!view.page||view.page.done===true;offset.disabled=go.disabled=!!view.busy||!view.page;host.append(controls,positionError);let pageStatus=null;if(view.error){const error=document.createElement('p');error.id='output-error-status';error.tabIndex=-1;error.className='output-error';error.setAttribute('role','alert');error.textContent=view.error;host.append(error);pageStatus=error;}else if(view.busy){const status=document.createElement('p');status.id='output-load-status';status.setAttribute('role','status');status.tabIndex=-1;status.textContent='Loading retained output…';host.append(status);pageStatus=status;}else if(view.page){const meta=document.createElement('p');meta.id='output-page-status';meta.className='session-meta';meta.setAttribute('role','status');meta.tabIndex=-1;meta.textContent=view.page.totalCharacters===0?`No ${view.stream} output was captured.`:`${view.stream} · characters ${view.page.offset}–${view.page.nextOffset??view.page.totalCharacters} of ${view.page.totalCharacters}${view.page.outputLimited?' · output limited':''}`;const pre=document.createElement('pre');pre.id='output-text';pre.textContent=view.page.text||'';host.append(meta,pre);pageStatus=meta;}if(focusedInHost){const target=outputInspectorFocusId&&host.querySelector(`#${outputInspectorFocusId}`);if(target&&!target.disabled){target.focus({preventScroll:true});outputInspectorFocusId='';}else if(pageStatus){pageStatus.focus({preventScroll:true});if(!view.busy)outputInspectorFocusId='';}}else if(wasHidden){(pageStatus||close).focus({preventScroll:true});if(view.busy&&pageStatus)outputInspectorFocusId='output-job';}
 }

 function summarizeObservation(o){
  const v=o.result||{},failed=o.ok===false||o.checks?.passed===false||v.cancelled||v.timedOut||Number.isInteger(v.exitCode)&&v.exitCode!==0;
  const label=(o.tool||'Tool')+' · '+(failed?'needs attention':'observed')+(Number.isInteger(v.exitCode)?' · exit '+v.exitCode:'')+(v.timedOut?' · timed out':'')+(v.cancelled?' · cancelled':'');
  return {failed,label};
 }

 function errorActionLabel(command){
  if(typeof command!=='string'||!command)return '';
  const known={run:'starting or resuming a task',saveWorkspaceSkill:'saving a workspace skill',editResource:'saving a resource',toggleResource:'updating a resource',saveVisualWorkflow:'saving a workflow',saveMultiAgentConfig:'saving Multi-Agent settings',createSnapshot:'creating a snapshot',selectSession:'loading a saved session',openTaskConversation:'opening the task conversation',suggestFollowups:'generating follow-up suggestions',suggestResolution:'generating an answer suggestion',inspectOutput:'loading retained command output'};
  return known[command]||command.replace(/([a-z0-9])([A-Z])/gu,'$1 $2').toLowerCase();
 }

 function event(value,replay=false){
  switch(value.kind){
   case'delegation':{const child=value.event||{};add('info','['+value.role+' · '+(value.childSessionId||value.taskId||'starting')+'] '+(child.text||child.plan||child.kind||''));break;}
   case'groupTask':add('info','Group '+value.role+' / '+value.id+': '+value.status);break;
   case'user':
    add('user',value.text);
    if(!replay&&pendingGoal!==null){if($('goal').value.trim()===pendingGoal){$('goal').value='';saveDraft();}pendingGoal=null;}
    break;
   case'plan':add('plan',value.plan+(value.action?'\n→ '+value.action:''));break;
   case'result':{
    const r=value.result;
    if(r.observation){
     const o=r.observation,{failed,label}=summarizeObservation(o);
     const card=add(failed?'error':'result',label,{resolve:failed});
     if(['run_command','run_script'].includes(o.tool)&&o.result?.jobId){for(const stream of ['stdout','stderr']){const button=document.createElement('button');button.type='button';button.className='mini-btn';button.textContent='Inspect '+stream;button.setAttribute('aria-label',`Inspect ${stream} output from ${o.tool}`);button.onclick=e=>{e?.stopPropagation?.();outputInspectorReturnFocus=button;post('inspectOutput',{jobId:o.result.jobId,stream});};card.append(button);}}
     const details=document.createElement('details'),summary=document.createElement('summary'),raw=document.createElement('pre');
     summary.textContent='Inspect result';let loaded=false;
     details.ontoggle=()=>{if(details.open&&!loaded){raw.textContent=JSON.stringify(o,null,2);loaded=true;}};
     details.append(summary,raw);card.append(details);
     if(o.tool==='spawn_agent'&&o.result?.sessionId){
      const openSub=document.createElement('button');openSub.type='button';openSub.className='mini-btn';openSub.textContent='Open sub-agent thread';
      openSub.onclick=()=>post('openThread',{sessionId:o.result.sessionId});
      card.append(openSub);
     }
    }else if(r.error){add('error',r.error,{resolve:true});$('status').textContent=r.error;delete $('status').dataset.localErrorText;$('status').dataset.failureText=r.error;$('status').classList?.add('has-error','is-actionable');$('status').title='Click to resolve this failure';}
    else if(r.question){
     const card=add('result',r.question+'\nEnter your answer below and choose Resume.');
     $('status').textContent='Waiting for your response';
     const suggest=document.createElement('button'),suggestionFeedback=document.createElement('span');suggest.type='button';suggest.className='mini-btn';suggest.textContent='Ask AI to suggest an answer';suggest.title='Create an editable answer draft from this saved conversation. The agent will not resume until you choose Resume.';suggestionFeedback.className='resolution-suggestion-feedback';suggestionFeedback.setAttribute('role','status');suggestionFeedback.setAttribute('aria-live','polite');suggest.onclick=()=>{const id='resolution-'+Date.now()+'-'+(++resolutionSuggestionSerial);suggest.dataset.resolutionRequestId=id;suggest.disabled=true;suggest.setAttribute('aria-busy','true');suggest.textContent='Suggesting…';suggestionFeedback.textContent='';suggestionFeedback.classList.remove('is-error');post('suggestResolution',{id,question:r.question});};card.append(suggest,suggestionFeedback);
     const replies=document.createElement('div');replies.className='quick-replies';
     for(const answer of ['Yes, proceed','Use recommended option','No, skip','Explain options']){
      const btn=document.createElement('button');btn.type='button';btn.className='quick-reply';btn.dataset.quickAnswer=answer;btn.textContent=answer;btn.title=!running&&!preparing&&session&&!$('resume').disabled?'Use this answer and resume the saved session immediately. Any current draft will be replaced.':'Replace the current draft with this answer.';btn.setAttribute('aria-description',btn.title);
      btn.onclick=()=>{const g=$('goal'),canResume=!running&&!preparing&&session&&!$('resume').disabled;if(g.value.trim()&&!confirm('Replace your current draft with this quick answer? It will resume the saved session immediately when Resume is available.')){g.focus();return;}g.value=answer;saveDraft();if(canResume){replies.querySelectorAll('button').forEach(button=>{button.disabled=true;button.setAttribute('aria-disabled','true');});btn.textContent='Resuming…';btn.setAttribute('aria-busy','true');$('status').textContent='Quick answer sent · resuming saved session…';run(true);}else{$('status').textContent='Quick answer saved in the draft. Choose Resume when you’re ready.';g.focus();}};
      replies.append(btn);
     }
     card.append(replies);
    }
    else if(r.summary){const card=add('result',r.summary);$('status').textContent='Completed';if(r.executionMode==='plan')card.children[0].textContent='Implementation plan · not applied';}
    break;
   }
   case'error':{const card=add('error',value.text,{resolve:true}),action=errorActionLabel(value.command);if(action){card.setAttribute('aria-label',`Error while ${action}`);const context=document.createElement('small');context.className='error-action-context';context.textContent=`Action: ${action}`;card.append(context);}$('status').textContent=value.text;delete $('status').dataset.localErrorText;$('status').dataset.failureText=value.text;$('status').classList?.add('has-error','is-actionable');$('status').title='Click to resolve this failure';break;}
   case'info':case'status':add(value.kind,value.text);$('status').textContent=value.text;delete $('status').dataset.localErrorText;delete $('status').dataset.failureText;$('status').classList?.remove('has-error','is-actionable');$('status').title='';break;
   case'webProviderProgress':{const elapsed=Math.max(0,Math.floor((value.elapsedMs||0)/1000)),time=elapsed>=60?Math.floor(elapsed/60)+'m '+String(elapsed%60).padStart(2,'0')+'s':elapsed+'s';if(value.phase==='recovery'){$('status').textContent=value.provider+' browser closed · catching result (attempt '+value.recoveryAttempt+'/'+value.recoveryLimit+') · prompt not resent';break;}if(value.responseFound){const attempts=Number.isFinite(value.checkAttempt)?' after '+value.checkAttempt+' checks':'';$('status').textContent=value.reviewRequired?value.provider+' response ready'+attempts+' · review in Quick Pick':value.responseValid?value.provider+' response received'+attempts+' · continuing agent run':value.provider+' response received'+attempts+' · checking format';break;}if(value.phase==='checking'){$('status').textContent=(value.overdue?'Still checking ':'Checking ')+value.provider+' response · scan '+(value.checkAttempt||0)+' · '+time+(value.generating?' · response is generating':'');break;}$('status').textContent=value.overdue?'Still waiting for '+value.provider+' · '+time+'. Request remains active and will not be resent.':'Waiting for '+value.provider+' · '+time+(value.generating?' · response is generating':' · waiting for response');break;}
   case'idle':if(/^(Waiting for |Still waiting for |Checking .* response|Still checking .* response|.* browser closed · catching result|.* response (received|ready))/.test($('status').textContent))$('status').textContent='Ready';followupIdlePending=true;requestFollowupsWhenReady();break;
   case'providerRetry':add('info',value.text);$('status').textContent='Model retry '+value.attempt+'/'+value.total+' · waiting '+Math.ceil(value.delayMs/1000)+'s';break;
   case'runDeadline':$('status').textContent='Run time limit reached · stopping';add('info',value.text);break;
   case'verificationRequired':add('info',value.message);$('status').textContent='Paused: configured verification is incomplete.';break;
   case'loopGuard':add('info',value.message);$('status').textContent='Paused: no progress.';break;
   case'pauseRequested':add('info',value.text);$('status').textContent='Pausing after the current action…';break;
   case'step':$('status').textContent='Planning step '+value.step;break;
  }
 }

 function run(resume){
  if(running||preparing)return;
  const goal=$('goal').value.trim();
  if(!resume&&goal.length>maxInputCharacters){$('goal').setAttribute('aria-invalid','true');$('goal').focus();add('error',`Task prompt exceeds the ${maxInputCharacters.toLocaleString()} character limit. Change codingagent.maxInputCharacters in VS Code Settings or shorten the prompt.`);return;}
  if(!resume&&!goal){$('goal').focus();return;}
  clearFollowups();
  pendingGoal=goal;saveDraft();preparing=true;$('start').disabled=true;$('resume').disabled=true;$('spinner').hidden=false;
  post('run',{goal,resume,session,providerId:$('provider-select')?.value||'default',edits:!!$('edits').checked,commands:!!$('commands').checked,multiAgent:!!$('multi-agent')?.checked,webResponseReview:!!$('web-response-review')?.checked});
 }

 function renderMultiAgentConfig(){
  const list=$('ma-roles');if(!list)return;
  list.replaceChildren();
  const limits=$('ma-limits');if(limits){limits.replaceChildren();for(const [name,label,max,fallback] of [['maxConcurrency','Concurrent agents',8,3],['maxModelCalls','Model turns incl reviews',10000,500],['maxChildSteps','Total child steps',1000,60]]){const wrap=document.createElement('label'),input=document.createElement('input');wrap.textContent=label+' ';input.type='number';input.min='1';input.max=String(max);input.value=String(maConfig[name]??fallback);input.setAttribute('aria-label',label);input.onchange=()=>{maConfig[name]=Number(input.value);};wrap.append(input);limits.append(wrap);}}
  for(const role of maConfig.roles||[]){
   const row=document.createElement('div');row.className='browser-row';
   const top=document.createElement('div');top.className='wf-insp-row';
   const roleName=()=>String(role.title||role.id||'Custom role').trim()||'Custom role';
   const cb=document.createElement('input');cb.type='checkbox';cb.checked=role.enabled!==false;cb.setAttribute('aria-label',`Enable ${roleName()}`);cb.onchange=()=>{role.enabled=cb.checked;};
   const titleIn=document.createElement('input');titleIn.type='text';titleIn.value=role.title||role.id||'';titleIn.placeholder='Role title';titleIn.setAttribute('aria-label',`Role title for ${roleName()}`);titleIn.oninput=()=>{role.title=titleIn.value;updateRoleLabels();};
   const modelIn=document.createElement('input');modelIn.type='text';modelIn.value=role.model||'';modelIn.placeholder='Model (optional)';modelIn.setAttribute('aria-label',`Model for ${roleName()} (optional)`);modelIn.oninput=()=>{role.model=modelIn.value;};
   const rm=document.createElement('button');rm.type='button';rm.className='mini-btn';rm.textContent='×';rm.setAttribute('aria-label',`Remove ${roleName()}`);rm.onclick=()=>{maConfig.roles=maConfig.roles.filter(r=>r!==role);renderMultiAgentConfig();};
   const ceilings=[],ceilingInputs=[];for(const [name,label] of [['allowEdits','Edits'],['allowCommands','Commands']]){const wrap=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=role[name]===true;input.setAttribute('aria-label',`${roleName()} ${label}`);input.onchange=()=>{role[name]=input.checked;};wrap.append(input,document.createTextNode(label));ceilings.push(wrap);ceilingInputs.push([input,label]);}
   top.append(cb,titleIn,modelIn,...ceilings,rm);
   const instIn=document.createElement('input');instIn.type='text';instIn.value=role.instructions||'';instIn.placeholder='Role instructions';instIn.setAttribute('aria-label',`Instructions for ${roleName()}`);instIn.oninput=()=>{role.instructions=instIn.value;};
   const updateRoleLabels=()=>{cb.setAttribute('aria-label',`Enable ${roleName()}`);titleIn.setAttribute('aria-label',`Role title for ${roleName()}`);modelIn.setAttribute('aria-label',`Model for ${roleName()} (optional)`);rm.setAttribute('aria-label',`Remove ${roleName()}`);instIn.setAttribute('aria-label',`Instructions for ${roleName()}`);for(const [input,label]of ceilingInputs)input.setAttribute('aria-label',`${roleName()} ${label}`);};
   row.append(top,instIn);list.append(row);
  }
 }
 if($('multi-agent-btn'))$('multi-agent-btn').onclick=()=>{const d=$('multi-agent-drawer');if(!d||!confirmBrowserDrawerExit())return;for(const id of ['sessions-drawer','snapshots-drawer','browser-drawer','reviewer-drawer','workflow-drawer'])if($(id))$(id).hidden=true;const opening=d.hidden;drawerReturnFocus=opening?$('multi-agent-btn'):null;d.hidden=!opening;if(opening){renderMultiAgentConfig();focusDrawer('multi-agent-drawer');}};
 if($('multi-agent'))$('multi-agent').onchange=()=>{maConfig.enabled=!!$('multi-agent').checked;post('saveMultiAgentConfig',{config:maConfig});};
 if($('ma-add-btn'))$('ma-add-btn').onclick=()=>{maConfig.roles=maConfig.roles||[];maConfig.roles.push({id:'role_'+(maConfig.roles.length+1),title:'Custom Role',enabled:true,model:'',instructions:'Handle assigned subtask.'});renderMultiAgentConfig();};
 if($('ma-reset-btn'))$('ma-reset-btn').onclick=()=>{post('saveMultiAgentConfig',{config:null});};
 if($('ma-save-btn'))$('ma-save-btn').onclick=()=>{if(pendingMultiAgentSave)return;const drawer=$('multi-agent-drawer'),button=$('ma-save-btn'),status=$('ma-save-status');if(!drawer||!button)return;pendingMultiAgentSave={drawer,button,buttonText:button.textContent,controls:[...drawer.querySelectorAll('input,button')].map(control=>[control,control.disabled])};for(const [control]of pendingMultiAgentSave.controls)control.disabled=true;button.textContent='Saving…';button.setAttribute('aria-busy','true');if(status){status.hidden=false;status.textContent='Saving…';status.classList.remove('is-error');}post('saveMultiAgentConfig',{config:maConfig});};

 $('goal').oninput=()=>{updateInputCount();if(followupSuggestions.length&&followupPreview){followupPreview=false;followupAccepted=false;followupOriginalDraft='';$('status').textContent='Suggested prompt edited. The previous draft is no longer available from this preview.';$('status').classList?.remove('has-error','is-actionable');renderFollowupSuggestions();}saveDraft();updateMenu();};
 const SLASH_ARG_LIST={mcp:['login','logout','status','list','restart'],review:['changes','staged','diagnostics'],snapshots:['create','list'],goal:['--multi-agent','--verify']};
 function completeSlashArg(text){
  const m=/^\/([a-z][a-z0-9_-]*)\s+([^\s]*)$/i.exec(String(text||''));if(!m)return null;
  const cmd=m[1].toLowerCase(),prefix=m[2].toLowerCase();
  let cands=SLASH_ARG_LIST[cmd]||[];
  if(cmd==='agents'&&browserCatalog?.agents)cands=browserCatalog.agents.map(a=>a.id);
  else if(cmd==='skills'&&browserCatalog?.skills)cands=browserCatalog.skills.map(s=>s.id);
  const hit=cands.find(c=>String(c).toLowerCase().startsWith(prefix));
  return hit?`/${cmd} ${hit}`:null;
 }
 function jumpTaskGroup(delta){
  const chat=$('chat');if(!chat)return;
  const groups=[...(chat.querySelectorAll?.('[data-task-group]')||[])];if(!groups.length)return;
  const active=document.activeElement;let idx=groups.indexOf(active);
  if(idx<0)idx=delta>0?-1:groups.length;
  const next=Math.max(0,Math.min(groups.length-1,idx+delta));
  const target=groups[next];if(!target)return;
  target.tabIndex=-1;target.focus?.();target.scrollIntoView?.({block:'nearest'});
 }
 if($('chat'))$('chat').onkeydown=e=>{if(e.shiftKey&&e.key==='ArrowUp'){e.preventDefault();jumpTaskGroup(-1);}else if(e.shiftKey&&e.key==='ArrowDown'){e.preventDefault();jumpTaskGroup(1);}};
 $('goal').onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==='z'&&!e.shiftKey&&followupPreview){e.preventDefault();$('goal').value=followupOriginalDraft;followupOriginalDraft='';followupPreview=false;followupAccepted=false;followupIndex=-1;$('goal').setSelectionRange?.($('goal').value.length,$('goal').value.length);$('status').textContent='Previous draft restored.';$('status').classList?.remove('has-error','is-actionable');updateInputCount();renderFollowupSuggestions();saveDraft();updateMenu();return;}
  if(e.key==='Tab'&&!e.shiftKey&&!e.isComposing&&!menuItems.length&&followupSuggestions.length&&followupIndex<followupSuggestions.length-1){e.preventDefault();showFollowup(followupIndex+1);return;}
  if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing&&followupPreview){e.preventDefault();followupPreview=false;followupAccepted=true;$('goal').setSelectionRange?.($('goal').value.length,$('goal').value.length);$('status').textContent='Suggested prompt accepted. Press Enter again to send it, or keep editing.';$('status').classList?.remove('has-error','is-actionable');saveDraft();return;}
  if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing&&followupAccepted){e.preventDefault();clearFollowups();run(!!session&&!$('resume').disabled);return;}
  const atPromptBoundary=e.key==='ArrowUp'?$('goal').selectionStart===0&&$('goal').selectionEnd===0:e.key==='ArrowDown'&&$('goal').selectionStart===$('goal').value.length&&$('goal').selectionEnd===$('goal').value.length;
  if(e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&atPromptBoundary&&!e.isComposing){e.preventDefault();jumpTaskGroup(e.key==='ArrowUp'?-1:1);return;}
  if(menuItems.length&&!e.isComposing){
   if(e.key==='ArrowDown'){e.preventDefault();menuIndex=(menuIndex+1)%menuItems.length;renderMenu();return;}
   if(e.key==='ArrowUp'){e.preventDefault();menuIndex=(menuIndex-1+menuItems.length)%menuItems.length;renderMenu();return;}
   if((e.key==='Tab'&&!e.shiftKey)||(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey)){e.preventDefault();applyMenuItem(menuItems[menuIndex]);return;}
   if(e.key==='Escape'){e.preventDefault();hideMenu();return;}
  }
  if(e.key==='Tab'&&!e.isComposing){const completed=completeSlashArg($('goal').value);if(completed){e.preventDefault();$('goal').value=completed;saveDraft();return;}}
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();hideMenu();run(!!session&&!$('resume').disabled);return;}
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&/^\/(help|status|new|clear|snapshots|changes|export|settings|tools|skills|agents)\s*$/i.test($('goal').value)){e.preventDefault();hideMenu();run(false);return;}
  if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing){e.preventDefault();run(false);}
 };
 $('goal').onfocus=()=>updateMenu();$('goal').onblur=()=>hideMenu();
 $('chat').addEventListener?.('scroll',updateLatestButton,{passive:true});
 $('latest').onclick=()=>{const chat=$('chat');chat.scrollTop=chat.scrollHeight;updateLatestButton();};
 updateLatestButton();
 const statusAction=$('status');
 if(statusAction){const syncStatusAction=()=>{if(statusAction.dataset.failureText&&statusAction.dataset.failureText!==statusAction.textContent){delete statusAction.dataset.failureText;statusAction.classList.remove('is-actionable');if(statusAction.dataset.localErrorText!==statusAction.textContent)statusAction.classList.remove('has-error');}if(statusAction.dataset.localErrorText&&statusAction.dataset.localErrorText!==statusAction.textContent){delete statusAction.dataset.localErrorText;if(!statusAction.dataset.failureText)statusAction.classList.remove('has-error');}const actionable=statusAction.classList.contains('is-actionable')&&statusAction.dataset.failureText===statusAction.textContent;statusAction.title=actionable?`${statusAction.textContent} · Open failure details`:statusAction.textContent;statusAction.setAttribute('role',actionable?'button':'status');statusAction.setAttribute('aria-live','polite');if(actionable){statusAction.tabIndex=0;statusAction.setAttribute('aria-description','Opens recovery choices in VS Code.');statusAction.setAttribute('aria-keyshortcuts','Enter Space');}else{statusAction.removeAttribute('tabindex');statusAction.removeAttribute('aria-description');statusAction.removeAttribute('aria-keyshortcuts');}};const statusObserver=typeof MutationObserver==='function'?new MutationObserver(syncStatusAction):null;statusObserver?.observe(statusAction,{attributes:true,attributeFilter:['class','data-failure-text','data-local-error-text'],childList:true,characterData:true,subtree:true});syncStatusAction();statusAction.onclick=()=>{if(statusAction.classList.contains('is-actionable')&&statusAction.dataset.failureText===statusAction.textContent)post('resolveFailure',{text:statusAction.textContent});};statusAction.addEventListener?.('keydown',e=>{if(!statusAction.classList.contains('is-actionable')||statusAction.dataset.failureText!==statusAction.textContent||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();statusAction.click();});}
 if($('sessions-btn'))$('sessions-btn').onclick=()=>{const d=$('sessions-drawer');if(!d||!confirmBrowserDrawerExit())return;if($('snapshots-drawer'))$('snapshots-drawer').hidden=true;if($('browser-drawer'))$('browser-drawer').hidden=true;if($('reviewer-drawer'))$('reviewer-drawer').hidden=true;const opening=d.hidden;drawerReturnFocus=opening?$('sessions-btn'):null;d.hidden=!d.hidden;if(opening){post('listSessions');focusDrawer('sessions-drawer');}};
 if($('sessions-refresh'))$('sessions-refresh').onclick=()=>post('listSessions');
 if($('conversation-prev'))$('conversation-prev').onclick=()=>navigateConversation(-1,'conversation-prev');
 if($('conversation-next'))$('conversation-next').onclick=()=>navigateConversation(1,'conversation-next');
 if($('sessions-new'))$('sessions-new').onclick=()=>{if(running||preparing)return;if($('sessions-drawer'))$('sessions-drawer').hidden=true;post('newSession');};
 if($('sessions-filter'))$('sessions-filter').oninput=()=>renderSessions();
 if($('snapshots-btn'))$('snapshots-btn').onclick=()=>{const d=$('snapshots-drawer');if(!d||!confirmBrowserDrawerExit())return;if($('sessions-drawer'))$('sessions-drawer').hidden=true;if($('browser-drawer'))$('browser-drawer').hidden=true;if($('reviewer-drawer'))$('reviewer-drawer').hidden=true;const opening=d.hidden;drawerReturnFocus=opening?$('snapshots-btn'):null;d.hidden=!d.hidden;if(opening){post('listSnapshots');focusDrawer('snapshots-drawer');}};
 if($('browser-btn'))$('browser-btn').onclick=()=>{const d=$('browser-drawer');if(!d||!confirmBrowserDrawerExit())return;if($('sessions-drawer'))$('sessions-drawer').hidden=true;if($('snapshots-drawer'))$('snapshots-drawer').hidden=true;if($('reviewer-drawer'))$('reviewer-drawer').hidden=true;const opening=d.hidden;drawerReturnFocus=opening?$('browser-btn'):null;d.hidden=!d.hidden;if(opening){post('listResources');focusDrawer('browser-drawer');}};
 const toggleReviewerDrawer=event=>{const d=$('reviewer-drawer');if(!d||!confirmBrowserDrawerExit())return;if($('sessions-drawer'))$('sessions-drawer').hidden=true;if($('snapshots-drawer'))$('snapshots-drawer').hidden=true;if($('browser-drawer'))$('browser-drawer').hidden=true;if($('workflow-drawer'))$('workflow-drawer').hidden=true;const opening=d.hidden;drawerReturnFocus=opening?(event?.currentTarget||$('reviewer-btn')):null;d.hidden=!d.hidden;$('reviewer-pill')?.setAttribute('aria-expanded',String(!d.hidden));if(opening)focusDrawer('reviewer-drawer');};
 if($('provider-select'))$('provider-select').onchange=()=>post('setSessionModelProvider',{providerId:$('provider-select').value});
 if($('workflow-btn'))$('workflow-btn').onclick=()=>{const d=$('workflow-drawer');if(!d||!confirmBrowserDrawerExit())return;if($('sessions-drawer'))$('sessions-drawer').hidden=true;if($('snapshots-drawer'))$('snapshots-drawer').hidden=true;if($('browser-drawer'))$('browser-drawer').hidden=true;if($('reviewer-drawer'))$('reviewer-drawer').hidden=true;const opening=d.hidden;drawerReturnFocus=opening?$('workflow-btn'):null;d.hidden=!d.hidden;if(opening){post('listResources');populateWfPalette();renderVisualWorkflow();focusDrawer('workflow-drawer');}};
 if($('actions-menu'))$('actions-menu').addEventListener?.('click',e=>{if(e?.target?.dataset?.command==='openWorkflow')setTimeout(()=>{populateWfLoad();},0);});
  function wfValidate(wf){
   const errors=[],warnings=[],nodes=Array.isArray(wf?.nodes)?wf.nodes:[],byId=new Map();
   if(wf?._inputsError)errors.push('Workflow inputs must be a JSON object.');
   if(wf?.inputs!==undefined&&(!wf.inputs||typeof wf.inputs!=='object'||Array.isArray(wf.inputs)))errors.push('Workflow inputs must be a JSON object.');
   if(wf?.id&&!/^[a-z0-9][a-z0-9_-]{0,99}$/i.test(wf.id))errors.push('Workflow ID must use letters, numbers, underscores or hyphens.');
   if(!nodes.length){warnings.push('Add Agent, Skill, Tool, or Reviewer steps to build a workflow.');return {valid:errors.length===0,errors,warnings,layerOf:new Map()};}
   for(const n of nodes){
    if(!n?.id){errors.push('Step missing id.');continue;}
    if(byId.has(n.id))errors.push(`Duplicate step id "${n.id}".`);else byId.set(n.id,n);
    if(!String(n.ref||'').trim())errors.push(`Step "${n.label||n.id}" needs a target ref.`);
    if(n._argsError)errors.push(`Step "${n.label||n.id}" has invalid JSON args.`);
    if(n.timeoutMs!==undefined&&(!Number.isInteger(n.timeoutMs)||n.timeoutMs<1||n.timeoutMs>600000))errors.push(`Step "${n.label||n.id}" timeout must be 1–600000 ms.`);
   }
   for(const n of nodes){for(const d of n.dependsOn||[]){if(d===n.id)errors.push(`Step "${n.label||n.id}" cannot depend on itself.`);else if(!byId.has(d))errors.push(`Step "${n.label||n.id}" depends on missing step "${d}".`);}}
   const inDeg=new Map(),deps=new Map(),layerOf=new Map();
   for(const n of byId.values()){const vd=[...new Set((n.dependsOn||[]).filter(d=>byId.has(d)&&d!==n.id))];inDeg.set(n.id,vd.length);for(const d of vd){if(!deps.has(d))deps.set(d,[]);deps.get(d).push(n.id);}}
   let q=[...byId.keys()].filter(id=>inDeg.get(id)===0),stage=1,visited=0;
   while(q.length){const next=[];for(const id of q){visited++;layerOf.set(id,stage);for(const c of deps.get(id)||[]){const deg=inDeg.get(c)-1;inDeg.set(c,deg);if(deg===0)next.push(c);}}q=next;stage++;}
   if(visited<byId.size)errors.push('Workflow graph contains a dependency cycle.');
   return {valid:errors.length===0,errors,warnings,layerOf};
  }
  function wfCreatesCycle(fromId,toId){
   if(fromId===toId)return true;
   const byId=new Map(visualWorkflow.nodes.map(n=>[n.id,n])),stack=[fromId],seen=new Set();
   while(stack.length){const cur=stack.pop();if(cur===toId)return true;if(seen.has(cur))continue;seen.add(cur);for(const d of byId.get(cur)?.dependsOn||[])stack.push(d);}
   return false;
  }
  const WF_TEMPLATES={
   'tpl:implement-verify-review':{id:'implement-verify-review',name:'Implement, Verify & Review',nodes:[{id:'plan',kind:'agent',ref:'planner',label:'Plan changes',args:{},dependsOn:[]},{id:'impl',kind:'agent',ref:'implementer',label:'Implement solution',args:{},dependsOn:['plan']},{id:'verify',kind:'tool',ref:'python3',label:'Run verification',args:{},dependsOn:['impl']},{id:'review',kind:'reviewer',ref:'parallel-reviewer',label:'Parallel Review',args:{},dependsOn:['verify']}]},
   'tpl:parallel-audit':{id:'parallel-audit',name:'Parallel Security & Quality Audit',nodes:[{id:'sec',kind:'skill',ref:'sec-audit',label:'Security audit',args:{},dependsOn:[]},{id:'diag',kind:'tool',ref:'read_file',label:'Inspect target files',args:{},dependsOn:[]},{id:'judge',kind:'reviewer',ref:'parallel-reviewer',label:'Synthesize & Judge',args:{},dependsOn:['sec','diag']}]}
  };
  function populateWfLoad(){
   const loadSel=$('wf-load');if(!loadSel)return;
   loadSel.replaceChildren();
   const def=document.createElement('option');def.value='';def.textContent='Load / Template…';loadSel.append(def);
   for(const [k,t]of Object.entries(WF_TEMPLATES)){const o=document.createElement('option');o.value=k;o.textContent='Template: '+t.name;loadSel.append(o);}
   for(const w of browserCatalog?.workflows||[]){if(w.source!=='workspace'||!w.path||!(/\.json$/i.test(w.path))||w.visual!==true)continue;const o=document.createElement('option');o.value='wf:'+w.path;o.textContent='Saved: '+(w.title||w.id);loadSel.append(o);}
  }
  function parseWorkflowImport(raw){if(!raw||typeof raw!=='object')throw Error('Expected a workflow object.');if(raw.version===1&&Array.isArray(raw.nodes)&&Array.isArray(raw.edges)){if(raw.nodes.length>50||raw.edges.length>200)throw Error('automatextiX workflows are limited to 50 nodes and 200 connections.');const workflowIds=new Set();for(const n of raw.nodes){if(!n||typeof n.id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(n.id)||workflowIds.has(n.id))throw Error('automatextiX node IDs must be unique and use letters, numbers, underscores or hyphens.');workflowIds.add(n.id);}const agentNodes=raw.nodes.filter(n=>n?.type==='agent');if(!agentNodes.length||agentNodes.length+raw.nodes.filter(n=>n?.type==='trigger').length!==raw.nodes.length||raw.nodes.filter(n=>n?.type==='trigger').length>1)throw Error('Only automatextiX Agent nodes and an optional manual trigger can be imported.');const ids=new Set(agentNodes.map(n=>n.id));if(raw.edges.some(e=>!e||!raw.nodes.some(n=>n.id===e.source)||!raw.nodes.some(n=>n.id===e.target)||e.mapping&&Object.keys(e.mapping).length&&(ids.has(e.source)||ids.has(e.target))))throw Error('Invalid connection or field mapping. Remove mappings before importing.');return {id:String(raw.id||'automatiX-agent-workflow'),name:String(raw.name||'automatiX Agent Workflow'),description:String(raw.description||''),inputs:{},nodes:agentNodes.map(n=>({id:String(n.id),kind:'agent',ref:String(n.config?.agentProfileId||'planner'),label:String(n.name||n.config?.agentName||n.id),args:{...(n.config||{}),automatiXType:'agent'},dependsOn:raw.edges.filter(e=>ids.has(e.source)&&e.target===n.id).map(e=>String(e.source))}))};}if(Array.isArray(raw.nodes))return raw;if(!Array.isArray(raw.steps))throw Error('Expected nodes, steps or an automatextiX Agent workflow.');return {id:String(raw.id||'imported-workflow'),name:String(raw.name||raw.id||'Imported workflow'),description:String(raw.description||''),inputs:raw.inputs&&typeof raw.inputs==='object'&&!Array.isArray(raw.inputs)?raw.inputs:{},nodes:raw.steps.map((s,i)=>({id:String(s.id||'step-'+(i+1)),kind:['agent','skill','tool','reviewer'].includes(s.kind)?s.kind:'tool',ref:String(s.ref||s.tool||''),label:String(s.label||s.ref||s.tool||'Step '+(i+1)),args:s.args&&typeof s.args==='object'&&!Array.isArray(s.args)?s.args:{},dependsOn:Array.isArray(s.dependsOn)?s.dependsOn.map(String):[],...(s.onFailure?{onFailure:s.onFailure}:{}),...(s.timeoutMs?{timeoutMs:s.timeoutMs}:{}),...(s.condition?{condition:String(s.condition)}:{})}))};}
  function populateWfPalette(){
   const kind=$('wf-kind')?.value||'agent',sel=$('wf-ref');if(!sel)return;
   sel.replaceChildren();
   const list=kind==='agent'?(browserCatalog?.agents||[{id:'planner'},{id:'implementer'},{id:'reviewer'}]):kind==='skill'?(browserCatalog?.skills||[{id:'workspace-skill'}]):kind==='tool'?(browserCatalog?.tools||[{id:'read_file'},{id:'nodejs'},{id:'python3'},{id:'rag_search'}]):[{id:'parallel-reviewer'}];
   for(const item of list){const opt=document.createElement('option');opt.value=item.id;opt.textContent=item.title||item.id;sel.append(opt);}
  }
  let workflowSavePending=false;
  function updateWorkflowValidation(){
   const report=wfValidate(visualWorkflow),valBar=$('wf-validation');
   if(valBar){valBar.setAttribute('role','status');valBar.setAttribute('aria-live','polite');valBar.setAttribute('aria-atomic','true');if(report.errors.length){valBar.hidden=false;valBar.className='wf-validation';valBar.textContent=report.errors[0];}else if(report.warnings.length&&visualWorkflow.nodes.length){valBar.hidden=false;valBar.className='wf-validation is-warn';valBar.textContent=report.warnings[0];}else{valBar.hidden=true;valBar.textContent='';}}
   if($('wf-save-btn'))$('wf-save-btn').disabled=workflowSavePending||!report.valid||!visualWorkflow.nodes.length;
   if($('wf-draft-btn'))$('wf-draft-btn').disabled=!report.valid||!visualWorkflow.nodes.length;
   return report;
  }
  function renderVisualWorkflow(){
   const canvas=$('wf-canvas'),insp=$('wf-inspector');if(!canvas)return;canvas.setAttribute('role','list');canvas.setAttribute('aria-label','Workflow task nodes');
   const report=updateWorkflowValidation();
   canvas.replaceChildren();
   if(!visualWorkflow.nodes.length){const empty=document.createElement('p');empty.className='session-meta';empty.textContent='Add Agent, Skill, Tool, or Reviewer steps to build a visual workflow.';canvas.append(empty);if(insp)insp.hidden=true;return;}
   const frag=typeof document.createDocumentFragment==='function'?document.createDocumentFragment():canvas;
  const selectWorkflowNode=id=>{selectedWfNodeId=id;renderVisualWorkflow();const label=canvas.querySelector?.('.wf-inspector input');label?.focus?.();};
  const rerenderInspectorField=field=>{renderVisualWorkflow();[...(insp?.querySelectorAll?.('[data-wf-inspector-field]')||[])].find(item=>item.dataset.wfInspectorField===field)?.focus?.();};
  visualWorkflow.nodes.forEach((node,idx)=>{
    const stepName=()=>String(node.label||node.ref||node.kind||`step ${idx+1}`).trim()||`step ${idx+1}`;
    const stageNum=report.layerOf.get(node.id);
    const card=document.createElement('div');card.className='wf-node'+(node.id===selectedWfNodeId?' selected':'')+(node._argsError?' has-error':'');card.dataset.nodeId=node.id;card.draggable=true;card.setAttribute('role','listitem');card.setAttribute('aria-label',`Workflow step ${stepName()}, ${node.kind}${stageNum?`, stage ${stageNum}`:''}`);card.tabIndex=0;
    const head=document.createElement('div');head.className='wf-node-head';
    if(stageNum){const st=document.createElement('span');st.className='wf-stage-badge';st.textContent='S'+stageNum;head.append(st);}
    const badge=document.createElement('span');badge.className='browser-badge';badge.textContent=node.kind.toUpperCase();
    const title=document.createElement('span');title.className='session-title';title.textContent=node.label||node.ref||node.kind;
    const dup=document.createElement('button');dup.type='button';dup.className='mini-btn';dup.title='Duplicate step';dup.textContent='⧉';dup.setAttribute('aria-label',`Duplicate workflow step ${stepName()}`);dup.onclick=e=>{e?.stopPropagation?.();const copyId='n'+(visualWorkflow.nodes.length+1)+'_'+Date.now().toString(36).slice(-4);visualWorkflow.nodes.push({...node,id:copyId,label:(node.label||node.ref||node.kind)+' (copy)',args:JSON.parse(JSON.stringify(node.args||{})),dependsOn:[...(node.dependsOn||[])]});selectWorkflowNode(copyId);};
    const rm=document.createElement('button');rm.type='button';rm.className='mini-btn';rm.textContent='×';rm.setAttribute('aria-label',`Remove workflow step ${stepName()}`);rm.onclick=e=>{e?.stopPropagation?.();const index=visualWorkflow.nodes.findIndex(n=>n.id===node.id);visualWorkflow.nodes=visualWorkflow.nodes.filter(n=>n.id!==node.id).map(n=>({...n,dependsOn:(n.dependsOn||[]).filter(d=>d!==node.id)}));if(selectedWfNodeId===node.id)selectedWfNodeId=null;const next=visualWorkflow.nodes[Math.min(index,visualWorkflow.nodes.length-1)];if(next)selectedWfNodeId=next.id;renderVisualWorkflow();if(next)canvas.querySelector?.(`[data-node-id="${next.id}"]`)?.focus?.();else $('wf-add-btn')?.focus?.();};
    const up=document.createElement('button');up.type='button';up.className='mini-btn';up.textContent='↑';up.disabled=idx===0;up.setAttribute('aria-label',`Move workflow step ${stepName()} up`);up.onclick=e=>{e?.stopPropagation?.();if(idx>0){const [m]=visualWorkflow.nodes.splice(idx,1);visualWorkflow.nodes.splice(idx-1,0,m);renderVisualWorkflow();canvas.querySelector?.(`[data-node-id="${node.id}"]`)?.focus?.();}};
    const dn=document.createElement('button');dn.type='button';dn.className='mini-btn';dn.textContent='↓';dn.disabled=idx===visualWorkflow.nodes.length-1;dn.setAttribute('aria-label',`Move workflow step ${stepName()} down`);dn.onclick=e=>{e?.stopPropagation?.();if(idx<visualWorkflow.nodes.length-1){const [m]=visualWorkflow.nodes.splice(idx,1);visualWorkflow.nodes.splice(idx+1,0,m);renderVisualWorkflow();canvas.querySelector?.(`[data-node-id="${node.id}"]`)?.focus?.();}};
    head.append(badge,title,dup,up,dn,rm);
    const meta=document.createElement('div');meta.className='session-meta';meta.textContent=(node.ref||'custom')+(node.onFailure&&node.onFailure!=='stop'?' · onFailure:'+node.onFailure:'')+(node.dependsOn?.length?' · after '+node.dependsOn.join(', '):'');
    const deps=document.createElement('div');deps.className='wf-edges';for(const dependency of node.dependsOn||[]){const source=visualWorkflow.nodes.find(item=>item.id===dependency);if(!source)continue;const edge=document.createElement('span');edge.className='wf-edge';edge.textContent='↳ '+(source.label||source.id);deps.append(edge);}card.append(head,meta,deps);
    card.onclick=()=>selectWorkflowNode(node.id);
    card.ondragstart=e=>{e.dataTransfer?.setData('text/plain',node.id);if(e.dataTransfer)e.dataTransfer.effectAllowed='move';};card.ondragover=e=>{e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';};card.ondrop=e=>{e.preventDefault();const from=e.dataTransfer?.getData('text/plain'),to=node.id,fromIndex=visualWorkflow.nodes.findIndex(item=>item.id===from),toIndex=visualWorkflow.nodes.findIndex(item=>item.id===to);if(fromIndex>=0&&toIndex>=0&&fromIndex!==toIndex){const [moved]=visualWorkflow.nodes.splice(fromIndex,1);visualWorkflow.nodes.splice(toIndex,0,moved);renderVisualWorkflow();canvas.querySelector?.(`[data-node-id="${from}"]`)?.focus?.();}};card.onkeydown=e=>{if(e.target!==card)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();selectWorkflowNode(node.id);return;}if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const pos=visualWorkflow.nodes.findIndex(item=>item.id===node.id),next=Math.max(0,Math.min(visualWorkflow.nodes.length-1,pos+(e.key==='ArrowUp'?-1:1)));if(next!==pos){const [moved]=visualWorkflow.nodes.splice(pos,1);visualWorkflow.nodes.splice(next,0,moved);selectedWfNodeId=node.id;renderVisualWorkflow();canvas.querySelector?.(`[data-node-id="${node.id}"]`)?.focus?.();}}};
    frag.append(card);
   });
   if(frag!==canvas)canvas.append(frag);
   const sel=visualWorkflow.nodes.find(n=>n.id===selectedWfNodeId);
   if(insp){
    if(!sel){insp.hidden=true;return;}
    insp.hidden=false;insp.replaceChildren();
    const row1=document.createElement('div');row1.className='wf-insp-row';
    const lbl=document.createElement('input');lbl.type='text';lbl.value=sel.label||'';lbl.placeholder='Step label';lbl.setAttribute('aria-label',`Label for workflow step ${sel.label||sel.ref||sel.kind}`);lbl.oninput=()=>{sel.label=lbl.value;const card=canvas.querySelector?.(`[data-node-id="${sel.id}"]`),cardTitle=card?.querySelector?.('.session-title'),name=sel.label||sel.ref||sel.kind;if(cardTitle)cardTitle.textContent=name;lbl.setAttribute('aria-label',`Label for workflow step ${name}`);argsIn?.setAttribute('aria-label',`JSON arguments for workflow step ${name}`);if(card){card.setAttribute('aria-label',`Workflow step ${name}, ${sel.kind}`);const buttons=[...card.querySelectorAll('button')];buttons[0]?.setAttribute('aria-label',`Duplicate workflow step ${name}`);buttons[1]?.setAttribute('aria-label',`Move workflow step ${name} up`);buttons[2]?.setAttribute('aria-label',`Move workflow step ${name} down`);buttons[3]?.setAttribute('aria-label',`Remove workflow step ${name}`);}};
    const failSel=document.createElement('select');failSel.dataset.wfInspectorField='failure';failSel.setAttribute('aria-label','On failure');for(const m of ['stop','continue','retry']){const o=document.createElement('option');o.value=m;o.textContent='onFail: '+m;failSel.append(o);}failSel.value=sel.onFailure||'stop';failSel.onchange=()=>{sel.onFailure=failSel.value;rerenderInspectorField('failure');};
    row1.append(lbl,failSel);
    const refIn=document.createElement('input');refIn.type='text';refIn.dataset.wfInspectorField='target';refIn.value=sel.ref||'';refIn.placeholder='Target ref (tool/skill/agent id)';refIn.setAttribute('aria-label','Step target');refIn.oninput=()=>{sel.ref=refIn.value.trim();updateWorkflowValidation();};
    const conditionIn=document.createElement('input');conditionIn.type='text';conditionIn.value=sel.condition||'';conditionIn.placeholder='Optional condition (review before use)';conditionIn.setAttribute('aria-label','Step condition');conditionIn.oninput=()=>{sel.condition=conditionIn.value;};
    const timeoutIn=document.createElement('input');timeoutIn.type='number';timeoutIn.dataset.wfInspectorField='timeout';timeoutIn.min='1';timeoutIn.max='600000';timeoutIn.value=sel.timeoutMs||'';timeoutIn.placeholder='Step timeout ms';timeoutIn.setAttribute('aria-label','Step timeout in milliseconds');timeoutIn.oninput=()=>{sel.timeoutMs=timeoutIn.value?Number(timeoutIn.value):undefined;updateWorkflowValidation();};
    const argsIn=document.createElement('textarea');argsIn.dataset.wfInspectorField='arguments';argsIn.value=typeof sel._rawArgs==='string'?sel._rawArgs:JSON.stringify(sel.args||{},null,2);argsIn.placeholder='JSON arguments';argsIn.setAttribute('aria-label',`JSON arguments for workflow step ${sel.label||sel.ref||sel.kind}`);argsIn.oninput=()=>{sel._rawArgs=argsIn.value;try{const parsed=JSON.parse(argsIn.value||'{}');if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Must be object');sel.args=parsed;delete sel._argsError;}catch(err){sel._argsError=err.message;}canvas.querySelector?.(`[data-node-id="${sel.id}"]`)?.classList?.toggle('has-error',!!sel._argsError);updateWorkflowValidation();};
    const depsWrap=document.createElement('div');depsWrap.className='wf-deps';
    for(const other of visualWorkflow.nodes){
     if(other.id===sel.id)continue;
     const checked=(sel.dependsOn||[]).includes(other.id);
     const cyclic=!checked&&wfCreatesCycle(other.id,sel.id);
     const dLbl=document.createElement('label');
     const cb=document.createElement('input');cb.type='checkbox';cb.checked=checked;cb.disabled=cyclic;cb.dataset.wfInspectorField=`dependency-${other.id}`;cb.setAttribute('aria-label',`Workflow step ${sel.label||sel.ref||sel.kind} depends on ${other.label||other.id}`);
     cb.onchange=()=>{const cur=new Set(sel.dependsOn||[]);if(cb.checked)cur.add(other.id);else cur.delete(other.id);sel.dependsOn=[...cur];rerenderInspectorField(`dependency-${other.id}`);};
     dLbl.append(cb,document.createTextNode(other.label||other.id));
     depsWrap.append(dLbl);
    }
    const fmtBtn=document.createElement('button');fmtBtn.type='button';fmtBtn.className='mini-btn';fmtBtn.textContent='Format JSON';fmtBtn.onclick=()=>{try{const p=JSON.parse(argsIn.value||'{}');sel.args=p;delete sel._rawArgs;delete sel._argsError;argsIn.value=JSON.stringify(p,null,2);rerenderInspectorField('arguments');}catch{}};
    insp.append(row1,refIn,conditionIn,timeoutIn,depsWrap,argsIn,fmtBtn);
   }
  }
  if($('wf-name'))$('wf-name').oninput=()=>{visualWorkflow.name=$('wf-name').value||'automatiX Agent Workflow';};
  if($('wf-description'))$('wf-description').oninput=()=>{visualWorkflow.description=$('wf-description').value;};
  if($('wf-id')){$('wf-id').value=visualWorkflow.id||'';$('wf-id').readOnly=!!workflowOrigin;$('wf-id').oninput=()=>{visualWorkflow.id=$('wf-id').value.trim();renderVisualWorkflow();};}
  if($('wf-inputs')){$('wf-inputs').oninput=()=>{try{const parsed=JSON.parse($('wf-inputs').value||'{}');if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error();visualWorkflow.inputs=parsed;delete visualWorkflow._inputsError;}catch{visualWorkflow._inputsError=true;}renderVisualWorkflow();};}
  if($('wf-delete-btn'))$('wf-delete-btn').hidden=!workflowOrigin;
  if($('wf-kind'))$('wf-kind').onchange=populateWfPalette;
  function syncWorkflowFields(){if($('wf-name'))$('wf-name').value=visualWorkflow.name||'automatiX Agent Workflow';if($('wf-description'))$('wf-description').value=visualWorkflow.description||'';if($('wf-id'))$('wf-id').value=visualWorkflow.id||'';if($('wf-inputs'))$('wf-inputs').value=JSON.stringify(visualWorkflow.inputs||{},null,2);if($('wf-delete-btn'))$('wf-delete-btn').hidden=!workflowOrigin;}
  if($('wf-load'))$('wf-load').onchange=()=>{const v=$('wf-load').value;if(!v)return;$('wf-load').value='';if(v.startsWith('tpl:')&&WF_TEMPLATES[v]){const t=WF_TEMPLATES[v];workflowOrigin=null;visualWorkflow={id:t.id+'-'+Date.now().toString(36).slice(-4),name:t.name,description:'',inputs:{},nodes:JSON.parse(JSON.stringify(t.nodes))};syncWorkflowFields();selectedWfNodeId=visualWorkflow.nodes[0]?.id||null;renderVisualWorkflow();}else if(v.startsWith('wf:')){const path=v.slice(3),item=(browserCatalog?.workflows||[]).find(w=>w.path===path&&w.source==='workspace'&&w.visual===true);if(item)post('loadVisualWorkflow',{id:item.id,path:item.path,expectedHash:item.expectedHash});}};
  populateWfLoad();
  if($('wf-new-btn'))$('wf-new-btn').onclick=()=>{workflowOrigin=null;visualWorkflow={id:'visual-workflow-'+Date.now().toString(36),name:'automatiX Agent Workflow',description:'',inputs:{},nodes:[]};syncWorkflowFields();selectedWfNodeId=null;renderVisualWorkflow();};
  if($('wf-import'))$('wf-import').onchange=async e=>{const file=e?.target?.files?.[0];if(!file)return;try{if(file.size>64*1024)throw Error('Workflow files are limited to 64 KiB.');const raw=JSON.parse(await file.text());visualWorkflow=parseWorkflowImport(raw);workflowOrigin=null;selectedWfNodeId=visualWorkflow.nodes[0]?.id||null;syncWorkflowFields();renderVisualWorkflow();}catch(err){const v=$('wf-validation');if(v){v.hidden=false;v.textContent='Could not import workflow JSON: '+err.message;}}e.target.value='';};
  if($('wf-export-btn'))$('wf-export-btn').onclick=()=>{const clean={...visualWorkflow,nodes:visualWorkflow.nodes.map(({_rawArgs,_argsError,...n})=>n)};const url=URL.createObjectURL(new Blob([JSON.stringify(clean,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=(clean.id||'workflow')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),0);};
  if($('wf-export-automatix-btn'))$('wf-export-automatix-btn').onclick=()=>{try{if(!visualWorkflow.nodes.length||visualWorkflow.nodes.some(n=>n.kind!=='agent'))throw Error('Export to automatiX supports Agent nodes only.');const nodes=[{id:'trigger',type:'trigger',name:'Manual trigger',x:0,y:0,config:{data:'[{}]'}},...visualWorkflow.nodes.map((n,i)=>{const a=n.args||{};return{id:n.id,type:'agent',name:n.label||n.id,x:280+(i%4)*280,y:Math.floor(i/4)*180,config:{agentProfileId:n.ref||a.agentProfileId||'planner',agentName:a.agentName||n.label||'Planner',agentRole:a.agentRole||'Agent',agentInstructions:a.agentInstructions||'',prompt:a.prompt||'Complete this task: {{ item }}',skillRefs:a.skillRefs||'[]',modelProfileId:a.modelProfileId||'',modelProfileRevision:a.modelProfileRevision||'',toolIds:a.toolIds||'[]',allowEdits:a.allowEdits===true,allowCommands:a.allowCommands===true,maxSteps:Number.isInteger(a.maxSteps)?a.maxSteps:12,maxToolCalls:Number.isInteger(a.maxToolCalls)?a.maxToolCalls:12,timeout:Number.isInteger(a.timeout)?a.timeout:120000,resultKey:'agent',keepInput:true}}})],edges=[];for(const n of visualWorkflow.nodes){const deps=(n.dependsOn||[]).filter(id=>visualWorkflow.nodes.some(x=>x.id===id));if(!deps.length)edges.push({id:'e_trigger_'+n.id,source:'trigger',target:n.id,port:'out'});for(const dep of deps)edges.push({id:'e_'+dep+'_'+n.id,source:dep,target:n.id,port:'out'});}const bundle={version:1,name:(visualWorkflow.name||'Agent workflow').slice(0,150),description:'Review inputs and permissions before running.',nodes,edges};const url=URL.createObjectURL(new Blob([JSON.stringify(bundle,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=(bundle.name||'workflow').replace(/[^A-Za-z0-9_-]+/g,'-')+'.automatextix.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),0);}catch(error){const v=$('wf-validation');if(v){v.hidden=false;v.textContent=error.message;}}};
  if($('wf-delete-btn'))$('wf-delete-btn').onclick=()=>{if(workflowOrigin)post('deleteVisualWorkflow',{id:visualWorkflow.id,path:workflowOrigin.path,expectedHash:workflowOrigin.expectedHash});};
  if($('wf-add-btn'))$('wf-add-btn').onclick=()=>{const kind=$('wf-kind')?.value||'tool',ref=$('wf-ref')?.value||kind,prev=visualWorkflow.nodes.at(-1);const id='n'+(visualWorkflow.nodes.length+1)+'_'+Date.now().toString(36).slice(-4);visualWorkflow.nodes.push({id,kind,ref,label:ref,args:{},dependsOn:prev?[prev.id]:[]});selectedWfNodeId=id;renderVisualWorkflow();$('wf-inspector')?.querySelector?.('input')?.focus?.();};
  if($('wf-save-btn'))$('wf-save-btn').onclick=()=>{if(workflowSavePending)return;const button=$('wf-save-btn'),clean={...visualWorkflow,nodes:visualWorkflow.nodes.map(({_rawArgs,_argsError,...n})=>n)};workflowSavePending=true;button.disabled=true;button.dataset.originalText=button.textContent;button.textContent='Saving…';button.setAttribute('aria-busy','true');post('saveVisualWorkflow',{workflow:clean,path:workflowOrigin?.path||null,expectedHash:workflowOrigin?.expectedHash||null});};
  if($('wf-draft-btn'))$('wf-draft-btn').onclick=()=>{if($('workflow-drawer'))$('workflow-drawer').hidden=true;const clean={...visualWorkflow,nodes:visualWorkflow.nodes.map(({_rawArgs,_argsError,...n})=>n)};post('draftVisualWorkflow',{workflow:clean});};
 if($('reviewer-btn'))$('reviewer-btn').onclick=toggleReviewerDrawer;
 if($('reviewer-pill'))$('reviewer-pill').onclick=toggleReviewerDrawer;
 if($('run-review-btn'))$('run-review-btn').onclick=()=>post('runParallelReview');
 if($('cancel-review-btn'))$('cancel-review-btn').onclick=()=>post('cancelParallelReview');
 if($('draft-fixes-btn'))$('draft-fixes-btn').onclick=()=>{if($('reviewer-drawer'))$('reviewer-drawer').hidden=true;post('draftReviewerFixes');};
 function renderParallelReview(pr){
  const body=$('reviewer-body'),dot=$('reviewer-dot'),pill=$('reviewer-pill'),runBtn=$('run-review-btn'),cancelBtn=$('cancel-review-btn'),fixBtn=$('draft-fixes-btn');
  const st=pr?.status||'idle',rev=pr?.review||null;
  if(dot){dot.hidden=st==='idle';dot.className='reviewer-dot '+st;}
  if(pill){pill.textContent=st==='running'?'Reviewer: running…':st==='approve'?'Reviewer: approved':st==='revise'?`Reviewer: revise (${rev?.findings?.length||0})`:st==='error'?'Reviewer: error':'Reviewer: idle';pill.className='pill-btn review-'+st;}
  if(runBtn)runBtn.disabled=st==='running'||!session;
  if(cancelBtn)cancelBtn.hidden=st!=='running';
  if(fixBtn)fixBtn.hidden=!(rev&&rev.findings?.length);
  if(!body)return;
  body.replaceChildren();
  if(st==='running'){const p=document.createElement('p');p.className='session-meta';p.textContent='Running independent parallel review in isolated context…';body.append(p);return;}
  if(pr?.error){const p=document.createElement('p');p.className='reviewer-error';p.textContent=pr.error;body.append(p);}
  if(!rev){if(!pr?.error){const p=document.createElement('p');p.className='session-meta';p.textContent='Runs in a separate read-only context to audit changes, diagnostics, and evidence.';body.append(p);}return;}
  const head=document.createElement('div');head.className='reviewer-head';
  const badge=document.createElement('span');badge.className='browser-badge review-badge-'+rev.verdict;badge.textContent=rev.verdict==='approve'?'APPROVED':'NEEDS REVISION';
  const meta=document.createElement('span');meta.className='session-meta';meta.textContent=(rev.model?rev.model+' · ':'')+(rev.findings?.length||0)+' finding(s)';
  head.append(badge,meta);
  const sum=document.createElement('p');sum.className='reviewer-summary';sum.textContent=rev.summary;
  body.append(head,sum);
  for(const f of rev.findings||[]){
   const row=document.createElement('div');row.className='browser-row';
   const top=document.createElement('div');top.className='browser-top';
   const sev=document.createElement('span');sev.className='browser-badge sev-'+f.severity;sev.textContent=f.severity.toUpperCase();
   const msg=document.createElement('div');msg.className='reviewer-finding-msg';msg.textContent=f.message;
   top.append(sev,msg);row.append(top);
   if(f.path){const loc=document.createElement('button');loc.type='button';loc.className='mini-btn reviewer-loc';loc.textContent=f.path+(f.line?':'+f.line:'');loc.onclick=()=>post('inspect',{path:f.path});row.append(loc);}
   body.append(row);
  }
 }
 function discardBrowserDraft(){if(browserEditorDraft?.dirty&&!window.confirm('Discard your unsaved resource changes?'))return false;browserEditorDraft=null;skillSeed=null;editingResourceKey=null;return true;}
 function confirmBrowserDrawerExit(){const drawer=$('browser-drawer');return !drawer||drawer.hidden||discardBrowserDraft();}
 function activateBrowserTab(tab,{focus=false,render=true}={}){const tabs=[...($('browser-tabs')?.querySelectorAll?.('[role=tab]')||[])],button=tabs.find(item=>item.dataset.tab===tab);if(tab!==browserTab&&!discardBrowserDraft())return false;if(!button){browserTab=tab;if(render)renderBrowser();return true;}browserTab=tab;for(const item of tabs){const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;}$('browser-list')?.setAttribute('aria-labelledby',button.id);if(render)renderBrowser();if(focus)button.focus();return true;}
 if($('browser-tabs')){$('browser-tabs').onclick=e=>{const tab=e?.target?.closest?.('[role=tab]')?.dataset?.tab;if(tab)activateBrowserTab(tab);};$('browser-tabs').onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const tabs=[...$('browser-tabs').querySelectorAll('[role=tab]')],index=tabs.indexOf(document.activeElement);if(index<0)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;activateBrowserTab(tabs[next].dataset.tab,{focus:true});};}
 if($('browser-filter'))$('browser-filter').oninput=()=>renderBrowser();
 if($('browser-new-skill'))$('browser-new-skill').onclick=()=>{if(!discardBrowserDraft())return;if(!activateBrowserTab('skills',{render:false}))return;editingResourceKey='skills:__new__';skillSeed={id:'',description:'',body:'## When to use\n\n## Procedure\n\n## Verification\n'};browserEditorDraft={key:editingResourceKey,id:'',description:'',content:skillSeed.body,dirty:false};renderBrowser();};
 if($('browser-import-skill'))$('browser-import-skill').onchange=async e=>{const file=e?.target?.files?.[0];if(!file)return;try{if(file.size>64*1024)throw Error('Skill files are limited to 64 KiB.');const raw=await file.text(),front=/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);let id=file.name.replace(/\.md$/i,'').toLowerCase().replace(/[^a-z0-9._-]+/g,'-'),description='',body=raw;if(front){for(const line of front[1].split(/\r?\n/)){const m=/^(name|description)\s*:\s*(.*)$/.exec(line);if(!m)continue;let value=m[2].trim();if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1);if(m[1]==='name')id=value;else description=value;}body=raw.slice(front[0].length);}if(!discardBrowserDraft())return;if(!activateBrowserTab('skills',{render:false}))return;skillSeed={id,description,body:body.trim()};editingResourceKey='skills:__new__';browserEditorDraft={key:editingResourceKey,id,description,content:body.trim(),dirty:false};renderBrowser();}catch(err){const list=$('browser-list');if(list){const msg=document.createElement('p');msg.className='session-meta';msg.textContent='Could not import skill: '+err.message;list.prepend(msg);}}e.target.value='';};
 if($('create-snapshot'))$('create-snapshot').onclick=()=>{if(pendingSnapshotCreate)return;pendingSnapshotCreate=true;const button=$('create-snapshot');button.disabled=true;button.dataset.originalText=button.textContent;button.textContent='Creating…';button.setAttribute('aria-busy','true');post('createSnapshot');};
 function renderSkillEditor(item=null){
  const form=document.createElement('div');form.className='browser-editor skill-authoring';
  const isNew=!item,key=item?item.category+':'+item.id:'skills:__new__',id=document.createElement('input'),desc=document.createElement('input'),content=document.createElement('textarea');
  if(browserEditorDraft?.key!==key)browserEditorDraft={key,id:isNew?(skillSeed?.id||''):item.id,description:isNew?(skillSeed?.description||''):item.description||'',content:isNew?(skillSeed?.body||''):item.content||'',dirty:false};
  id.type='text';id.value=browserEditorDraft.id;id.placeholder='skill-id';id.setAttribute('aria-label','Skill ID');id.readOnly=!isNew;
  desc.type='text';desc.value=browserEditorDraft.description;desc.placeholder='Short description used for skill discovery';desc.setAttribute('aria-label','Skill description');
  content.value=browserEditorDraft.content;content.placeholder='Write clear prerequisites, steps, verification and pitfalls';content.setAttribute('aria-label','Skill instructions');content.rows=14;
  desc.maxLength=1000;
  const validation=document.createElement('p');validation.id='skill-editor-validation';validation.className='skill-editor-validation';validation.setAttribute('role','status');validation.setAttribute('aria-live','polite');validation.setAttribute('aria-atomic','true');
  const syncDraft=()=>{browserEditorDraft={key,id:id.value,description:desc.value,content:content.value,dirty:true};if(isNew)skillSeed={id:id.value,description:desc.value,body:content.value};};desc.oninput=content.oninput=()=>syncDraft();if(isNew)id.oninput=()=>syncDraft();
  const note=document.createElement('p');note.className='session-meta';note.textContent=isNew?'Skills are saved as workspace SKILL.md files. Imported text stays inert until you review and choose to use it.':'Editing writes the workspace SKILL.md file with a stale-file check.';
  const actions=document.createElement('div');actions.className='snapshot-actions';
  const save=document.createElement('button');save.type='button';save.className='mini-btn';save.textContent='Save skill';save.setAttribute('aria-label',`Save skill ${id.value||'draft'}`);save.onclick=()=>{syncDraft();const problems=skillDraftProblems();if(problems.length){validation.textContent=problems[0].message;validation.classList.add('is-error');problems[0].field.focus();return;}beginBrowserSave(form,save,validation,'saveWorkspaceSkill',{id:id.value.trim(),path:item?.path||null,expectedHash:item?.expectedHash||null,description:desc.value,content:content.value});};actions.append(save);
  const exp=document.createElement('button');exp.type='button';exp.className='mini-btn';exp.textContent='Export SKILL.md';exp.onclick=()=>{const markdown=`---\nname: ${JSON.stringify(id.value.trim())}\ndescription: ${JSON.stringify(desc.value)}\n---\n\n${content.value.trim()}\n`;const url=URL.createObjectURL(new Blob([markdown],{type:'text/markdown'})),a=document.createElement('a');a.href=url;a.download=(id.value.trim()||'skill')+'.SKILL.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),0);};actions.append(exp);
  if(item?.source==='workspace'){const del=document.createElement('button');del.type='button';del.className='mini-btn';del.textContent='Delete skill';del.setAttribute('aria-label',`Delete workspace skill ${item.id}`);del.onclick=()=>post('deleteWorkspaceSkill',{id:item.id,path:item.path,expectedHash:item.expectedHash,hasUnsavedChanges:browserEditorDraft?.dirty===true});actions.append(del);}
  const cancel=document.createElement('button');cancel.type='button';cancel.className='mini-btn';cancel.textContent='Cancel';cancel.onclick=()=>{if(!discardBrowserDraft())return;renderBrowser();};actions.append(cancel);
  function skillDraftProblems(){const markdown=`---\nname: ${JSON.stringify(id.value.trim())}\ndescription: ${JSON.stringify(desc.value)}\n---\n\n${content.value.trim()}\n`,bytes=new TextEncoder().encode(markdown).length;return !/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(id.value.trim())?[{field:id,message:'Skill ID must use 1–80 letters, numbers, dots, underscores or hyphens.'}]:!desc.value.trim()||desc.value.length>1000?[{field:desc,message:'Skill description must contain 1–1000 characters.'}]:!content.value.trim()||bytes>65536?[{field:content,message:!content.value.trim()?'Skill instructions must contain text.':'The complete SKILL.md file must stay within 64 KB.'}]:[];}
  const refreshValidation=()=>{const hasDraftInput=!!(id.value.trim()||desc.value.trim()||content.value.trim()),problems=hasDraftInput?skillDraftProblems():[],problem=problems[0];validation.textContent=hasDraftInput?(problem?.message||'Skill draft is ready to save.'):'Enter a skill ID, short description and instructions to enable Save.';validation.classList.toggle('is-error',hasDraftInput&&problems.length>0);for(const field of [id,desc,content]){const invalid=hasDraftInput&&problems.some(item=>item.field===field);field.setAttribute('aria-invalid',String(invalid));if(problem?.field===field)field.setAttribute('aria-describedby',validation.id);else field.removeAttribute('aria-describedby');}save.disabled=!hasDraftInput||problems.length>0;save.setAttribute('aria-label',`Save skill ${id.value||'draft'}`);};
  const updateSkillDraft=()=>{syncDraft();refreshValidation();};desc.oninput=content.oninput=updateSkillDraft;if(isNew)id.oninput=updateSkillDraft;form.append(note,id,desc,content,validation,actions);refreshValidation();return form;
 }
 function renderBrowser(){
  const list=$('browser-list');if(!list)return;
  list.replaceChildren();
  const q=String($('browser-filter')?.value||'').trim().toLowerCase();
  const items=(browserCatalog?.[browserTab]||[]).filter(it=>!q||it.title.toLowerCase().includes(q)||it.description.toLowerCase().includes(q)||it.content.toLowerCase().includes(q));
  const creatingSkill=browserTab==='skills'&&editingResourceKey==='skills:__new__';if(creatingSkill)list.append(renderSkillEditor());
  if(!items.length){const empty=document.createElement('p');empty.className='session-meta';empty.setAttribute('role','status');empty.setAttribute('aria-live','polite');empty.textContent=q?`No ${browserTab} items match “${q}”.`:`No ${browserTab} items in this workspace yet.`;if(!creatingSkill)list.append(empty);return;}
  for(const item of items){
   const key=item.category+':'+item.id;
   const row=document.createElement('div');row.className='browser-row'+(item.disabled?' is-disabled':'');
   const top=document.createElement('div');top.className='browser-top';
   const info=document.createElement('div');info.className='snapshot-info';
   const title=document.createElement('div');title.className='session-title';title.textContent=item.title;
   const desc=document.createElement('div');desc.className='session-meta';desc.textContent=item.description||item.source||'';
   const badges=document.createElement('div');badges.className='browser-badges';
   for(const [lbl,cls]of [[item.source,''],[item.disabled?'disabled':null,''],[item.edited?'edited':''],[item.active?'active':'active']].filter(([x])=>x)){
    const b=document.createElement('span');b.className='browser-badge'+(cls?' '+cls:'');b.textContent=lbl;badges.append(b);
   }
   info.append(title,desc,badges);
   const acts=document.createElement('div');acts.className='snapshot-actions';
   if(item.category==='agents'&&!item.disabled){
    const useBtn=document.createElement('button');useBtn.type='button';useBtn.className='mini-btn';useBtn.textContent=item.active?'Active':'Use';useBtn.setAttribute('aria-label',`${item.active?'Active agent':'Use agent'} ${item.title}`);useBtn.onclick=()=>post('setSessionAgent',{name:item.id});acts.append(useBtn);
   }
   const tog=document.createElement('button');tog.type='button';tog.className='mini-btn';tog.dataset.resourceToggle='true';tog.dataset.resourceToggleKey=key;tog.textContent=item.disabled?'Enable':'Disable';tog.disabled=!!pendingResourceToggle;tog.setAttribute('aria-label',`${item.disabled?'Enable':'Disable'} ${item.category} ${item.title}`);if(pendingResourceToggle?.key===key){tog.textContent=(item.disabled?'Enabling':'Disabling')+'…';tog.setAttribute('aria-busy','true');}tog.onclick=()=>{if(pendingResourceToggle)return;pendingResourceToggle={key,button:tog,buttonText:tog.textContent};for(const button of document.querySelectorAll('[data-resource-toggle]'))button.disabled=true;tog.textContent=(item.disabled?'Enabling':'Disabling')+'…';tog.setAttribute('aria-busy','true');post('toggleResource',{category:item.category,id:item.id});};acts.append(tog);
   if(item.category==='workflows'&&item.source==='workspace'&&item.path?.endsWith('.json')&&item.visual){
    const openWf=document.createElement('button');openWf.type='button';openWf.className='mini-btn';openWf.textContent='Open visual editor';openWf.setAttribute('aria-label',`Open workflow ${item.title} in visual editor`);openWf.onclick=()=>{if(!discardBrowserDraft())return;drawerReturnFocus=$('workflow-btn');if($('browser-drawer'))$('browser-drawer').hidden=true;if($('workflow-drawer'))$('workflow-drawer').hidden=false;populateWfPalette();const selector=$('wf-load');if(selector){selector.value='wf:'+item.path;selector.onchange?.();}focusDrawer('workflow-drawer');};acts.append(openWf);
    const deleteWf=document.createElement('button');deleteWf.type='button';deleteWf.className='mini-btn';deleteWf.textContent='Delete';deleteWf.setAttribute('aria-label',`Delete workflow ${item.title}`);deleteWf.onclick=()=>post('deleteVisualWorkflow',{id:item.id,path:item.path,expectedHash:item.expectedHash});acts.append(deleteWf);
   }
   if(item.editable&&!(item.category==='workflows'&&item.source==='workspace')){
    const edBtn=document.createElement('button');edBtn.type='button';edBtn.className='mini-btn';edBtn.textContent=editingResourceKey===key?'Close':'Edit';edBtn.setAttribute('aria-label',`${editingResourceKey===key?'Close editor for':'Edit'} ${item.category} ${item.title}`);edBtn.onclick=()=>{if(editingResourceKey===key){if(!discardBrowserDraft())return;}else{if(!discardBrowserDraft())return;editingResourceKey=key;browserEditorDraft={key,id:item.id,description:item.description||'',content:item.content||'',dirty:false};}renderBrowser();};acts.append(edBtn);
   }
   top.append(info,acts);row.append(top);
   if(editingResourceKey===key&&item.editable&&item.category==='skills'&&item.source==='workspace'){row.append(renderSkillEditor(item));list.append(row);continue;}
   if(editingResourceKey===key&&item.editable){
    const form=document.createElement('div');form.className='browser-editor';
    if(browserEditorDraft?.key!==key)browserEditorDraft={key,description:item.description||'',content:item.content||'',dirty:false};
    const validation=document.createElement('p');validation.id='resource-editor-status';validation.className='session-meta';validation.setAttribute('role','status');validation.setAttribute('aria-live','polite');
    const dIn=document.createElement('input');dIn.type='text';dIn.value=browserEditorDraft.description;dIn.placeholder='Description / title';dIn.setAttribute('aria-label',`${item.category} description`);dIn.setAttribute('aria-describedby',validation.id);
    const cIn=document.createElement('textarea');cIn.value=browserEditorDraft.content;cIn.placeholder='Content / instructions';cIn.setAttribute('aria-label',`${item.category} content`);cIn.setAttribute('aria-describedby',validation.id);
    const syncDraft=()=>{browserEditorDraft={key,description:dIn.value,content:cIn.value,dirty:true};};dIn.oninput=cIn.oninput=syncDraft;
    const edActs=document.createElement('div');edActs.className='snapshot-actions';
    const saveBtn=document.createElement('button');saveBtn.type='button';saveBtn.className='mini-btn';saveBtn.textContent='Save';saveBtn.setAttribute('aria-label',`Save changes to ${item.category} ${item.title}`);saveBtn.onclick=()=>beginBrowserSave(form,saveBtn,validation,'editResource',{category:item.category,id:item.id,source:item.source,revision:item.revision,description:dIn.value,content:cIn.value});
    edActs.append(saveBtn);
    if(item.edited){const rst=document.createElement('button');rst.type='button';rst.className='mini-btn';rst.textContent='Reset';rst.onclick=()=>{if(!discardBrowserDraft())return;post('resetResourceEdit',{category:item.category,id:item.id});};edActs.append(rst);}
    const cancelBtn=document.createElement('button');cancelBtn.type='button';cancelBtn.className='mini-btn';cancelBtn.textContent='Cancel';cancelBtn.onclick=()=>{if(!discardBrowserDraft())return;renderBrowser();};
    edActs.append(cancelBtn);
    form.append(dIn,cIn,validation,edActs);row.append(form);
   }
   list.append(row);
  }
 }
 function renderSnapshots(items){
  const list=$('snapshots-list');if(!list)return;
  const focused=list.contains?.(document.activeElement)?document.activeElement:null;
  const focusSnapshot=focused?{id:focused.dataset.snapshotId||'',action:focused.dataset.snapshotAction||''}:null;
  list.replaceChildren();
  if(!items?.length){const empty=document.createElement('p');empty.className='session-meta';empty.textContent='No snapshots yet.';list.append(empty);if(focusSnapshot)$('create-snapshot')?.focus({preventScroll:true});return;}
  for(const item of items){
   const row=document.createElement('div');row.className='snapshot-row';row.dataset.snapshotId=item.id;
   const info=document.createElement('div');info.className='snapshot-info';
   const title=document.createElement('div');title.className='session-title';title.textContent=item.label||'Snapshot';
   const meta=document.createElement('div');meta.className='session-meta';meta.textContent=(item.fileCount??0)+' files'+(item.createdAt?' · '+new Date(item.createdAt).toLocaleTimeString():'');
   info.append(title,meta);
   const acts=document.createElement('div');acts.className='snapshot-actions';
   const label=item.label||'Snapshot';
   const rb=document.createElement('button');rb.type='button';rb.className='mini-btn';rb.textContent='Rollback';rb.dataset.snapshotId=item.id;rb.dataset.snapshotAction='rollback';rb.setAttribute('aria-label',`Rollback to snapshot ${label}`);rb.title=`Restore workspace files from “${label}”.`;rb.onclick=()=>{post('rollbackSnapshot',{id:item.id});$('snapshots-drawer').hidden=true;};
   const del=document.createElement('button');del.type='button';del.className='mini-btn';del.textContent='Delete';del.dataset.snapshotId=item.id;del.dataset.snapshotAction='delete';del.setAttribute('aria-label',`Delete snapshot ${label}`);del.title=`Delete snapshot “${label}”.`;del.onclick=()=>post('deleteSnapshot',{id:item.id,label});
   acts.append(rb,del);row.append(info,acts);list.append(row);
  }
  if(focusSnapshot){const replacement=[...list.querySelectorAll('[data-snapshot-id][data-snapshot-action]')].find(item=>item.dataset.snapshotId===focusSnapshot.id&&item.dataset.snapshotAction===focusSnapshot.action);(replacement||$('create-snapshot'))?.focus({preventScroll:true});}
 }
 function renderSessions(items){
  const list=$('sessions-list');if(!list)return;
  const active=document.activeElement,focusedSessionId=(active&&[...(list.querySelectorAll?.('.session-item')||[])].includes(active)?active.dataset.sessionId||'':'')||pendingSessionFocusId;
  if(Array.isArray(items)){sessionItems=items;updateConversationControls();}
  list.replaceChildren();
  const all=sessionItems,query=($('sessions-filter')?.value||'').trim().toLocaleLowerCase(),visible=all.filter(item=>`${item.label} ${item.description} ${item.id} ${item.status||''} ${item.pendingQuestion||''} ${item.lastSavedCompletion||''}`.toLocaleLowerCase().includes(query));
  const count=$('sessions-count');if(count)count.textContent=sessionLoading?'Loading selected session…':all.length?`${visible.length} of ${all.length} saved ${all.length===1?'session':'sessions'}`:'Sessions are saved automatically';
  if(!all.length||!visible.length){const empty=document.createElement('p');empty.className='session-meta';empty.textContent=all.length?'No saved sessions match this search.':'No saved sessions yet. Start a task and it will appear here.';list.append(empty);if(all.length&&query){const clear=document.createElement('button');clear.type='button';clear.className='mini-btn';clear.textContent='Clear search';clear.setAttribute('aria-label','Clear saved session search and show all sessions');clear.onclick=()=>{$('sessions-filter').value='';renderSessions();$('sessions-filter')?.focus({preventScroll:true});};list.append(clear);}if(focusedSessionId&&!sessionLoading)$('sessions-filter')?.focus({preventScroll:true});if(!sessionLoading)pendingSessionFocusId='';return;}
  for(const item of visible){
   const btn=document.createElement('button');btn.type='button';btn.className='session-item'+(item.id===session?' active':'');btn.dataset.sessionId=item.id;
   btn.disabled=sessionLoading;
   if(item.id===session)btn.setAttribute('aria-current','true');
   const stateLabel=item.status==='complete'?'Completed':item.status==='waiting'?'Waiting for input':item.status==='paused'?'Paused':item.status||'Saved';
   const contextLabel=item.pendingQuestion?`Needs your answer: ${item.pendingQuestion}`:item.lastSavedCompletion||'';
   btn.setAttribute('aria-label',[item.label||'Untitled session',item.current?'Current session':'',stateLabel,item.description||'',contextLabel].filter(Boolean).join('. '));
   const top=document.createElement('span');top.className='session-top';
   const title=document.createElement('span');title.className='session-title';title.textContent=item.label||'Untitled session';title.title=title.textContent;
   const badge=document.createElement('span');badge.className='session-badge '+(item.status==='complete'?'complete':item.status==='waiting'?'waiting':item.status==='paused'?'paused':'');badge.textContent=(item.current?'Current · ':'')+(item.status==='complete'?'Completed':item.status==='waiting'?'Waiting for input':item.status==='paused'?'Paused':item.status||'Saved');top.append(title,badge);
   const meta=document.createElement('span');meta.className='session-meta';meta.textContent=item.description||'';if(meta.textContent)meta.title=meta.textContent;
   btn.append(top,meta);
   if(item.pendingQuestion){const question=document.createElement('span');question.className='session-context';question.textContent='Needs your answer: '+item.pendingQuestion;question.title=question.textContent;btn.append(question);}
   else if(item.lastSavedCompletion){const completed=document.createElement('span');completed.className='session-context';completed.textContent=item.lastSavedCompletion;completed.title=completed.textContent;btn.append(completed);}
   btn.onclick=()=>{pendingSessionFocusId=item.id;post('selectSession',{id:item.id});};
   list.append(btn);
  }
  if(focusedSessionId&&!sessionLoading){const replacement=[...list.querySelectorAll('.session-item')].find(item=>item.dataset.sessionId===focusedSessionId&&!item.disabled);if(replacement){replacement.focus({preventScroll:true});replacement.scrollIntoView?.({block:'nearest'});}else $('sessions-filter')?.focus({preventScroll:true});pendingSessionFocusId='';}
 }
 const splitter=$('splitter');
 if(splitter&&typeof window.addEventListener==='function'){
  const goal=$('goal'),minHeight=44;
  let dragStartY=0,startHeight=0;
  const maxHeight=()=>Math.max(minHeight,Math.round((window.innerHeight||600)*0.6));
  const setHeight=value=>{const height=Math.max(minHeight,Math.min(maxHeight(),Math.round(value)));if(goal.style)goal.style.height=height+'px';splitter.setAttribute('aria-valuenow',String(height));splitter.setAttribute('aria-valuemax',String(maxHeight()));splitter.setAttribute('aria-valuetext',`${height} pixels`);};
  setHeight(goal.offsetHeight||minHeight);
  window.addEventListener('resize',()=>setHeight(goal.offsetHeight||minHeight));
  const onMove=e=>{
   setHeight(startHeight+(dragStartY-e.clientY));
  };
  const onUp=()=>{
   splitter.classList?.remove('dragging');
   window.removeEventListener?.('pointermove',onMove);
   window.removeEventListener?.('pointerup',onUp);
   window.removeEventListener?.('pointercancel',onUp);
  };
  splitter.onpointerdown=e=>{
   dragStartY=e.clientY;startHeight=$('goal').offsetHeight||44;
   splitter.classList?.add('dragging');
   window.addEventListener?.('pointermove',onMove);
   window.addEventListener?.('pointerup',onUp);
   window.addEventListener?.('pointercancel',onUp);
  };
  splitter.onkeydown=e=>{
   const step=e.shiftKey?64:16,current=goal.offsetHeight||minHeight;
   if(e.key==='ArrowUp')setHeight(current+step);
   else if(e.key==='ArrowDown')setHeight(current-step);
   else if(e.key==='Home')setHeight(minHeight);
   else if(e.key==='End')setHeight(maxHeight());
   else return;
   e.preventDefault();
  };
 }
 $('form').onsubmit=e=>{e.preventDefault();if(followupAccepted)clearFollowups();run(false);};
 $('resume').onclick=()=>run(true);
 $('stop').onclick=()=>post('stop');
 $('pause').onclick=()=>post('pause');
 for(const b of document.querySelectorAll('[data-prompt]'))b.onclick=()=>{const g=$('goal');if(g.value.trim()&&!confirm('Replace your current draft with this example prompt?')){g.focus();return;}g.value=b.dataset.prompt||'';saveDraft();const empty=$('empty-state');if(empty)empty.hidden=true;g.focus();const insertion=g.value.search(/(?:Bug|Feature|Task|Goal):\s*$/m);const position=insertion>=0?insertion+g.value.slice(insertion).indexOf(':')+1:g.value.length;g.setSelectionRange?.(position,position);};
 const more=$('more-actions'),menu=$('actions-menu');
 if(more&&menu){const closeActionsMenu=()=>{menu.hidden=true;more.setAttribute('aria-expanded','false');};more.onclick=()=>{menu.hidden=!menu.hidden;more.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)menu.querySelector('[role="menuitem"]:not(:disabled)')?.focus?.();};menu.onkeydown=e=>{const items=[...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')],index=items.indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();closeActionsMenu();more.focus();return;}if(!items.length||index<0)return;if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items[next].focus();};menu.onfocusout=e=>{if(!menu.contains(e.relatedTarget)&&e.relatedTarget!==more)closeActionsMenu();};more.onblur=e=>{if(!menu.contains(e.relatedTarget))closeActionsMenu();};document.addEventListener?.('click',e=>{if(!menu.contains(e.target)&&e.target!==more)closeActionsMenu();});}
 const drawerCommands={openSessions:['sessions-drawer','listSessions'],openSnapshots:['snapshots-drawer','listSnapshots'],openBrowser:['browser-drawer','listResources'],openWorkflow:['workflow-drawer','listResources'],openReviewer:['reviewer-drawer',null]};
 const drawerIds=['sessions-drawer','snapshots-drawer','browser-drawer','reviewer-drawer','workflow-drawer','multi-agent-drawer'];
 const reviewerDrawer=$('reviewer-drawer'),reviewerPill=$('reviewer-pill');
 if(reviewerDrawer&&reviewerPill){const syncReviewerExpanded=()=>reviewerPill.setAttribute('aria-expanded',String(!reviewerDrawer.hidden));syncReviewerExpanded();if(typeof MutationObserver==='function')new MutationObserver(syncReviewerExpanded).observe(reviewerDrawer,{attributes:true,attributeFilter:['hidden']});}
 const closeDrawer=id=>{const drawer=$(id);if(!drawer||drawer.hidden||id==='browser-drawer'&&!discardBrowserDraft())return false;drawer.hidden=true;if(id==='reviewer-drawer')$('reviewer-pill')?.setAttribute('aria-expanded','false');const target=drawerReturnFocus?.isConnected&&!drawerReturnFocus.disabled&&drawerReturnFocus.getClientRects().length?drawerReturnFocus:more;drawerReturnFocus=null;target?.focus?.();return true;};
 for(const id of drawerIds){const drawer=$(id),header=drawer?.querySelector?.('.sessions-header');if(!drawer||!header)continue;const close=document.createElement('button');close.type='button';close.className='mini-btn drawer-close';close.textContent='Close';close.setAttribute('aria-label',`Close ${drawer.getAttribute('aria-label')||'panel'}`);close.onclick=()=>closeDrawer(id);header.append(close);}
 document.addEventListener?.('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;for(const id of drawerIds){const drawer=$(id);if(drawer&&!drawer.hidden&&drawer.contains(document.activeElement)){e.preventDefault();closeDrawer(id);return;}}const outputInspector=$('output-inspector');if(outputInspector&&!outputInspector.hidden&&outputInspector.contains(document.activeElement)){e.preventDefault();$('output-close')?.click?.();}});
 if(menu)menu.onclick=e=>{const item=e.target?.closest?.('[role="menuitem"]'),command=item?.dataset?.command||e.target?.dataset?.command,entry=drawerCommands[command];if(entry&&command!=='openBrowser'&&!confirmBrowserDrawerExit())return;if(!entry&&['newSession','resetAll'].includes(command)&&!confirmBrowserDrawerExit())return;menu.hidden=true;more?.setAttribute('aria-expanded','false');if(!entry){if(command){if(command==='inspectOutput')outputInspectorReturnFocus=more;post(command);more?.focus?.();}return;}const [id,load]=entry;drawerReturnFocus=more;for(const other of ['sessions-drawer','snapshots-drawer','browser-drawer','reviewer-drawer','workflow-drawer','multi-agent-drawer'])if($(other))$(other).hidden=true;$(id).hidden=false;$('reviewer-pill')?.setAttribute('aria-expanded',String(id==='reviewer-drawer'));if(load)post(load);if(command==='openWorkflow'){populateWfPalette();renderVisualWorkflow();}if(command==='openBrowser')renderBrowser();if(command==='openReviewer')renderParallelReview(parallelReview);focusDrawer(id);};
 $('web-response-review').onchange=()=>post('setWebResponseReview',{enabled:$('web-response-review').checked});
 for(const b of document.querySelectorAll('[data-command]')){if(menu?.contains(b))continue;b.onclick=()=>{const command=b.dataset.command;if(['newSession','resetAll'].includes(command)&&!confirmBrowserDrawerExit())return;post(command);};}

 window.addEventListener('message',({data})=>{
  if(!data||typeof data!=='object')return;
  if(data.kind==='state'){
   const planMode=data.sessionMode==='plan',modeMessage=planMode?'Plan mode is read-only. Edit and command permissions are ignored.':'';if(modeExplanation.hidden===planMode)modeExplanation.hidden=!planMode;if(modeExplanation.textContent!==modeMessage)modeExplanation.textContent=modeMessage;
   conversationTaskId=typeof data.conversationTaskId==='string'?data.conversationTaskId:'';conversationTasks=Array.isArray(data.conversationTasks)?data.conversationTasks.filter(item=>item&&typeof item.taskId==='string'&&typeof item.sessionId==='string'):[];
   if(data.multiAgentConfig){maConfig=data.multiAgentConfig;if($('multi-agent'))$('multi-agent').checked=!!maConfig.enabled;}if(typeof data.webResponseReview==='boolean')$('web-response-review').checked=data.webResponseReview;
   if(Array.isArray(data.slashCommands))slashCommands=data.slashCommands;
   if(Array.isArray(data.mentionSuggestions))mentionSuggestions=data.mentionSuggestions;
   for(const [key,text]of Object.entries(data.savedDrafts||{}))if(typeof text==='string'&&!Object.prototype.hasOwnProperty.call(drafts,key))drafts[key]=text;
   if(workspaceKey&&!sessionsRequested){sessionsRequested=true;post('listSessions');}
   running=!!data.running;preparing=!!data.preparing;sessionLoading=!!data.sessionLoading;const attachButton=$('attach'),attachReason=running?'Stop the active task before adding reference files.':preparing?'Wait for task preparation to finish before adding reference files.':'Attach images or text files';if(attachButton){attachButton.disabled=running||preparing;attachButton.title=attachReason;attachButton.setAttribute('aria-description',attachReason);}const nextSession=data.session||'';if(sessionLoading||session&&session!==nextSession)clearFollowups();session=nextSession;updateConversationControls();followupSessionEligible=!sessionLoading&&!running&&!preparing&&data.followupSuggestionsEligible===true&&data.session===session;if(!sessionLoading&&!running&&!preparing&&data.sessionStatus==='complete'&&data.followupSuggestionsSession===session&&followupSuggestionsSession!==session&&Array.isArray(data.followupSuggestions)&&data.followupSuggestions.length){followupSuggestions=data.followupSuggestions.filter(value=>typeof value==='string').slice(0,3);followupSuggestionsSession=session;followupIndex=-1;renderFollowupSuggestions();}else if(followupSessionEligible&&!followupSuggestions.length)renderFollowupSuggestions();
   if(data.session){if(typeof data.allowEdits==='boolean')$('edits').checked=data.allowEdits;if(typeof data.allowCommands==='boolean')$('commands').checked=data.allowCommands;permsInitialized=true;}else if(!permsInitialized){$('edits').checked=true;$('commands').checked=true;permsInitialized=true;}
   $('web-response-review').disabled=running||preparing||sessionLoading;if($('multi-agent'))$('multi-agent').disabled=running||preparing;if($('ma-save-btn'))$('ma-save-btn').disabled=running||preparing;const newSessionDisabledReason=running?'Stop the active task before starting a new session.':preparing?'Wait for task preparation to finish.':sessionLoading?'Wait for the selected session to finish loading.':'Start a new session';for(const id of ['new-session-top','sessions-new'])if($(id)){ $(id).disabled=running||preparing||sessionLoading;$(id).title=newSessionDisabledReason; }
   $('edits').disabled=running||preparing||!!session;$('commands').disabled=running||preparing||!!session;$('edits').title=session?'Permission is saved with this session. Start a new session to choose a different value.':'Allow workspace file edits';$('commands').title=session?'Permission is saved with this session. Start a new session to choose a different value.':'Allow command execution';$('attach').disabled=running||preparing;if($('new-session'))$('new-session').disabled=running||preparing;if($('sessions-btn'))$('sessions-btn').disabled=running||preparing;if($('snapshots-btn'))$('snapshots-btn').disabled=running||preparing;if($('browser-btn'))$('browser-btn').disabled=running||preparing;if($('create-snapshot'))$('create-snapshot').disabled=running||preparing||pendingSnapshotCreate;if($('reset-all'))$('reset-all').disabled=running||preparing;if($('mode-pill')){const mode=$('mode-pill'),isPlan=data.sessionMode==='plan';mode.textContent=isPlan?'Plan':'Build';mode.disabled=running||preparing;mode.classList?.toggle('is-plan',isPlan);mode.setAttribute('aria-label',`Execution mode: ${isPlan?'Plan':'Build'}`);mode.setAttribute('aria-pressed',String(isPlan));mode.title=mode.disabled?'Execution mode cannot change during an active run.':isPlan?'Plan mode is read-only. Switch to Build mode to use the configured session permissions.':'Build mode uses the configured session permissions. Switch to read-only Plan mode.';}if($('model-pill')){const model=typeof data.activeModel?.model==='string'?data.activeModel.model:'';$('model-pill').hidden=!model;$('model-pill').textContent=model?`Model · ${model}`:'';$('model-pill').title=model?`Active model reported by the provider: ${model}`:'The model name appears here when the provider reports it.';}if($('provider-select')){const select=$('provider-select'),choices=Array.isArray(data.modelProviderChoices)?data.modelProviderChoices:[];select.replaceChildren();for(const item of choices){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;option.title=item.description||item.label;select.append(option);}select.value=data.selectedModelProviderId||'default';select.disabled=!!data.running||!!data.preparing;select.setAttribute('aria-label',data.session?'Provider for this session':'Provider for new session');select.title=data.session?'Switch provider for this saved session. Changes apply on the next run/resume.':'Choose the provider for the next new session.';}if($('budget-pill')){const cb=data.contextBudget;$('budget-pill').hidden=!cb;if(cb)$('budget-pill').textContent=`${cb.events}/${cb.totalEvents} ev · ${Math.round(cb.characters/1000)}k/${Math.round(cb.originalCharacters/1000)}k`;}if($('tasks-pill')){const ts=Array.isArray(data.tasks)?data.tasks:[];const done=ts.filter(t=>t.status==='done'||t.status==='completed').length;$('tasks-pill').hidden=!ts.length;if(ts.length)$('tasks-pill').textContent=`Tasks ${done}/${ts.length}`;}if(Number.isInteger(data.maxInputCharacters)&&data.maxInputCharacters>0){maxInputCharacters=data.maxInputCharacters;$('goal').maxLength=maxInputCharacters;$('goal').setAttribute('aria-describedby','input-limit-hint');updateInputCount();}if(data.parallelReview)renderParallelReview(data.parallelReview);if(data.followupSuggestionsId===followupRequestId&&Array.isArray(data.followupSuggestions)){followupSuggestions=data.followupSuggestions.slice(0,3);followupIndex=-1;followupPreview=false;followupAccepted=false;renderFollowupSuggestions();}if($('compress-context')){const cc=$('compress-context');cc.disabled=running||preparing;cc.classList?.toggle('active',data.compactHistory!==false);cc.setAttribute('aria-pressed',String(data.compactHistory!==false));const cb=data.contextBudget;cc.title=cb?`Compress conversation context (${cb.events}/${cb.totalEvents} events · ${cb.characters}/${cb.originalCharacters} chars)`:'Compress conversation context';}
   $('spinner').hidden=!(running||preparing||sessionLoading);if(sessionLoading){const status=$('status');status.textContent='Loading selected session…';status.classList?.remove('has-error','is-actionable');delete status.dataset.failureText;delete status.dataset.localErrorText;}
   const refs=$('references');
   if(refs){refs.replaceChildren();for(const r of data.attachments||[]){const chip=document.createElement('span');chip.className='reference';const lbl=document.createElement('span');lbl.textContent=r.name+' · '+(r.mimeType?r.kind+' · '+r.bytes+'B':r.characters+' chars');const rm=document.createElement('button');rm.type='button';rm.textContent='×';rm.setAttribute('aria-label','Remove '+r.name);const removeReason=running?'Stop the active task before removing reference files.':preparing?'Wait for task preparation to finish before removing reference files.':`Remove reference ${r.name}`;rm.title=removeReason;rm.setAttribute('aria-description',removeReason);rm.disabled=running||preparing;rm.onclick=()=>post('removeAttachment',{name:r.name});chip.append(lbl,rm);refs.append(chip);}}
   const nextKey=typeof data.workspaceKey==='string'?data.workspaceKey:'';
   if(nextKey!==workspaceKey){sessionsRequested=false;const preserveInitial=!workspaceKey&&$('goal').value.trim();workspaceKey=nextKey;if(!preserveInitial)$('goal').value=typeof drafts[workspaceKey]==='string'?drafts[workspaceKey]:'';saveDraft();}
   let appendedPendingDraft=false;for(const draft of data.pendingDrafts||[]){if(draft.workspaceKey!==workspaceKey||typeof draft.id!=='string'||typeof draft.text!=='string')continue;if(!seenDrafts.has(draft.id)){seenDrafts.add(draft.id);$('goal').value+=($('goal').value.trim()?'\n\n':'')+draft.text;saveDraft();appendedPendingDraft=true;}post('ackDraft',{id:draft.id});}if(appendedPendingDraft){const goal=$('goal');goal.focus({preventScroll:true});goal.setSelectionRange?.(goal.value.length,goal.value.length);}
   const workspaceLabel=data.workspace?data.workspace+(session?' · '+session:''):'Open a workspace folder to start.';$('workspace').textContent=workspaceLabel;$('workspace').title=workspaceLabel;
   syncComposerActions(data.sessionStatus);const sendButton=$('start'),resumeButton=$('resume');sendButton.disabled=running||preparing||sessionLoading;sendButton.title=running?'A task is already running.':preparing?'Preparing the task…':sessionLoading?'Wait for the selected session to finish loading.':'Send (Enter) · Shift+Enter adds a line';resumeButton.disabled=running||preparing||sessionLoading||!session||data.sessionStatus==='complete';resumeButton.title=running?'A task is already running.':preparing?'Preparing the task…':sessionLoading?'Wait for the selected session to finish loading.':!session?'There is no saved session to resume.':data.sessionStatus==='complete'?'This session is complete. Start a new task instead.':'Resume this saved session.';
   if($('sessions-drawer')&&!$('sessions-drawer').hidden)renderSessions();
   $('stop').disabled=!running;$('pause').disabled=!running||!!data.pauseRequested;$('pause').textContent=data.pauseRequested?'Pausing…':'Pause';
   if(data.trace){$('chat').replaceChildren();count=0;for(const item of data.trace)event(item,true);}requestFollowupsWhenReady();updateEmptyState();
   return;
  }
  if(data.kind==='sessionsList'){sessionsRequested=true;renderSessions(data.sessions);return;}
  if(data.kind==='error'){if(data.command==='run'){for(const button of document.querySelectorAll('.quick-reply[aria-busy="true"]')){button.disabled=false;button.removeAttribute('aria-disabled');button.removeAttribute('aria-busy');button.textContent=button.dataset.quickAnswer||'Use answer';}}if(pendingBrowserSave&&['saveWorkspaceSkill','editResource'].includes(data.command))settleBrowserSave(data.text||'Could not save this resource. Review the fields and try again.');if(pendingMultiAgentSave&&data.command==='saveMultiAgentConfig')settleMultiAgentSave(data.text||'Could not save Multi-agent settings. Try again.');if(pendingSnapshotCreate&&data.command==='createSnapshot')settleSnapshotCreate();if(pendingResourceToggle&&data.command==='toggleResource')settleResourceToggle();if(workflowSavePending&&data.command==='saveVisualWorkflow'){workflowSavePending=false;const button=$('wf-save-btn'),validation=$('wf-validation');if(button){button.textContent=button.dataset.originalText||'Save workflow';delete button.dataset.originalText;button.removeAttribute('aria-busy');}updateWorkflowValidation();if(validation){validation.hidden=false;validation.className='wf-validation';validation.textContent=data.text||'Could not save workflow. Try again.';}}event(data);const status=$('status');if(status){status.textContent=data.text||'RabbitHole could not start. Open View → Output → RabbitHole for details.';status.dataset.failureText=status.textContent;status.classList?.add('has-error','is-actionable');status.setAttribute('role','button');status.setAttribute('aria-live','polite');status.tabIndex=0;status.setAttribute('aria-description','Opens recovery choices in VS Code.');status.setAttribute('aria-keyshortcuts','Enter Space');status.title='Click to open recovery choices in VS Code';}return;}
  if(data.kind==='snapshotCreated'){settleSnapshotCreate();return;}
  if(data.kind==='snapshotsList'){renderSnapshots(data.snapshots);return;}
  if(data.kind==='resourcesList'){browserCatalog=data.catalog;if(!pendingResourceToggle)renderBrowser();populateWfPalette();populateWfLoad();return;}
  if(data.kind==='resourceToggleComplete'&&pendingResourceToggle?.key===`${data.category}:${data.id}`){const key=pendingResourceToggle.key;pendingResourceToggle=null;renderBrowser();[...document.querySelectorAll('[data-resource-toggle]')].find(button=>button.dataset.resourceToggleKey===key)?.focus({preventScroll:true});return;}
  if(data.kind==='workspaceSkillSaved'||data.kind==='workspaceSkillDeleted'||data.kind==='resourceSaved'){if(pendingBrowserSave)settleBrowserSave();editingResourceKey=null;skillSeed=null;browserEditorDraft=null;renderBrowser();return;}
  if(data.kind==='multiAgentConfig'&&data.config){maConfig=data.config;if($('multi-agent'))$('multi-agent').checked=!!maConfig.enabled;renderMultiAgentConfig();settleMultiAgentSave();return;}
  if(data.kind==='outputView'){renderOutputView(data.view);return;}
  if(data.kind==='visualWorkflowLoaded'&&data.workflow){workflowSavePending=false;const saveButton=$('wf-save-btn');if(saveButton){saveButton.textContent=saveButton.dataset.originalText||'Save workflow';delete saveButton.dataset.originalText;saveButton.removeAttribute('aria-busy');}visualWorkflow=data.workflow;workflowOrigin={path:data.path,expectedHash:data.expectedHash};syncWorkflowFields();selectedWfNodeId=visualWorkflow.nodes[0]?.id||null;renderVisualWorkflow();return;}
  if(data.kind==='visualWorkflowSaved'&&data.workflow){workflowSavePending=false;visualWorkflow=data.workflow;workflowOrigin={path:data.path,expectedHash:data.expectedHash};syncWorkflowFields();renderVisualWorkflow();return;}
  if(data.kind==='visualWorkflowDeleted'){if(workflowOrigin?.path===data.path){workflowOrigin=null;syncWorkflowFields();}return;}
  if(data.kind==='parallelReview'){renderParallelReview(data.parallelReview);return;}
  if(data.kind==='followupSuggestions'&&data.id===followupRequestId&&followupRequestSession===session){followupSuggestions=Array.isArray(data.suggestions)?data.suggestions.filter(value=>typeof value==='string').slice(0,3):[];followupSuggestionsSession=session;followupSuggestionMessage=followupSuggestions.length?'':({web_route:'Follow-up suggestions are unavailable with a web-only provider. Choose a different provider and try again.',host_busy:'The session was busy. Try again after the current task settles.',session_loading:'The session is still loading. Try again when it finishes.',session_missing:'No active saved session was available for suggestions.',session_unavailable:'The saved conversation could not be loaded for suggestions.',empty_context:'There is not enough saved conversation context to suggest a next step.',request_failed:'Could not get suggestions from the selected provider. Check provider settings or try again.'}[data.reason]||'No suggestions were available. You can try again.');followupRequestId='';followupRequestSession='';followupIndex=-1;followupPreview=false;followupAccepted=false;renderFollowupSuggestions();if(followupSuggestions.length)post('saveFollowupSuggestions',{sessionId:session,suggestions:followupSuggestions});return;}
  if(data.kind==='resolutionSuggestion'){const button=[...document.querySelectorAll('[data-resolution-request-id]')].find(item=>item.dataset.resolutionRequestId===data.id);if(!button)return;button.disabled=false;button.removeAttribute('aria-busy');button.textContent='Ask AI to suggest an answer';const feedback=button.nextElementSibling,value=typeof data.suggestion==='string'?data.suggestion.slice(0,6000):'';if(data.sessionId!==session){feedback.textContent='Session changed; this suggestion was not added. Request a new suggestion from the current question.';feedback.classList.add('is-error');return;}if(value){const goal=$('goal'),separator=goal.value?'\n\n':'',next=goal.value+separator+value;if(next.length>maxInputCharacters){feedback.textContent=`Suggestion not added: it would exceed the ${maxInputCharacters.toLocaleString()} character limit. Your current draft was kept.`;feedback.classList.add('is-error');return;}goal.value=next;saveDraft();goal.focus();goal.setSelectionRange?.(goal.value.length,goal.value.length);feedback.textContent='Suggestion added to the composer. Review or edit it, then choose Resume to send it.';feedback.classList.remove('is-error');add('info',separator?'AI answer suggestion was appended after your current draft. Review both, then choose Resume to send them.':'AI answer suggestion added to the composer. Review or edit it, then choose Resume to send it.');}else{feedback.textContent=data.error||'Could not create an answer suggestion. Try again.';feedback.classList.add('is-error');}return;}
  if(data.kind==='reset'){count=0;$('chat').replaceChildren();if(data.newSession||data.sessionLoaded){if(data.newSession){$('edits').checked=true;$('commands').checked=true;permsInitialized=true;}for(const id of ['sessions-drawer','snapshots-drawer','browser-drawer','workflow-drawer','reviewer-drawer','multi-agent-drawer'])if($(id))$(id).hidden=true;$('reviewer-pill')?.setAttribute('aria-expanded','false');if(data.sessionLoaded){pendingSessionFocusId='';$('chat').focus({preventScroll:true});}}updateEmptyState();return;}
  event(data);
 });
 post('ready');
})();
