/* Wisper v1 conversation archive helpers; imports are always inert reference data. */
(function(root){'use strict';
const FORMAT='wisper-conversation/v1',LEGACY='suite-conversation/v1';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),record=v=>!!v&&typeof v==='object'&&!Array.isArray(v),string=v=>typeof v==='string'&&v.length>0;
function unique(values,label){const seen=new Set();for(const value of values){if(seen.has(value))throw Error('Duplicate '+label+' ID: '+value);seen.add(value);}return seen;}
function mediaKind(mime){return mime.startsWith('image/')?'image':mime.startsWith('audio/')?'audio':mime.startsWith('video/')?'video':'file';}
function validateMedia(item){
 if(!record(item)||!string(item.id)||!string(item.name)||!string(item.mimeType)||!['image','audio','video','file'].includes(item.kind))throw Error('Invalid Wisper attachment.');
 if(!/^[A-Za-z0-9.+-]+\/[A-Za-z0-9.+-]+$/.test(item.mimeType)||mediaKind(item.mimeType)!==item.kind)throw Error('Invalid Wisper attachment MIME type.');
 if(item.dataUrl!==undefined){if(typeof item.dataUrl!=='string')throw Error('Invalid Wisper data URL.');const match=/^data:([A-Za-z0-9.+-]+\/[A-Za-z0-9.+-]+);base64,([A-Za-z0-9+/]*={0,2})$/.exec(item.dataUrl);if(!match||match[1]!==item.mimeType||!validBase64(match[2]))throw Error('Invalid Wisper data URL.');}
 if(item.url!==undefined){if(typeof item.url!=='string'||/[\s\\\u0000-\u001f\u007f]/.test(item.url))throw Error('Invalid Wisper attachment URL.');let url;try{url=new URL(item.url);}catch{throw Error('Invalid Wisper attachment URL.');}if(url.protocol!=='https:'||!url.hostname||url.username||url.password)throw Error('Wisper remote attachments require credential-free HTTPS URLs.');}
 if(own(item,'dataUrl')===own(item,'url'))throw Error('Wisper attachment must have exactly one dataUrl or url.');
 if(item.bytes!==undefined&&(!Number.isSafeInteger(item.bytes)||item.bytes<0))throw Error('Invalid Wisper attachment byte count.');
 if(item.sha256!==undefined&&(typeof item.sha256!=='string'||!/^[a-fA-F0-9]{64}$/.test(item.sha256)))throw Error('Invalid Wisper attachment digest.');
}
function validBase64(value){if(value.length%4!==0)return false;if(!value)return true;const padding=value.endsWith('==')?2:value.endsWith('=')?1:0,body=value.slice(0,value.length-padding),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';if(body.length===0&&padding)return false;const last=alphabet.indexOf(body.at(-1));if(last<0)return false;return padding===1?last%4===0:padding===2?last%16===0:true;}
function validTimestamp(value){const match=typeof value==='string'&&/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.\d+)?(Z|[+-]\d\d:\d\d)$/.exec(value);if(!match)return false;const [year,month,day,hour,minute,second]=match.slice(1,7).map(Number),zone=match[7],leap=year%4===0&&(year%100!==0||year%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];if(year===0||month<1||month>12||day<1||day>days[month-1]||hour>23||minute>59||second>59)return false;return zone==='Z'||(+zone.slice(1,3)<=23&&+zone.slice(4,6)<=59);}
function onlyKeys(value,allowed,label){for(const key of Object.keys(value))if(!allowed.includes(key))throw Error('Unknown Wisper '+label+' field: '+key);}
function validate(doc){
 if(!record(doc)||doc.format!==FORMAT||!string(doc.conversationId)||!string(doc.app)||Array.from(doc.app).length>100||!Array.isArray(doc.messages))throw Error('Invalid Wisper conversation envelope.');
 onlyKeys(doc,['format','conversationId','app','createdAt','exportedAt','parentConversationId','participants','messages','attachments','interactions','agentEvents','extensions'],'document');
 for(const field of ['attachments','interactions','agentEvents','participants'])if(doc[field]!==undefined&&!Array.isArray(doc[field]))throw Error('Wisper '+field+' must be an array.');
 for(const field of ['createdAt','exportedAt'])if(doc[field]!==undefined&&!validTimestamp(doc[field]))throw Error('Invalid Wisper timestamp.');
 if(doc.parentConversationId!==undefined&&!string(doc.parentConversationId))throw Error('Invalid Wisper parent conversation ID.');
 for(const key of ['extensions'])if(doc[key]!==undefined&&!record(doc[key]))throw Error('Wisper extensions must be an object.');
 const participantIds=unique((doc.participants||[]).map(item=>item?.id),'participant');for(const item of doc.participants||[]){if(!record(item)||!string(item.id)||!string(item.kind))throw Error('Invalid Wisper participant.');onlyKeys(item,['id','kind','label','provider','extensions'],'participant');for(const key of ['label','provider'])if(item[key]!==undefined&&typeof item[key]!=='string')throw Error('Invalid Wisper participant.');if(item.extensions!==undefined&&!record(item.extensions))throw Error('Invalid Wisper participant extensions.');}
 const attachments=doc.attachments||[],attachmentIds=unique(attachments.map(item=>item?.id),'attachment');for(const item of attachments){validateMedia(item);onlyKeys(item,['id','name','kind','mimeType','bytes','dataUrl','url','sha256','extensions'],'attachment');if(item.extensions!==undefined&&!record(item.extensions))throw Error('Invalid Wisper attachment extensions.');}
 const messages=doc.messages,messageIds=unique(messages.map(item=>item?.id),'message');let previous=-1;
 for(const message of messages){
  if(!record(message)||!string(message.id)||!Number.isSafeInteger(message.sequence)||message.sequence<0||message.sequence<=previous||!['user','assistant','system','tool'].includes(message.role)||!Array.isArray(message.content)||!message.content.length)throw Error('Invalid or out-of-order Wisper message.');
  onlyKeys(message,['id','turnId','sequence','role','createdAt','replyTo','status','content','extensions'],'message');previous=message.sequence;
  if(message.turnId!==undefined&&!string(message.turnId))throw Error('Invalid Wisper turn ID.');
  if(message.createdAt!==undefined&&!validTimestamp(message.createdAt))throw Error('Invalid Wisper message timestamp.');
  if(message.replyTo!==undefined&&(!string(message.replyTo)||!messageIds.has(message.replyTo)||message.replyTo===message.id))throw Error('Wisper replyTo must reference another message.');
  if(message.status!==undefined&&!['complete','incomplete','failed','reference'].includes(message.status))throw Error('Invalid Wisper message status.');
  if(message.extensions!==undefined&&!record(message.extensions))throw Error('Invalid Wisper message extensions.');
  for(const block of message.content){if(!record(block)||!string(block.type))throw Error('Invalid Wisper content block.');if(block.type==='text'){onlyKeys(block,['type','text'],'text block');if(typeof block.text!=='string')throw Error('Wisper text blocks require text.');}else if(block.type==='attachment'){onlyKeys(block,['type','attachmentId'],'attachment block');if(!string(block.attachmentId)||!attachmentIds.has(block.attachmentId))throw Error('Wisper content references a missing attachment.');}else{onlyKeys(block,['type','data'],'extension content block');if(!own(block,'data'))throw Error('Unknown Wisper content blocks require inert data.');}}
 }
 const interactions=doc.interactions||[],interactionIds=unique(interactions.map(item=>item?.id),'interaction');for(const item of interactions){if(!record(item)||!string(item.id)||!messageIds.has(item.messageId)||!string(item.type)||!record(item.data))throw Error('Invalid Wisper interaction.');onlyKeys(item,['id','messageId','type','createdAt','data','extensions'],'interaction');if(item.createdAt!==undefined&&!validTimestamp(item.createdAt))throw Error('Invalid Wisper interaction timestamp.');if(item.extensions!==undefined&&!record(item.extensions))throw Error('Invalid Wisper interaction extensions.');}
 const events=doc.agentEvents||[],eventIds=unique(events.map(item=>item?.id),'event'),eventSequences=new Map(events.map(item=>[item?.id,item?.sequence]));previous=-1;
 for(const event of events){if(!record(event)||!string(event.id)||!Number.isSafeInteger(event.sequence)||event.sequence<0||event.sequence<=previous||!string(event.type)||!record(event.payload))throw Error('Invalid or out-of-order Wisper agent event.');onlyKeys(event,['id','sequence','type','occurredAt','turnId','parentEventId','payload','extensions'],'agent event');previous=event.sequence;if(event.occurredAt!==undefined&&!validTimestamp(event.occurredAt))throw Error('Invalid Wisper event timestamp.');if(event.turnId!==undefined&&!string(event.turnId))throw Error('Invalid Wisper event turn ID.');if(event.parentEventId!==undefined&&(!eventIds.has(event.parentEventId)||event.parentEventId===event.id||eventSequences.get(event.parentEventId)>=event.sequence))throw Error('Wisper parentEventId must reference an earlier event.');if(event.extensions!==undefined&&!record(event.extensions))throw Error('Invalid Wisper event extensions.');}
 return doc;
}
function archiveFromMessages({conversationId,app,messages=[],createdAt,exportedAt=new Date().toISOString(),parentConversationId,participants=[],attachments=[],interactions=[],agentEvents=[],extensions}={}){
 if(!Array.isArray(messages))throw Error('Wisper messages must be an array.');
 const rows=[],mediaItems=[...attachments],mediaIds=new Set(attachments.filter(record).map(item=>item.id)),linkedInteractions=[...interactions];
 for(let index=0;index<messages.length;index++){
  const source=messages[index];if(!record(source)||!['user','assistant','system','tool'].includes(source.role)||typeof source.text!=='string')throw Error('Wisper transcript messages need a supported role and text.');
  const id=string(source.id)?source.id:'message-'+(index+1),turnId=string(source.turnId)?source.turnId:'turn-'+(index+1),preservedContent=Array.isArray(source.contentBlocks),content=preservedContent?source.contentBlocks.map(block=>({...block})):[{type:'text',text:source.text}];
  for(let n=0;n<(Array.isArray(source.media)?source.media.length:0);n++){
   const media=source.media[n];if(!record(media)||!string(media.mimeType))throw Error('Invalid transcript media.');
   const attachmentId=string(media.id)?media.id:id+'-attachment-'+(n+1),attachment={id:attachmentId,name:string(media.name)?media.name:'attachment-'+(n+1),kind:['image','audio','video','file'].includes(media.kind)?media.kind:mediaKind(media.mimeType),mimeType:media.mimeType};
   for(const key of ['bytes','sha256','dataUrl','url'])if(media[key]!==undefined)attachment[key]=media[key];
   if(!own(attachment,'dataUrl')&&!own(attachment,'url'))throw Error('Transcript media must include inline data or an HTTPS URL.');
   if(record(media.extensions))attachment.extensions=media.extensions;
   if(!mediaIds.has(attachmentId)){mediaItems.push(attachment);mediaIds.add(attachmentId);}
   if(!preservedContent)content.push({type:'attachment',attachmentId});
  }
  const row={id,turnId,sequence:Number.isSafeInteger(source.sequence)&&source.sequence>=0?source.sequence:index,role:source.role,content};if(string(source.createdAt))row.createdAt=source.createdAt;if(string(source.replyTo))row.replyTo=source.replyTo;if(['complete','incomplete','failed','reference'].includes(source.status))row.status=source.status;if(record(source.extensions))row.extensions=source.extensions;rows.push(row);
  const sourceInteractions=Array.isArray(source.interactions)?source.interactions:[];for(let j=0;j<sourceInteractions.length;j++){const entry=sourceInteractions[j];if(!record(entry)||!string(entry.type)||!record(entry.data))continue;linkedInteractions.push({id:string(entry.id)?entry.id:id+'-interaction-'+(j+1),messageId:id,type:entry.type,data:entry.data,...(string(entry.createdAt)?{createdAt:entry.createdAt}:{}),...(record(entry.extensions)?{extensions:entry.extensions}:{})});}
  if(string(source.error)&&!sourceInteractions.some(entry=>entry?.type==='validation'))linkedInteractions.push({id:id+'-validation',messageId:id,type:'validation',data:{status:'rejected',message:source.error}});
  if(string(source.proposalStatus)&&!sourceInteractions.some(entry=>entry?.type==='proposal'))linkedInteractions.push({id:id+'-proposal',messageId:id,type:'proposal',data:{status:source.proposalStatus,...(string(source.proposalSummary)?{summary:source.proposalSummary}:{})}});
 }
 const doc={format:FORMAT,conversationId:string(conversationId)?conversationId:'conversation-'+Date.now().toString(36),app,messages:rows,attachments:mediaItems,interactions:linkedInteractions,agentEvents};if(createdAt)doc.createdAt=createdAt;if(exportedAt)doc.exportedAt=exportedAt;if(string(parentConversationId))doc.parentConversationId=parentConversationId;if(participants.length)doc.participants=participants;if(extensions)doc.extensions=extensions;return validate(doc);
}
function fromLegacy(value,app){
 if(!record(value))throw Error('Choose a Wisper or suite conversation JSON archive.');
 if(value.format===FORMAT){validate(value);if(value.app!==app)throw Error('Choose a conversation archive for '+app+'.');return value;}
 if(value.format!==undefined&&value.format!==LEGACY)throw Error('Unsupported conversation archive format.');
 const sourceApp=value.app||value.tool;if(sourceApp!==app||!Array.isArray(value.messages))throw Error('Choose a conversation JSON export for '+app+'.');
 let activeTurn=null,turn=0;const messages=value.messages.map((item,index)=>{if(!record(item)||!['user','assistant'].includes(item.role)||typeof item.text!=='string')throw Error('Conversation messages must have user/assistant roles and text.');if(item.role==='user'){turn++;activeTurn='legacy-turn-'+turn;}const row={id:'legacy-message-'+(index+1),turnId:activeTurn||'legacy-turn-'+(++turn),sequence:index,role:item.role,text:item.text,status:'reference'};if(Array.isArray(item.media))row.media=item.media;if(string(item.error))row.error=item.error;if(string(item.proposalStatus))row.proposalStatus=item.proposalStatus;return row;});
 return archiveFromMessages({conversationId:string(value.conversationId)?value.conversationId:'legacy-'+Date.now().toString(36),app,messages,exportedAt:new Date().toISOString()});
}
function toTranscript(doc){
 validate(doc);const attachments=new Map((doc.attachments||[]).map(item=>[item.id,item])),interactions=new Map();
 for(const item of doc.interactions||[]){const list=interactions.get(item.messageId)||[];list.push({id:item.id,type:item.type,data:item.data,...(item.createdAt?{createdAt:item.createdAt}:{}),...(item.extensions?{extensions:item.extensions}:{})});interactions.set(item.messageId,list);}
 return doc.messages.map(message=>{let text='',media=[];for(const block of message.content){if(block.type==='text')text+=block.text;else if(block.type==='attachment'){const item=attachments.get(block.attachmentId);if(item)media.push({...item});}else text+=typeof block.data==='string'?block.data:JSON.stringify(block.data);}
  const result={id:message.id,turnId:message.turnId,sequence:message.sequence,role:message.role,text,...(message.status?{status:message.status}:{}),contentBlocks:message.content.map(block=>({...block})),...(message.createdAt?{createdAt:message.createdAt}:{}),...(message.replyTo?{replyTo:message.replyTo}:{}),...(media.length?{media}:{}),...(interactions.has(message.id)?{interactions:interactions.get(message.id)}:{}),...(message.extensions?{extensions:message.extensions}:{})};
  for(const item of interactions.get(message.id)||[]){if(item.type==='validation'&&typeof item.data.message==='string')result.error=item.data.message;if(item.type==='proposal'&&typeof item.data.status==='string'){result.proposalStatus=item.data.status;if(typeof item.data.summary==='string')result.proposalSummary=item.data.summary;}}
  return result;
 });
}
function completionData(value){
 const data={};if(['complete','partial','blocked'].includes(value.outcome))data.outcome=value.outcome;if(string(value.summary))data.summary=value.summary;
 if(Array.isArray(value.verification))data.verification=value.verification.filter(item=>typeof item==='string');for(const key of ['evidence','acceptance'])if(record(value[key]))data[key]=value[key];return data;
}
function attachInteraction(message,type,data){
 if(!Object.keys(data).length)return;const interactions=message.interactions||(message.interactions=[]),existing=interactions.find(item=>item.type===type);
 if(existing)Object.assign(existing.data,data);else interactions.push({id:message.id+'-'+type.replace(/[./]/g,'-'),type,data});
}
function fromSession(session,{app}={}){
 if(!record(session))throw Error('Expected a Coding Agent session snapshot.');const sessionId=session.id||session.sessionId;if(!string(sessionId))throw Error('Session snapshot needs an ID.');app=app||session.tool||'codingagentlib';const messages=[];let sequence=0,turn=0,latestAssistant=null;
 if(typeof session.goal==='string'&&session.goal){turn++;messages.push({id:'goal',turnId:'turn-'+turn,sequence:sequence++,role:'user',text:session.goal,status:'complete'});}
 const sourceEvents=Array.isArray(session.events)?session.events:[],normalized=sourceEvents.map((event,index)=>{const kind=event?.kind||event?.type||'unknown',value=record(event?.value)?event.value:record(event?.payload)?event.payload:{value:event?.value??event?.payload??null},result={id:string(event?.id)?event.id:'event-'+index,sequence:Number.isSafeInteger(event?.index)?event.index:Number.isSafeInteger(event?.sequence)?event.sequence:index,type:string(event?.type)?event.type:'agent.'+String(kind).replace(/[^A-Za-z0-9._-]/g,'_'),payload:{legacyKind:String(kind),legacyValue:value},...(string(event?.time)?{occurredAt:event.time}:string(event?.occurredAt)?{occurredAt:event.occurredAt}:{})};if(Number.isSafeInteger(value.step)&&value.step>=0)result.turnId='turn-'+value.step;return {event,kind,value,result};}),events=normalized.map(item=>item.result);
 for(const {event,kind,value} of normalized){
  if(kind==='user'&&typeof value.text==='string'){turn++;messages.push({id:'follow-up-'+turn,turnId:'turn-'+turn,sequence:sequence++,role:'user',text:value.text,status:'complete'});latestAssistant=null;}
  else if(kind==='session_status'&&typeof value.question==='string'){messages.push({id:'question-'+(event.index??sequence),turnId:'turn-'+(event.index??sequence),sequence:sequence++,role:'assistant',text:value.question,status:'complete'});latestAssistant=null;}
  else if(kind==='assistant'){
   const text=value.summary||value.question||value.plan;if(typeof text!=='string'||!text)continue;
   const message={id:'assistant-'+(event.index??sequence),turnId:'turn-'+(value.step??sequence),sequence:sequence++,role:'assistant',text,status:'complete'};
   if(value.status==='done')attachInteraction(message,'agent.completion/v1',completionData(value));
   if(record(value.reflection)&&string(value.reflection.observation)&&string(value.reflection.adjustment)){const data={observation:value.reflection.observation,adjustment:value.reflection.adjustment};if(Array.isArray(value.reflection.evidenceIds)&&value.reflection.evidenceIds.every(id=>typeof id==='string'))data.evidenceIds=value.reflection.evidenceIds;attachInteraction(message,'agent.reflection/v1',data);}
   messages.push(message);latestAssistant=message;
  }else if(kind==='completion'){
   if(!latestAssistant){if(!string(value.summary))continue;latestAssistant={id:'completion-'+(event.index??sequence),turnId:'turn-'+(event.index??sequence),sequence:sequence++,role:'assistant',text:value.summary,status:'complete'};messages.push(latestAssistant);}
   attachInteraction(latestAssistant,'agent.completion/v1',completionData(value));
  }
 }
 return archiveFromMessages({conversationId:sessionId,app,messages,agentEvents:events});
}
const api={format:FORMAT,legacyFormat:LEGACY,validate,archiveFromMessages,fromLegacy,toTranscript,fromSession};root.SuiteWisper=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
