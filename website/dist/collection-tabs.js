(() => {
 const tabs=[...document.querySelectorAll('.right-tabs [role="tab"]')];
 function activate(tab,focus=false){
  for(const item of tabs){
   const active=item===tab;
   item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;
   document.getElementById(item.getAttribute('aria-controls')).hidden=!active;
  }
  if(focus)tab.focus({preventScroll:true});
 }
 tabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>activate(tab));
  tab.addEventListener('keydown',event=>{
   let next;
   if(event.key==='ArrowRight')next=(index+1)%tabs.length;
   if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
   if(event.key==='Home')next=0;
   if(event.key==='End')next=tabs.length-1;
   if(next!==undefined){event.preventDefault();activate(tabs[next],true);}
  });
 });
 const tokenLabel=()=>document.querySelectorAll('[data-current-token]').forEach(node=>{node.textContent=`token #${window.selectedTokenId || 1}`;});
 window.addEventListener('artwork:change',()=>queueMicrotask(tokenLabel));tokenLabel();
})();
