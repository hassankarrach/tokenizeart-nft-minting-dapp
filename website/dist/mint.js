/* Public Sepolia contract; all writes are signed by the user's MetaMask. */
(() => {
 const config=window.ART42_CONFIG;
 const ADDRESS=config.contractAddress;
 const nft=window.art42NFT;
 let validatedWallet=null;
 async function checkedContract(provider,wallet){
  const contract=new ethers.Contract(ADDRESS,await abi,provider);
  if(validatedWallet!==wallet){await nft.validate(provider,contract);validatedWallet=wallet;}
  return contract;
 }
 const notify=(type,detail)=>window.dispatchEvent(new CustomEvent(type,{detail}));
 const CHAIN=config.chainId, STORAGE=`art42:pending:${ADDRESS.toLowerCase()}`, HISTORY=`art42:last:${ADDRESS.toLowerCase()}`;
 if(CHAIN!=='0xaa36a7' || !ethers.isAddress(ADDRESS))throw Error('Configure a valid Art42 address on Ethereum Sepolia.');
 const availability=document.querySelector('#mint-availability');
 const feedback=document.querySelector('#mint-feedback');
 const link=document.querySelector('#mint-transaction');
 let abi, busy=false, epoch=0, state=null, watching=false, checking=false, mode='connect';
 const ownsSelected=()=>state?.id===selected() && state.minted && state.account && state.owner?.toLowerCase()===state.account.toLowerCase();
 const selected=()=>window.selectedTokenId || 1;
 function saved(){try{return JSON.parse(localStorage.getItem(STORAGE));}catch{return null;}}
 let pending=saved();
 let lastActivity;try{lastActivity=JSON.parse(localStorage.getItem(HISTORY));}catch{}
 function save(value){pending=value;recordActivity(value,'pending');try{if(value)localStorage.setItem(STORAGE,JSON.stringify(value));else localStorage.removeItem(STORAGE);}catch{/* Memory still prevents duplicates in this tab. */}}
 function transaction(hash){link.hidden=!hash;if(hash)link.href=`${config.explorerUrl}/tx/${hash}`;}
 const icons={transfer:'<path d="M4 8h15m-5-5 5 5-5 5M20 17H5m5-5-5 5 5 5"/>',spinner:'<circle cx="12" cy="12" r="8" opacity=".25"/><path d="M12 4a8 8 0 0 1 8 8"/>',check:'<path d="m5 12 4 4L19 6"/>',wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 9V5a2 2 0 0 1 2-2h12M16 12h5"/>',mint:'<path d="m12 3 2.7 6.3L21 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7Z"/>',network:'<path d="M5 8h14m-4-4 4 4-4 4M19 16H5m4-4-4 4 4 4"/>',retry:'<path d="M20 7v5h-5M4 17a8 8 0 0 0 14 1M20 12A8 8 0 0 0 6 6L4 8"/>'};
 function button(){
  const b=document.querySelector('.image-mint');if(!b)return;
  const minted=state?.id===selected() && state.minted;
  const loading=busy || !!pending || checking;
  const text=busy?'Confirm in wallet':pending?(pending.action==='transfer'?'Transfer pending':'Mint pending'):checking?'Checking…':minted?(ownsSelected()?'Transfer NFT':'Already minted'):mode==='network'?'Switch to Sepolia':mode==='error'?'Try again':!state?.account?'Connect wallet':'Mint artwork';
  const icon=loading?'spinner':minted?(ownsSelected()?'transfer':'check'):mode==='network'?'network':mode==='error'?'retry':!state?.account?'wallet':'mint';
  b.disabled=loading || (!!minted && !ownsSelected());
  b.innerHTML=`<svg class="mint-icon ${loading?'is-spinning':''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[icon]}</svg><span>${text}</span>`;
  b.setAttribute('aria-busy',String(loading));
  b.title=ownsSelected()?'Transfer this NFT to another address.':minted?'This artwork already has an owner.':'Free mint on Ethereum Sepolia; network gas applies.';
 }
 function errorMessage(error){
  if(error.code===4001 || error.code==='ACTION_REJECTED')return 'Request cancelled in your wallet. You can try again.';
  if(error.code===-32002)return 'A request is already open in your wallet.';
  if(error.code==='INSUFFICIENT_FUNDS')return 'Not enough Sepolia test ETH for gas.';
  return error.shortMessage || error.reason || error.message || 'Request failed. Try refreshing availability.';
 }
 async function refresh(animate=true){
  const request=++epoch, id=selected();
  const showChecking=animate || !state || state.id!==id;
  const minimum=showChecking?new Promise(resolve=>setTimeout(resolve,1500)):Promise.resolve();
  if(showChecking){state=null;checking=true;clearProof('Checking on-chain ownership…');button();}
  const wallet=window.tokenizeWallet;
  if(!wallet){await minimum;if(request!==epoch)return;checking=false;mode='connect';availability.textContent='Connect your wallet to check Sepolia availability.';button();return;}
  try{
   const [chain,accounts]=await Promise.all([wallet.request({method:'eth_chainId'}),wallet.request({method:'eth_accounts'})]);
   if(request!==epoch)return;
   if(chain!==CHAIN){if(mintContext)closeMint();if(transferContext){transferDialog.close();transferContext=null;resetReview();}await minimum;if(request!==epoch)return;checking=false;mode='network';state=null;clearProof('Switch to Ethereum Sepolia to inspect this token.');availability.textContent='Switch your wallet to Ethereum Sepolia to mint or check ownership.';button();return;}
   const provider=new ethers.BrowserProvider(wallet);
   const contract=await checkedContract(provider,wallet);
   const minted=await nft.minted(contract,id);
   const owner=minted?await contract.ownerOf(id):null;
   await minimum;if(request!==epoch)return;checking=false;mode='ready';
   state={id,minted,owner,account:accounts.find(address=>address.toLowerCase()===window.tokenizeAccount?.toLowerCase()) || accounts[0]};
   availability.textContent=minted?`Token #${id} is minted. Owner: ${owner}`:`Token #${id} is available. Free mint · Sepolia gas applies.`;
   button();
   void updateProof(contract,id,owner,request);
   if(pending)void recover();
  }catch(error){await minimum;if(request===epoch){checking=false;mode='error';state=null;clearProof('Ownership and metadata unavailable. Refresh to retry.');notify('artwork:unavailable',{id,message:errorMessage(error)});availability.textContent=`Could not read availability: ${errorMessage(error)}`;button();}}
 }
 async function recover(){
  if(watching || !pending || !window.tokenizeWallet)return;
  watching=true;const record=pending;transaction(record.hash);
  try{
   const wallet=window.tokenizeWallet;
   if(await wallet.request({method:'eth_chainId'})!==CHAIN)return;
   const provider=new ethers.BrowserProvider(wallet);
   const receipt=await provider.getTransactionReceipt(record.hash);
   if(!receipt){feedback.textContent=`Token #${record.tokenId}: transaction pending. Check the explorer before submitting another transaction.`;return;}
   if(receipt.status===1){feedback.textContent=record.action==='transfer'?`Token #${record.tokenId} transferred successfully to ${record.recipient}.`:`Token #${record.tokenId} minted successfully.`;}else{feedback.textContent=record.action==='transfer'?'Transfer reverted. The NFT was not transferred by this transaction.':'Mint transaction reverted. No NFT was issued by this transaction.';}
   recordActivity(record,receipt.status===1?'confirmed':'reverted',receipt);save(null);void refresh();
  }catch(error){feedback.textContent=`Transaction confirmation unavailable: ${errorMessage(error)} Check the explorer before retrying.`;}
  finally{watching=false;button();}
 }
 const mintDialog=document.querySelector('#mint-dialog');
 const mintForm=document.querySelector('#mint-form');
 const mintClose=document.querySelector('#mint-close');
 const mintSubmit=document.querySelector('#mint-submit');
 const mintError=document.querySelector('#mint-review-error');
 let mintContext=null;
 function closeMint(){mintContext=null;mintDialog.close();}
 async function mintContract(context){
  const wallet=context.wallet;
  if(!wallet || selected()!==context.id || wallet!==window.tokenizeWallet || (window.tokenizeAccount && window.tokenizeAccount.toLowerCase()!==context.account.toLowerCase()))throw Error('Account or artwork changed. Review the mint again.');
  const [chain,accounts]=await Promise.all([wallet.request({method:'eth_chainId'}),wallet.request({method:'eth_accounts'})]);
  if(chain!==CHAIN)throw Error('Select Ethereum Sepolia in MetaMask.');
  if(!accounts.some(address=>address.toLowerCase()===context.account.toLowerCase()))throw Error('The selected account is no longer connected.');
  const provider=new ethers.BrowserProvider(wallet);
  const signer=await provider.getSigner(context.account);
  await checkedContract(provider,context.wallet);
  const contract=new ethers.Contract(ADDRESS,await abi,signer);
  if(await nft.minted(contract,context.id))throw Error(`Token #${context.id} has already been minted. Choose another artwork.`);
  return {provider,contract};
 }
 async function mint(){
  if(busy || pending || checking || !state?.account || state.minted)return;
  const context={id:selected(),account:state.account,wallet:window.tokenizeWallet};
  mintContext=context;mintError.textContent='';mintSubmit.disabled=true;
  document.querySelector('#mint-review-token').textContent=`Token #${context.id}`;
  document.querySelector('#mint-review-account').textContent=context.account;
  document.querySelector('#mint-review-gas').textContent='Calculating…';
  mintDialog.showModal();
  try{
   const {provider,contract}=await mintContract(context);
   const gasLimit=(await contract.mint.estimateGas(...nft.mintArgs(context.id)))*120n/100n;
   const fees=await provider.getFeeData(), fee=fees.maxFeePerGas || fees.gasPrice;
   if(mintContext!==context)return;
   document.querySelector('#mint-review-gas').textContent=fee?`${ethers.formatEther(gasLimit*fee)} Sepolia ETH`:'See gas estimate in MetaMask';
   mintSubmit.disabled=false;
  }catch(error){if(mintContext===context)mintError.textContent=errorMessage(error);}
 }
 mintClose.addEventListener('click',()=>{if(!busy)closeMint();});
 mintDialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();else mintContext=null;});
 mintForm.addEventListener('submit',async event=>{
  event.preventDefault();if(busy || pending || !mintContext || mintSubmit.disabled)return;
  const context=mintContext;busy=true;button();mintSubmit.disabled=true;mintClose.disabled=true;mintError.textContent='Confirm the transaction in MetaMask.';
  try{
   const {contract}=await mintContract(context);
   const gasLimit=(await contract.mint.estimateGas(...nft.mintArgs(context.id)))*120n/100n;
   await mintContract(context);
   if(mintContext!==context)throw Error('Mint review changed. Please try again.');
   const tx=await contract.mint(...nft.mintArgs(context.id),{gasLimit});
   save({hash:tx.hash,tokenId:context.id,account:context.account,action:'mint'});transaction(tx.hash);
   feedback.textContent=`Token #${context.id}: transaction submitted. Waiting for confirmation…`;
   closeMint();void recover();
  }catch(error){mintError.textContent=errorMessage(error);feedback.textContent=errorMessage(error);}
  finally{busy=false;mintClose.disabled=false;mintSubmit.disabled=false;button();void refresh();}
 });
 const transferDialog=document.querySelector('#transfer-dialog');
 const transferForm=document.querySelector('#transfer-form');
 const recipientInput=document.querySelector('#transfer-recipient');
 const transferSubmit=document.querySelector('#transfer-submit');
 const transferClose=document.querySelector('#transfer-close');
 const transferError=document.querySelector('#transfer-error');
 const review=document.querySelector('#transfer-review');
 let transferContext=null, transferReviewed=false;
 function resetReview(){transferReviewed=false;review.hidden=true;transferSubmit.textContent='Review transfer';}
 function openTransfer(){
  if(busy || pending || checking || !ownsSelected())return;
  transferContext={id:selected(),from:state.account,wallet:window.tokenizeWallet};
  recipientInput.value='';recipientInput.disabled=false;transferError.textContent='';resetReview();
  document.querySelector('#transfer-token').textContent=`Token #${transferContext.id}`;
  transferDialog.showModal();recipientInput.focus();
 }
 function closeTransfer(){transferDialog.close();transferContext=null;resetReview();}
 function recipientAddress(value,from){
  if(!ethers.isAddress(value))throw Error('Enter a valid Ethereum address (0x followed by 40 hexadecimal characters).');
  const recipient=ethers.getAddress(value);
  if(recipient===ethers.ZeroAddress)throw Error('The recipient cannot be the zero address.');
  if(recipient.toLowerCase()===from.toLowerCase())throw Error('Choose a different account as the recipient.');
  if(recipient.toLowerCase()===ADDRESS.toLowerCase())throw Error('The collection contract cannot receive this NFT.');
  return recipient;
 }
 async function transferContract(context){
  if(!context || selected()!==context.id || window.tokenizeWallet!==context.wallet || window.tokenizeAccount?.toLowerCase()!==context.from.toLowerCase())throw Error('Selected account or artwork changed. Reopen the transfer dialog.');
  const [chain,accounts]=await Promise.all([context.wallet.request({method:'eth_chainId'}),context.wallet.request({method:'eth_accounts'})]);
  if(chain!==CHAIN)throw Error('Switch MetaMask to Ethereum Sepolia.');
  if(!accounts.some(address=>address.toLowerCase()===context.from.toLowerCase()))throw Error('The sending account is no longer connected.');
  const provider=new ethers.BrowserProvider(context.wallet);
  const signer=await provider.getSigner(context.from);
  await checkedContract(provider,context.wallet);
  const contract=new ethers.Contract(ADDRESS,await abi,signer);
  if((await contract.ownerOf(context.id)).toLowerCase()!==context.from.toLowerCase())throw Error('This account no longer owns the NFT. Refresh ownership.');
  return {provider,contract};
 }
 recipientInput.addEventListener('input',()=>{resetReview();transferError.textContent='';});
 transferClose.addEventListener('click',()=>{if(!busy)closeTransfer();});
 transferDialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();else transferContext=null;});
 transferForm.addEventListener('submit',async event=>{
  event.preventDefault();if(busy || pending || !transferContext)return;
  const context=transferContext;
  busy=true;button();transferSubmit.disabled=true;transferClose.disabled=true;recipientInput.disabled=true;
  transferError.textContent=transferReviewed?'Preparing MetaMask confirmation…':'Checking recipient and estimating gas…';
  try{
   const recipient=recipientAddress(recipientInput.value.trim(),context.from);
   const {provider,contract}=await transferContract(context);
   const method=contract['safeTransferFrom(address,address,uint256)'];
   const gasLimit=(await method.estimateGas(context.from,recipient,context.id))*120n/100n;
   const fees=await provider.getFeeData();
   const fee=fees.maxFeePerGas || fees.gasPrice;
   // Review shows the actual sender, recipient, token and gas before any signature.
   if(!transferReviewed){
    if(transferContext!==context)throw Error('Transfer context changed. Reopen the dialog.');
    document.querySelector('#transfer-from').textContent=context.from;
    document.querySelector('#transfer-to').textContent=recipient;
    document.querySelector('#transfer-gas').textContent=fee?`${ethers.formatEther(gasLimit*fee)} Sepolia ETH`:'See gas estimate in MetaMask';
    review.hidden=false;transferReviewed=true;transferSubmit.textContent='Confirm in MetaMask';transferError.textContent='';
   }else{
    // Recheck again after estimation; never submit a stale account or token.
    await transferContract(context);
    if(transferContext!==context || window.tokenizeAccount?.toLowerCase()!==context.from.toLowerCase())throw Error('Account or artwork changed. Reopen the transfer dialog.');
    const tx=await method(context.from,recipient,context.id,{gasLimit});
    save({hash:tx.hash,tokenId:context.id,account:context.from,recipient,action:'transfer'});transaction(tx.hash);
    feedback.textContent=`Token #${context.id}: transfer submitted. Waiting for confirmation…`;
    closeTransfer();void recover();
   }
  }catch(error){transferError.textContent=errorMessage(error);feedback.textContent=errorMessage(error);resetReview();}
  finally{busy=false;transferSubmit.disabled=false;transferClose.disabled=false;recipientInput.disabled=false;button();void refresh(false);}
 });
 for(const event of ['wallet:change','wallet:provider','artwork:change'])window.addEventListener(event,()=>{
  if(transferContext && (selected()!==transferContext.id || window.tokenizeWallet!==transferContext.wallet || window.tokenizeAccount?.toLowerCase()!==transferContext.from.toLowerCase())){transferContext=null;transferDialog.close();resetReview();feedback.textContent='Transfer dialog closed because the account or artwork changed.';}
 });
 const proofOwner=document.querySelector('#proof-owner'), proofURI=document.querySelector('#proof-uri');
 const proofMetadata=document.querySelector('#proof-metadata'), proofArtwork=document.querySelector('#proof-artwork');
 const proofStatus=document.querySelector('#proof-status'), proofLoad=document.querySelector('#proof-load');
 let proof=null, proofRequest=0, proofURLs=[];
 function proofLink(url){
  if(!url.startsWith('data:'))return url;
  // Chromium blocks top-level data: navigation; Blob URLs keep proof links usable.
  const comma=url.indexOf(','),header=url.slice(5,comma),payload=url.slice(comma+1);
  const bytes=/;base64$/i.test(header)?Uint8Array.from(atob(payload),char=>char.charCodeAt(0)):decodeURIComponent(payload);
  const link=URL.createObjectURL(new Blob([bytes],{type:header.split(';')[0]}));
  proofURLs.push(link);return link;
 }
 document.querySelector('#proof-contract').textContent=`${ADDRESS.slice(0,8)}…${ADDRESS.slice(-6)}`;
 document.querySelector('#proof-contract').href=`${config.explorerUrl}/address/${ADDRESS}`;
 function clearProof(message){
  for(const url of proofURLs)URL.revokeObjectURL(url);proofURLs=[];
  ++proofRequest;proof=null;proofOwner.textContent=message;proofURI.textContent='—';
  proofMetadata.hidden=true;proofArtwork.hidden=true;proofLoad.disabled=true;proofStatus.textContent='';
 }
 async function loadProof(context){
  if(!context)return;const request=++proofRequest;
  proofLoad.disabled=true;proofStatus.textContent=nft.bonus?'Decoding on-chain metadata…':'Loading contract metadata…';
  try{
   const data=await nft.metadata(context.uri);
   if(proof!==context || request!==proofRequest || selected()!==context.id)return;
   proofArtwork.href=proofLink(data.image);proofArtwork.hidden=false;
   proofArtwork.textContent=nft.bonus?'Embedded SVG artwork ↗':'View original artwork ↗';
   proofStatus.textContent=`${data.name || `Token #${context.id}`} · Artist: ${data.artist || 'Not specified'}${nft.bonus?' · JSON and SVG read entirely from the contract.':''}`;
   notify('artwork:metadata',{id:context.id,data,source:'tokenURI',uri:context.uri});
  }catch(error){
   if(proof===context && request===proofRequest){
    proofStatus.textContent=`Contract metadata could not load: ${errorMessage(error)} Your NFT ownership is unaffected.`;
    notify('artwork:unavailable',{id:context.id,message:proofStatus.textContent});
   }
  }finally{if(proof===context && request===proofRequest)proofLoad.disabled=false;}
 }
 async function updateProof(contract,id,owner,request){
  if(request!==epoch)return;
  proofOwner.textContent=owner || 'Not minted yet';
  if(!owner){
   clearProof('Not minted yet');
   proofStatus.textContent='tokenURI becomes available after minting.';
   if(nft.bonus){
    try{
     const [svg,name]=await Promise.all([contract.artworkSVG(),contract.name()]);
     if(request!==epoch || selected()!==id)return;
     notify('artwork:metadata',{id,source:'artworkSVG',data:{name,artist:'hkarrach',description:'One original SVG edition, rendered directly from this contract. Mint token #1 to create its ownership and complete tokenURI.',image:nft.svgImage(svg),attributes:[{trait_type:'Storage',value:'Fully on-chain'},{trait_type:'Edition',value:'1 of 1'}]}});
     proofStatus.textContent='Live artworkSVG() preview. This token has not been minted yet.';
    }catch{if(request===epoch)notify('artwork:unavailable',{id,message:'The bonus artwork could not be read from this contract.'});}
   }else notify('artwork:preview',{id});
   return;
  }
  try{
   const uri=await contract.tokenURI(id);
   if(request!==epoch || selected()!==id)return;
   const url=nft.resourceURL(uri);if(proof?.id===id && proof.uri===uri)return;
   clearProof(owner);proof={id,uri,url};proofURI.textContent=uri;
   proofMetadata.href=proofLink(url);proofMetadata.hidden=false;proofLoad.disabled=false;
   void loadProof(proof);
  }catch{
   if(request===epoch){proofStatus.textContent='Owner confirmed; metadata lookup failed. Refresh to retry.';notify('artwork:unavailable',{id,message:proofStatus.textContent});}
  }
 }
 proofLoad.addEventListener('click',()=>void loadProof(proof));
 function recordActivity(record,status,receipt){
  if(!record)return;
  lastActivity={...record,status,chainId:parseInt(CHAIN,16),contractAddress:ADDRESS,updatedAt:new Date().toISOString(),...(receipt?{blockNumber:receipt.blockNumber}: {})};
  try{localStorage.setItem(HISTORY,JSON.stringify(lastActivity));}catch{}
  showActivity();
 }
 function showActivity(){
  if(!lastActivity)return;
  document.querySelector('#last-activity').textContent=`${lastActivity.action==='transfer'?'Transfer':'Mint'} #${lastActivity.tokenId} · ${lastActivity.status} · ${lastActivity.hash}`;
  document.querySelector('#export-activity').disabled=false;transaction(lastActivity.hash);
 }
 document.querySelector('#export-activity').addEventListener('click',()=>{
  if(!lastActivity)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(lastActivity,null,2)+'\n'],{type:'application/json'}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download=`art42-${lastActivity.action}-${lastActivity.tokenId}.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 showActivity();
 for(const event of ['wallet:change','wallet:provider','artwork:change'])window.addEventListener(event,()=>{
  if(mintContext && (selected()!==mintContext.id || window.tokenizeWallet!==mintContext.wallet || (window.tokenizeAccount && window.tokenizeAccount.toLowerCase()!==mintContext.account.toLowerCase()))){closeMint();feedback.textContent='Mint review closed because the account or artwork changed.';}
 });
 abi=fetch(config.abiUrl || 'art42-abi.json').then(response=>{if(!response.ok)throw Error('Contract interface unavailable. Refresh the page.');return response.json();});
 // Attach rejection handling even if no wallet is installed.
 abi.catch(error=>{feedback.textContent=error.message;});
 document.querySelector('#featured').addEventListener('click',event=>{if(!event.target.closest('.image-mint'))return;if(!state?.account && mode!=='network' && mode!=='error'){document.querySelector('#connect-wallet').click();return;}if(mode==='network'){window.tokenizeWallet?.request({method:'wallet_switchEthereumChain',params:[{chainId:CHAIN}]}).then(()=>refresh()).catch(error=>{feedback.textContent=errorMessage(error);});return;}if(mode==='error'){void refresh();return;}if(ownsSelected()){openTransfer();return;}void mint();});
 document.querySelector('#mint-refresh').addEventListener('click',()=>void refresh());
 for(const event of ['wallet:change','wallet:provider','artwork:change'])window.addEventListener(event,()=>queueMicrotask(()=>void refresh()));
 setInterval(()=>{if(!document.hidden && !busy && !checking)void refresh(false);},15000);
 if(pending){transaction(pending.hash);feedback.textContent='Checking your saved transaction…';}
 void refresh();
})();
