/* Photo rotation on the homepage only. Preserve existing manual photo navigation. */
(()=>{
 const items=[...document.querySelectorAll('.forest-hero [data-hero]')],pause=document.querySelector('.hero-pause');
 if(items.length<2||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let lastInteraction=Date.now(),paused=false;
 for(const b of items)b.addEventListener('click',e=>{if(e.isTrusted)lastInteraction=Date.now()});
 pause?.addEventListener('click',()=>{paused=!paused;pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Возобновить смену фотографий':'Приостановить смену фотографий');lastInteraction=Date.now()});
 setInterval(()=>{if(paused||document.hidden||Date.now()-lastInteraction<7000||document.querySelector('dialog[open]'))return;let i=items.findIndex(b=>b.classList.contains('on'));items[(i+1)%items.length].click()},8000);
})();
