(function(root){
 'use strict';
 const M=root.Markix;
 if(!M)throw Error('MarkiX markup model must be loaded before the rstiX document editor.');
 const INLINE_TAGS=new Set(['STRONG','B','EM','I','CODE','A','BR','IMG']);
 function syntaxFor(path){return /\.(?:rst|rest)$/i.test(String(path))?'rst':'markdown';}
 function inlineSource(node,syntax){
  if(node.nodeType===3)return node.nodeValue.replace(/\\/g,'\\\\').replace(/[\*`\[\]]/g,'\\$&');
  if(node.nodeType!==1)return '';
  const tag=node.tagName;if(tag==='BR')return '\n';
  if(!INLINE_TAGS.has(tag))return [...node.childNodes].map(n=>inlineSource(n,syntax)).join('');
  if(tag==='IMG'){const src=M.safeURL(node.getAttribute('src')||''),alt=node.getAttribute('alt')||'';return src&&syntax==='markdown'?'!['+alt.replace(/]/g,'\\]')+']('+src+')':alt;}
  const body=[...node.childNodes].map(n=>inlineSource(n,syntax)).join('');
  if(tag==='STRONG'||tag==='B')return '**'+body+'**';if(tag==='EM'||tag==='I')return '*'+body+'*';
  if(tag==='CODE')return syntax==='rst'?'``'+body.replace(/`/g,'')+'``':'`'+body.replace(/`/g,'\\`')+'`';
  if(tag==='A'){const href=M.safeURL(node.getAttribute('href')||'');if(!href)return body;return syntax==='rst'?'`'+body+' <'+href+'>`_':'['+body+']('+href+')';}
  return body;
 }
 function makeTextbox(container,label,spellcheck){const field=document.createElement('span');field.contentEditable='true';field.spellcheck=spellcheck;field.setAttribute('role','textbox');field.setAttribute('aria-multiline','true');field.setAttribute('aria-label',label);field.append(...container.childNodes);container.append(field);return field;}
 function editableHTML(source,syntax){
  const blocks=M.parse(source,syntax);
  return blocks.map((block,index)=>{
   const section=document.createElement('section');section.className='rstx-markup-block';section.dataset.block=String(index);
   section.innerHTML=M.html([block],syntax);
   if(block.type==='raw'){
    section.classList.add('source-only');const label=document.createElement('small');label.textContent='Source-only syntax · preserved exactly';section.prepend(label);
    const edit=document.createElement('button');edit.type='button';edit.dataset.editSource='';edit.textContent='Edit this block in source';section.append(edit);
   }else if(block.type==='heading'||block.type==='paragraph'||block.type==='quote'){
    const target=section.firstElementChild;if(target)makeTextbox(target,block.type==='heading'?'Document heading':block.type==='quote'?'Quotation':'Document paragraph',true);
   }else if(block.type==='list')section.querySelectorAll('li').forEach((item,itemIndex)=>makeTextbox(item,'List item '+(itemIndex+1),true));
   else if(block.type==='code'){const target=section.querySelector('code');if(target)makeTextbox(target,'Code block',false);}
   else if(block.type==='table')section.querySelectorAll('tr').forEach((row,rowIndex)=>row.querySelectorAll('th,td').forEach((cell,columnIndex)=>makeTextbox(cell,'Table row '+(rowIndex+1)+', column '+(columnIndex+1),true)));
   return section;
  });
 }
 function updateBlock(source,syntax,index,section){
  const blocks=M.parse(source,syntax),old=blocks[index];if(!old||old.type==='raw'||old.type==='space'||old.type==='rule')throw Error('This source block is not visually editable.');
  const next={...old};
  if(old.type==='heading'||old.type==='paragraph'||old.type==='quote')next.text=inlineSource(section.querySelector('[role="textbox"]')||section.firstElementChild,syntax);
  else if(old.type==='list')next.items=[...section.querySelectorAll('li')].map(item=>inlineSource(item.querySelector('[role="textbox"]')||item,syntax));
  else if(old.type==='code')next.text=section.querySelector('code [role="textbox"]')?.textContent||section.querySelector('code')?.textContent||'';
  else if(old.type==='table')next.rows=[...section.querySelectorAll('tr')].map(row=>[...row.querySelectorAll('th,td')].map(cell=>inlineSource(cell.querySelector('[role="textbox"]')||cell,syntax)));
  const serialized=M.serialize(next,syntax),newline=old.raw.match(/\r\n|\n|\r/)?.[0]||'\n';
  blocks[index]={...next,raw:newline==='\n'?serialized:serialized.replace(/\n/g,newline)};
  return blocks.map(block=>block.raw).join('');
 }
 function selectedSourceRange(source,syntax,index){const blocks=M.parse(source,syntax);if(!blocks[index])return null;const start=blocks.slice(0,index).reduce((n,b)=>n+b.raw.length,0);return {start,end:start+blocks[index].raw.length};}
 function insertBlock(source,syntax,index,type){
  const blocks=M.parse(source,syntax),templates={heading:{type:'heading',level:2,text:'New section'},paragraph:{type:'paragraph',text:'New paragraph'},list:{type:'list',items:['New item'],ordered:false},code:{type:'code',text:'',language:''}};
  const block=templates[type];if(!block)throw Error('Choose a supported block type.');
  const safeIndex=Number.isInteger(index)?Math.max(-1,Math.min(blocks.length-1,index)):-1;
  const offset=safeIndex<0?source.length:selectedSourceRange(source,syntax,safeIndex).end;
  const eol=source.match(/\r\n|\n|\r/)?.[0]||'\n',before=source.slice(0,offset),after=source.slice(offset);
  const serialized=M.serialize(block,syntax),normalized=serialized.replace(/\n/g,eol),prefix=before&&!/(?:\r\n|\n|\r)$/.test(before)?eol+eol:before?eol:'';
  const inserted=prefix+normalized;
  const next=before+inserted+after;
  return {source:next,index:safeIndex+1,type};
 }
 function removeBlock(source,syntax,index){
  const blocks=M.parse(source,syntax),block=blocks[index];if(!block||['raw','space','rule'].includes(block.type))throw Error('Only supported visual blocks can be deleted here.');
  const range=selectedSourceRange(source,syntax,index);return source.slice(0,range.start)+source.slice(range.end);
 }
 root.RstixDocumentEditor={syntaxFor,editableHTML,updateBlock,selectedSourceRange,insertBlock,removeBlock};
 if(typeof module==='object')module.exports=root.RstixDocumentEditor;
})(typeof window==='object'?window:globalThis);
