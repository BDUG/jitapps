(()=>{
 const panel=document.querySelector('#toolsPanel');
 const toggle=document.querySelector('#mobileToolsToggle');
 const close=document.querySelector('#mobileToolsClose');
 if(!panel||!toggle||!close)return;
 const mobile=matchMedia('(max-width: 700px)');
 const updateButton=open=>{toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?toggle.dataset.openLabel:toggle.dataset.closedLabel;};
 const setOpen=(open,focus=true)=>{const visible=mobile.matches&&open;if(visible)document.dispatchEvent(new CustomEvent('graphix:mobile-drawer-open',{detail:'tools'}));panel.classList.toggle('mobile-tools-open',visible);updateButton(visible);if(focus)(visible?close:toggle).focus();};
 document.addEventListener('graphix:mobile-drawer-open',event=>{if(event.detail!=='tools'&&panel.classList.contains('mobile-tools-open'))setOpen(false,false);});
 toggle.addEventListener('click',()=>setOpen(!panel.classList.contains('mobile-tools-open')));
 close.addEventListener('click',()=>setOpen(false));
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.defaultPrevented&&mobile.matches&&panel.classList.contains('mobile-tools-open')&&!document.querySelector('dialog[open]')){event.preventDefault();setOpen(false);}});
 const onBreakpointChange=()=>{if(!mobile.matches&&panel.classList.contains('mobile-tools-open'))setOpen(false,false);};
 mobile.addEventListener?.('change',onBreakpointChange);
 window.addEventListener('resize',onBreakpointChange);
 updateButton(false);
})();
