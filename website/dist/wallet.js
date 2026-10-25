/* MetaMask account selection. Permissions are checked with the wallet. */
(() => {
 const button=document.querySelector('#connect-wallet');
 const label=document.querySelector('#button-label');
 const status=document.querySelector('#wallet-status');
 const gated=/^\/(?:collection|bonus)(?:\/|\.html)?$/.test(location.pathname);
 const preferenceKey='art42:account';
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 let provider, accounts=[], generation=0, connecting=false, navigating=false;
 let preferred;try{preferred=localStorage.getItem(preferenceKey);}catch{}
 const overlay=document.createElement('div');overlay.className='page-loader';
 overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 overlay.innerHTML='<div class="loader-mark">42</div><span class="loader-caption">Opening your collection…</span><span class="loader-track"><i></i></span>';
 document.body.append(overlay);
 if(gated)overlay.classList.add('is-visible');
 const dialog=document.createElement('dialog');dialog.className='wallet-picker';
 dialog.setAttribute('aria-labelledby','wallet-picker-title');
 dialog.innerHTML='<div class="wallet-picker-heading"><div><p>YOUR WALLET. YOUR COLLECTION.</p><h2 id="wallet-picker-title">MetaMask accounts</h2></div><button class="wallet-close" type="button" aria-label="Close account picker">×</button></div><p class="wallet-picker-note">Choose an account to use for minting.</p><div class="wallet-options"></div><p class="wallet-empty">No accounts connected yet.</p><button class="manage-accounts" type="button">Manage accounts in MetaMask ↗</button>';
 document.body.append(dialog);
 const options=dialog.querySelector('.wallet-options');
 dialog.querySelector('.wallet-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.querySelector('.manage-accounts').addEventListener('click',()=>void connect(true));
 async function navigate(url){
  if(navigating)return;navigating=true;
  overlay.querySelector('.loader-caption').textContent=url==='collection.html'?'Opening your collection…':'Returning home…';
  overlay.classList.add('is-visible');document.body.classList.add('page-leaving');
  await sleep(1100);location.assign(url);
 }
 function updateAccounts(next,followWallet=false){
  accounts=next || [];
  const preferredAccount=!followWallet && accounts.find(address=>address.toLowerCase()===preferred?.toLowerCase());
  const address=preferredAccount || accounts[0] || null;
  window.tokenizeAccount=address;preferred=address;
  try{if(address)localStorage.setItem(preferenceKey,address);else localStorage.removeItem(preferenceKey);}catch{}
  if(address){label.textContent=gated?`${address.slice(0,6)}…${address.slice(-4)}`:'Enter collection';status.textContent=`MetaMask · ${address.slice(0,6)}…${address.slice(-4)}`;}
  else{label.textContent='Connect MetaMask';status.textContent='';}
  renderAccounts();
  window.dispatchEvent(new CustomEvent('wallet:change',{detail:{accounts,account:address}}));
  if(gated && !accounts.length && !connecting)void navigate('./');
 }
 async function restoreAccount(){
  if(!provider || connecting)return;
  const request=++generation, current=provider;
  for(const delay of [0,250,750,1500]){
   if(delay)await sleep(delay);
   if(request!==generation)return;
   try{
    const next=await current.request({method:'eth_accounts'});
    if(request!==generation)return;
    if(next.length){updateAccounts(next);if(gated){await sleep(650);if(request===generation && !navigating){overlay.classList.remove('is-visible');document.documentElement.classList.remove('wallet-guard');}}return;}
   }catch{/* Retry delayed wallet permission hydration without a prompt. */}
  }
  if(request===generation)updateAccounts([]);
 }
 function selectProvider(candidate){
  if(provider || !candidate?.request)return;
  ++generation;provider=candidate;window.tokenizeWallet=provider;
  provider.on?.('accountsChanged',next=>{++generation;updateAccounts(next,true);if(next.length)void restoreAccount();});
  provider.on?.('disconnect',()=>{++generation;updateAccounts([]);});
  provider.on?.('chainChanged',()=>void restoreAccount());
  window.dispatchEvent(new Event('wallet:provider'));void restoreAccount();
 }
 function renderAccounts(){
  options.replaceChildren();dialog.querySelector('.wallet-empty').hidden=accounts.length>0;
  for(const address of accounts){
   const item=document.createElement('button');item.type='button';item.className='wallet-option';item.title=address;
   const mark=document.createElement('span');mark.className='wallet-initial';mark.textContent=address.slice(2,4).toUpperCase();
   const name=document.createElement('span');name.textContent=`${address.slice(0,8)}…${address.slice(-6)}`;
   const active=address.toLowerCase()===window.tokenizeAccount?.toLowerCase();
   const indicator=document.createElement('span');indicator.textContent=active?'Selected':'Use account';item.setAttribute('aria-pressed',String(active));
   item.append(mark,name,indicator);item.addEventListener('click',()=>{
    ++generation;preferred=address;updateAccounts(accounts);dialog.close();
   });options.append(item);
  }
 }
 function discover(){
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  if(provider)return;
  const injected=window.ethereum;
  selectProvider(injected?.providers?.find(candidate=>candidate.isMetaMask && !candidate.isRabby && !candidate.isCoinbaseWallet) || (injected?.isMetaMask && !injected.isRabby && !injected.isCoinbaseWallet?injected:null));
 }
 async function connect(manage=false){
  if(connecting)return;
  discover();
  if(!provider){status.textContent='Install or unlock MetaMask, then try again.';return;}
  connecting=true;++generation;button.disabled=true;
  const manageButton=dialog.querySelector('.manage-accounts');manageButton.disabled=true;
  label.textContent='Connecting…';status.textContent='Confirm the account selection in MetaMask.';
  try{
   if(manage)await provider.request({method:'wallet_requestPermissions',params:[{eth_accounts:{}}]});
   const next=await provider.request({method:manage?'eth_accounts':'eth_requestAccounts'});
   if(!next.length)throw Error('No account selected.');
   updateAccounts(next,manage);dialog.close();
   if(!gated)await navigate('collection.html');
  }catch(error){
   label.textContent=accounts.length?'Accounts':'Connect MetaMask';
   status.textContent=error.code===4001?'Account selection cancelled. Your current account is unchanged.':error.code===-32002?'A request is already open in MetaMask.':'Could not connect. Unlock MetaMask and try again.';
  }finally{connecting=false;button.disabled=false;manageButton.disabled=false;void restoreAccount();}
 }
 button.addEventListener('click',()=>{
  if(!gated && accounts.length){void navigate('collection.html');return;}
  if(!accounts.length){void connect();return;}
  renderAccounts();dialog.showModal();
 });
 window.addEventListener('eip6963:announceProvider',event=>{
  if(event.detail?.info?.rdns==='io.metamask')selectProvider(event.detail.provider);
 });
 window.addEventListener('ethereum#initialized',discover,{once:true});
 window.addEventListener('pageshow',()=>{
  navigating=false;document.body.classList.remove('page-leaving');
  if(!gated)overlay.classList.remove('is-visible');
  else{overlay.classList.add('is-visible');document.documentElement.classList.add('wallet-guard');}
  discover();void restoreAccount();
 });
 if(gated)for(const anchor of document.querySelectorAll('a[href="./"]'))anchor.addEventListener('click',event=>{
  if(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
  event.preventDefault();void navigate('./');
 });
 window.addEventListener('focus',()=>{discover();void restoreAccount();});
 discover();for(const delay of [100,500,1500,3000])setTimeout(discover,delay);
 setTimeout(()=>{if(gated && !provider && !connecting)void navigate('./');},4500);
})();
