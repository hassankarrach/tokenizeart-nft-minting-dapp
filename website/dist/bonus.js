/* The single bonus edition is rendered from eth_call results, never a local SVG. */
(() => {
 window.selectedTokenId=1;
 const image=document.querySelector('#bonus-image');
 const source=document.querySelector('#artwork-source');
 const heading=document.querySelector('#artwork-heading h1');
 const details=document.querySelector('#active-details');
 window.addEventListener('artwork:metadata',event=>{
  if(event.detail.id!==1)return;
  const {data,source:origin}=event.detail;
  image.src=data.image;image.alt=data.name;
  heading.textContent=data.name;
  const description=document.createElement('p');description.className='description';description.textContent=data.description;
  const traits=document.createElement('div');traits.className='traits';
  for(const attribute of data.attributes){
   const item=document.createElement('div'),key=document.createElement('small'),value=document.createElement('span');
   key.textContent=attribute.trait_type;value.textContent=attribute.value;item.append(key,value);traits.append(item);
  }
  details.replaceChildren(description,traits);
  source.textContent=origin==='tokenURI'?'Live tokenURI · metadata and SVG fully on-chain':'Live artworkSVG() · preview before minting';
 });
 window.addEventListener('artwork:unavailable',event=>{
  image.removeAttribute('src');source.textContent=event.detail.message;
 });
 image.addEventListener('error',()=>{image.removeAttribute('src');source.textContent='The contract image could not be displayed. Check Ownership for its original URI.';});
})();
