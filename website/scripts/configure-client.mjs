import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {getAddress, ZeroAddress} from 'ethers';

export const root=fileURLToPath(new URL('../../',import.meta.url));
export function deploymentConfig(env=process.env){
 const address=(key,fallback)=>{
  const value=env[key]===undefined?fallback:env[key].trim();
  try{const result=getAddress(value);if(result===ZeroAddress)throw Error();return result;}
  catch{throw Error(`${key} must be a nonzero Ethereum contract address (0x + 40 hex characters), not a transaction hash.`);}
 };
 const gateway=new URL(env.ART42_IPFS_GATEWAY || 'https://beige-joint-horse-902.mypinata.cloud/ipfs/');
 if(gateway.protocol!=='https:' || gateway.username || gateway.password || gateway.search || gateway.hash)throw Error('ART42_IPFS_GATEWAY must be a public HTTPS path gateway URL.');
 const common={chainId:'0xaa36a7',explorerUrl:'https://sepolia.etherscan.io',ipfsGateway:gateway.href.replace(/\/?$/,'/')};
 return {
  collection:{...common,kind:'collection',contractAddress:address('ART42_CONTRACT_ADDRESS','0xae475e3209c9de138a1911417f632a957712fe3a'),abiUrl:'art42-abi.json',maxSupply:10},
  bonus:{...common,kind:'bonus',contractAddress:address('ART42_BONUS_CONTRACT_ADDRESS','0xc4ce85c6b21219755ccee38b948084cf92314cfd'),abiUrl:'art42-onchain-abi.json',maxSupply:1},
 };
}
export function configureClient(){
 const envFile=path.join(root,'.env');
 if(fs.existsSync(envFile))process.loadEnvFile(envFile);
 const deployments=deploymentConfig();
 fs.writeFileSync(path.join(root,'website/public/config.json'),JSON.stringify(deployments,null,2));
 return deployments;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const deployments=configureClient();
 for(const [route,config] of Object.entries(deployments))console.log(`/${route}: ${config.contractAddress} · Ethereum Sepolia`);
}
