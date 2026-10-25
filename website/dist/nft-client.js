/* Shared adapters for the two project contracts. No wallet writes here. */
(() => {
 const config=window.ART42_CONFIG, bonus=config.kind==='bonus';
 function resourceURL(uri,image=false){
  if(typeof uri!=='string' || uri.length>2_000_000)throw Error('Missing or oversized NFT resource.');
  if(uri.startsWith('ipfs://')){
   const value=uri.slice(7).replace(/^ipfs\//,'');
   if(!/^[a-zA-Z0-9]+(?:\/[^?#\\]*)?$/.test(value) || value.split('/').includes('..'))throw Error('Invalid IPFS reference.');
   return config.ipfsGateway+value;
  }
  if(image && /^data:image\/(?:svg\+xml|png|jpeg|webp|gif)(?:;base64,|;utf8,|;charset=utf-8,|,)/i.test(uri))return uri;
  if(!image && /^data:application\/json(?:;charset=utf-8)?(?:;base64)?,/i.test(uri))return uri;
  const url=new URL(uri);
  if(url.protocol!=='https:' || url.username || url.password)throw Error('Unsupported NFT resource URL.');
  return url.href;
 }
 function decodeJSON(uri){
  const comma=uri.indexOf(','),header=uri.slice(0,comma),payload=uri.slice(comma+1);
  return JSON.parse(/;base64$/i.test(header)?new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(payload),char=>char.charCodeAt(0))):decodeURIComponent(payload));
 }
 async function metadata(uri){
  const url=resourceURL(uri);
  let data;
  if(url.startsWith('data:'))data=decodeJSON(url);
  else{
   const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('The gateway could not retrieve this token’s metadata.');
   const raw=await response.text();
   if(raw.length>2_000_000)throw Error('NFT metadata is too large.');
   data=JSON.parse(raw);
  }
  if(!data || typeof data!=='object' || Array.isArray(data))throw Error('Invalid NFT metadata.');
  return {...data,name:typeof data.name==='string'?data.name:'Untitled NFT',description:typeof data.description==='string'?data.description:'',artist:typeof data.artist==='string'?data.artist:'Not specified',image:resourceURL(data.image,true),attributes:Array.isArray(data.attributes)?data.attributes.filter(item=>item && typeof item.trait_type==='string' && ['string','number'].includes(typeof item.value)):[]};
 }
 const svgImage=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 async function validate(provider,contract){
  const code=await provider.getCode(config.contractAddress);
  if(code==='0x')throw Error('No contract exists at the configured address on Sepolia.');
  const [erc721,metadataInterface,supply]=await Promise.all([contract.supportsInterface('0x80ac58cd'),contract.supportsInterface('0x5b5e139f'),contract.MAX_SUPPLY()]);
  if(!erc721 || !metadataInterface || Number(supply)!==config.maxSupply)throw Error(`The configured address is incompatible with this ${bonus?'single-token bonus':'ten-token collection'} page.`);
  if(bonus){if(Number(await contract.TOKEN_ID())!==1)throw Error('The bonus contract must use token ID 1.');await contract.artworkSVG();}
  else await contract.isMinted(1);
 }
 window.art42NFT=Object.freeze({bonus,resourceURL,metadata,svgImage,validate,
  minted:async(contract,id)=>bonus?Number(await contract.totalMinted())!==0:contract.isMinted(id),
  mintArgs:id=>bonus?[]:[id],
 });
})();
