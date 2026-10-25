const uiIcon = "<svg class=\"ui-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n  <path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\" />\n  <path d=\"M20 3v4\" />\n  <path d=\"M22 5h-4\" />\n  <path d=\"M4 17v2\" />\n  <path d=\"M5 18H3\" />\n</svg>";
const grid = document.querySelector('#artwork-grid');
const featured = document.querySelector('#featured');
const details = document.querySelector('#active-details');
const search = document.querySelector('#search');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const tiers = ['Common','Uncommon','Rare','Legendary'];
let catalog = [], selectedId = 1, activeFilter = 'All', visibleIds = [];
const previousArtwork=document.querySelector('#previous-artwork');
const nextArtwork=document.querySelector('#next-artwork');
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const trait = (item,key) => item.attributes.find(a=>a.trait_type===key)?.value || 'None';
const title = item => item.name.replace(/^42 — /,'').replace(/ #\d+$/,'');
const badge = item => `<span class="badge ${trait(item,'Rarity').toLowerCase()}">${escapeHtml(trait(item,'Rarity'))}</span>`;
let sceneRequest = 0;
const preloadSceneImage=source=>new Promise((resolve,reject)=>{
 const image=new Image();image.onload=()=>resolve(source);image.onerror=reject;image.src=source;
});
// These entrance clips belong to the original collection images. A different
// contract image must never inherit a clip just because it uses the same ID.
function introVideoFor(item){
 if(![1,2,3,4].includes(item.token_id))return null;
 const original=`ipfs://bafybeigubjamznw3cys7nnwrq5sclsxo73n6im3vf6ax4lwpkambolapju/images/${item.token_id}.png`;
 if(item.live && item.image!==window.art42NFT.resourceURL(original,true))return null;
 return `assets/video/character-${String(item.token_id).padStart(2,'0')}-intro.mp4`;
}
async function updateSceneCharacter(item,{playIntro=false}={}){
 const current=featured.querySelector('.artwork-slide:not(.artwork-outgoing)');
 const videoSource=introVideoFor(item);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const activeVideo=featured.querySelector('.artwork-video');
 if(activeVideo && (playIntro || activeVideo.dataset.token!==String(item.token_id) || !videoSource || reduced)){
  activeVideo.pause();activeVideo.remove();
 }
 // Only an explicit selection starts a clip. Metadata/ownership refreshes may
 // update the still underneath it, without restarting or cancelling playback.
 if(playIntro && videoSource && !reduced){
  const video=document.createElement('video');
  video.className='artwork-video';video.muted=true;video.playsInline=true;
  video.dataset.token=String(item.token_id);
  video.preload='auto';video.poster='assets/scene-base.png';
  video.setAttribute('aria-label',`${title(item)} entrance animation`);
  video.src=videoSource;
  const finish=()=>{video.pause();video.remove();};
  video.addEventListener('ended',finish,{once:true});
  video.addEventListener('error',finish,{once:true});
  current.after(video);
  // Start immediately on selection, without waiting for an IPFS still image.
  video.play().catch(finish);
 }
 const request=++sceneRequest;
 if(!playIntro && Number(current.dataset.token)===item.token_id && current.getAttribute('src')===item.image)return;
 const source=item.image;
 try{
  await preloadSceneImage(source);
  if(request!==sceneRequest)return;
  const previousId=Number(current.dataset.token || 0);
  if(previousId===item.token_id && current.getAttribute('src')===source)return;
  const direction=previousId && item.token_id<previousId?-1:1;
  const animate=playIntro && previousId && !reduced && !featured.querySelector('.artwork-video');
  featured.querySelectorAll('.artwork-outgoing').forEach(node=>node.remove());
  current.getAnimations().forEach(animation=>animation.cancel());
  if(animate){
   const outgoing=current.cloneNode(true);outgoing.classList.add('artwork-outgoing');
   outgoing.setAttribute('aria-hidden','true');current.before(outgoing);
   const exit=outgoing.animate([
    {opacity:1,transform:'translateX(0) scale(1)',filter:'blur(0px)'},
    {opacity:0,transform:`translateX(${-direction*90}px) scale(1.02)`,filter:'blur(10px)'}
   ],{duration:450,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});
   exit.onfinish=()=>outgoing.remove();exit.oncancel=()=>outgoing.remove();
  }
  current.src=source;current.alt=title(item);current.dataset.token=String(item.token_id);
  if(animate)current.animate([
   {opacity:0,transform:`translateX(${direction*110}px) scale(1.02)`,filter:'blur(12px)'},
   {opacity:1,transform:'translateX(0) scale(1)',filter:'blur(0px)'}
  ],{duration:620,easing:'cubic-bezier(.16,1,.3,1)'});
 }catch{
  if(request===sceneRequest){
   current.removeAttribute('src');current.alt=`${title(item)} — preview unavailable`;
   document.querySelector('#artwork-source').textContent=item.live?'Metadata loaded, but its artwork image could not be displayed. See Ownership for the original link.':'The catalog preview image could not be displayed.';
  }
 }
}
function selectArtwork(id){
 const item=catalog.find(i=>i.token_id===id);if(!item)return;
 selectedId=id;
 document.querySelector('#artwork-source').textContent=item.live?'Live artwork from the selected contract’s tokenURI':'Catalog preview · checking on-chain ownership…';
 window.selectedTokenId=id;window.dispatchEvent(new Event("artwork:change"));
 if(!featured.querySelector('.artwork-slide')){
  featured.innerHTML=`<img class="artwork-slide" alt=""><div class="image-top"><span>TOKENIZEART ORIGINALS</span><span class="scene-token"></span></div><div class="image-bottom"><span class="scene-rarity"></span><button class="image-mint" type="button" disabled title="Checking Sepolia availability">Mint ${uiIcon}</button></div>`;
 }
 void updateSceneCharacter(item,{playIntro:true});
 featured.querySelector('.scene-token').textContent=`#${String(id).padStart(2,'0')} / 10`;
 featured.querySelector('.scene-rarity').innerHTML=badge(item);

 document.querySelector('#artwork-heading').innerHTML=`<div class="detail-top"><span>THE COLLECTION / #${String(id).padStart(2,'0')}</span></div><h1>${escapeHtml(title(item))}<span class="title-number"> #${String(id).padStart(2,'0')}</span></h1>`;
 details.innerHTML=`<p class="description">${escapeHtml(item.description.split(' Part of TokenizeArt')[0])}</p><div class="traits">${['Expression','Outfit','Accessory','Background'].map(key=>`<div><small>${key}</small><span>${escapeHtml(trait(item,key))}</span></div>`).join('')}</div>`;
 updateArtworkNavigation();
 document.querySelectorAll('.card').forEach(card=>{const active=Number(card.dataset.id)===id;card.classList.toggle('selected',active);const b=card.querySelector('.select-art');b.innerHTML=(active?'Selected':'Select artwork')+uiIcon;b.setAttribute('aria-pressed',String(active));});

}
function render(){
 const query=search.value.trim().toLowerCase();
 const items=catalog.filter(item=>(activeFilter==='All'||trait(item,'Rarity')===activeFilter)&&`${item.name} ${item.attributes.map(a=>a.value).join(' ')}`.toLowerCase().includes(query));
 items.sort((a,b)=>a.token_id-b.token_id);
 visibleIds=items.map(item=>item.token_id);updateArtworkNavigation();
 document.querySelector('#result-count').textContent=`${items.length} artwork${items.length===1?'':'s'}`;
 grid.innerHTML=items.map(item=>`<article class="card collectible-card ${item.token_id===selectedId?'selected':''}" data-id="${item.token_id}" style="--pop-x:${[-14,16,-17,15,-15,0,18,-16,17,-18][item.token_id-1]}px;--pop-y:${[-15,13,-13,-16,14,0,14,-14,-15,13][item.token_id-1]}px;--pop-rotate:${[-2,2,-2.5,2,-1.5,0,2.5,-2,2,-2.5][item.token_id-1]}deg;--card-accent:${({Common:'#d8c487',Uncommon:'#6ed7bf',Rare:'#c595e9',Legendary:'#73c8ee'})[trait(item,'Rarity')]}"><button class="image-button" data-select="${item.token_id}" aria-label="View ${escapeHtml(title(item))}"><span class="card-window"><img class="card-backdrop" src="${item.token_id===6 || item.live?escapeHtml(item.image):'assets/scene-base.png'}" alt="${item.token_id===6 || item.live?escapeHtml(title(item)):''}" loading="lazy"></span>${item.token_id===6 || item.live?'':`<img class="card-character" src="assets/characters/character-${String(item.token_id).padStart(2,'0')}-cutout.png" alt="${escapeHtml(title(item))}" loading="lazy">`}<span class="card-topline"><span>42 ORIGINALS</span><span>#${String(item.token_id).padStart(2,'0')}</span></span><span class="card-rarity">${escapeHtml(trait(item,'Rarity'))}</span></button><div class="card-body"><svg class="card-plinth" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="plinth-${item.token_id}" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="#303432"/><stop offset="0.55" stop-color="#101411"/><stop offset="1" stop-color="#020403"/></linearGradient></defs><path d="M1 2 L20 20 H136 L153 37 V57 L171 76 H278 L299 56 V108 L288 119 H12 L1 108 Z" fill="url(#plinth-${item.token_id})"/><path d="M1 2 L20 20 H136 L153 37 V57 L171 76 H278 L299 56" fill="none" stroke="#dce5d5" stroke-opacity=".65" stroke-width="1.5"/><path d="M1 2 V108 L12 119 H288 L299 108 V56 M12 116 H288" fill="none" stroke="#5d685e" stroke-opacity=".6" stroke-width="1"/></svg><div class="plinth-title"><h3>${escapeHtml(title(item))}</h3></div><div class="card-bottom"><span class="card-micro">TOKENIZEART<br>ONE OF TEN </span><button class="select-art" data-select="${item.token_id}" aria-pressed="${item.token_id===selectedId}">${item.token_id===selectedId?'Selected':'Select artwork'}${uiIcon}</button></div></div></article>`).join('');
 if(!items.length)grid.innerHTML='<p class="empty">No characters match. Try another search or rarity.</p>';
}
function updateArtworkNavigation(){
 const index=visibleIds.indexOf(selectedId);
 previousArtwork.disabled=!visibleIds.length || index===0;
 nextArtwork.disabled=!visibleIds.length || index===visibleIds.length-1;
}
function navigateArtwork(direction){
 if(!visibleIds.length)return;
 const index=visibleIds.indexOf(selectedId);
 const next=index===-1?(direction>0?0:visibleIds.length-1):index+direction;
 if(next<0 || next>=visibleIds.length)return;
 selectArtwork(visibleIds[next]);
 // Arrow navigation reveals only an off-screen selection. Clicking a card never recenters the strip.
 const card=grid.querySelector(`[data-id="${visibleIds[next]}"]`);
 if(!card)return;
 const bounds=grid.getBoundingClientRect(),target=card.getBoundingClientRect();
 let left=grid.scrollLeft;
 if(target.left<bounds.left+12)left+=target.left-bounds.left-12;
 else if(target.right>bounds.right-12)left+=target.right-bounds.right+12;
 if(left!==grid.scrollLeft)grid.scrollTo({left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
previousArtwork.addEventListener('click',()=>navigateArtwork(-1));
nextArtwork.addEventListener('click',()=>navigateArtwork(1));
grid.addEventListener('click',event=>{const button=event.target.closest('[data-select]');if(button)selectArtwork(Number(button.dataset.select));});
filterButtons.forEach(button=>button.addEventListener('click',()=>{activeFilter=button.dataset.filter;filterButtons.forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});render();}));
search.addEventListener('input',render);
fetch('collection.json?v=white-branded-10').then(response=>{if(!response.ok)throw Error('catalog');return response.json();}).then(data=>{catalog=data.items;render();selectArtwork(1);}).catch(()=>{featured.innerHTML='<p class="loading">The collection could not load. Please refresh to try again.</p>';document.querySelector('#result-count').textContent='Collection unavailable';});


window.addEventListener('artwork:metadata',event=>{
 const {id,data}=event.detail;
 if(id!==selectedId)return;
 const item=catalog.find(item=>item.token_id===id);if(!item)return;
 Object.assign(item,data,{token_id:id,live:true});
 document.querySelector('#artwork-source').textContent='Live artwork from the selected contract’s tokenURI';
 document.querySelector('#artwork-heading h1').textContent=data.name;
 details.innerHTML=`<p class="description">${escapeHtml(data.description)}</p><div class="traits">${data.attributes.map(a=>`<div><small>${escapeHtml(a.trait_type)}</small><span>${escapeHtml(a.value)}</span></div>`).join('')}</div>`;
 void updateSceneCharacter(item);render();
});
window.addEventListener('artwork:preview',event=>{
 if(event.detail.id!==selectedId)return;
 document.querySelector('#artwork-source').textContent='Catalog preview · token not minted yet';
 const item=catalog.find(item=>item.token_id===selectedId);if(item)void updateSceneCharacter(item);
});
window.addEventListener('artwork:unavailable',event=>{
 if(event.detail.id!==selectedId)return;
 ++sceneRequest;
 featured.querySelectorAll('.artwork-slide').forEach(image=>image.removeAttribute('src'));
 document.querySelector('#artwork-source').textContent=event.detail.message;
});

// Native touch scrolling plus mouse drag; distinguish a drag from a selection.
let dragStart = null, dragged = false, suppressClick = false;
grid.addEventListener('dragstart', event => event.preventDefault());
grid.addEventListener('pointerdown', event => {
 if(event.pointerType !== 'mouse' || event.button !== 0)return;
 dragStart = {x:event.clientX, scroll:grid.scrollLeft, pointer:event.pointerId};
 dragged = false;
});
window.addEventListener('pointermove', event => {
 if(!dragStart || event.pointerId !== dragStart.pointer)return;
 const distance = event.clientX-dragStart.x;
 if(Math.abs(distance)>5){dragged=true;grid.classList.add('is-dragging');}
 if(dragged){event.preventDefault();grid.scrollLeft=dragStart.scroll-distance;}
}, {passive:false});
function finishDrag(){
 if(!dragStart)return;
 suppressClick=dragged;
 dragStart=null;grid.classList.remove('is-dragging');
 setTimeout(()=>{suppressClick=false;},0);
}
window.addEventListener('pointerup',finishDrag);
window.addEventListener('pointercancel',finishDrag);
window.addEventListener('blur',finishDrag);
grid.addEventListener('click',event=>{
 if(suppressClick){event.preventDefault();event.stopImmediatePropagation();}
},true);
