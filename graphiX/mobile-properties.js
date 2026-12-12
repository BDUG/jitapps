(()=>{
 const panel=document.querySelector('#propertiesPanel');
 const toggle=document.querySelector('#mobilePropertiesToggle');
 const close=document.querySelector('#mobilePropertiesClose');
 if(!panel||!toggle||!close)return;
 const mobile=matchMedia(`(max-width: ${panel.dataset.mobileBreakpoint||'760px'})`);
 const updateButton=open=>{toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?toggle.dataset.openLabel:toggle.dataset.closedLabel;};
 const setOpen=(open,focus=true)=>{const visible=mobile.matches&&open;if(visible)document.dispatchEvent(new CustomEvent('graphix:mobile-drawer-open',{detail:'properties'}));panel.classList.toggle('mobile-open',visible);updateButton(visible);if(focus)(visible?close:toggle).focus();};
 document.addEventListener('graphix:mobile-drawer-open',event=>{if(event.detail!=='properties'&&panel.classList.contains('mobile-open'))setOpen(false,false);});
 toggle.addEventListener('click',()=>setOpen(!panel.classList.contains('mobile-open')));
 close.addEventListener('click',()=>setOpen(false));
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.defaultPrevented&&mobile.matches&&panel.classList.contains('mobile-open')&&!document.querySelector('dialog[open]')){event.preventDefault();setOpen(false);}});
 const onBreakpointChange=()=>{if(!mobile.matches&&panel.classList.contains('mobile-open'))setOpen(false,false);};
 mobile.addEventListener?.('change',onBreakpointChange);
 window.addEventListener('resize',onBreakpointChange);
 document.querySelectorAll('main > nav button').forEach(button=>{const label=button.querySelector(':scope > span')?.textContent.trim();if(label&&!button.hasAttribute('aria-label'))button.setAttribute('aria-label',label);});
 updateButton(false);
})();
