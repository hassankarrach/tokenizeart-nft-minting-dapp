import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {deploymentConfig} from '../../website/scripts/configure-client.mjs';

const freshCollection='0x1111111111111111111111111111111111111111';
const freshBonus='0x2222222222222222222222222222222222222222';
const config=deploymentConfig({ART42_CONTRACT_ADDRESS:freshCollection,ART42_BONUS_CONTRACT_ADDRESS:freshBonus});
assert.equal(config.collection.contractAddress,freshCollection);
assert.equal(config.bonus.contractAddress,freshBonus);
assert.equal(config.collection.maxSupply,10);
assert.equal(config.bonus.maxSupply,1);
assert.throws(()=>deploymentConfig({ART42_CONTRACT_ADDRESS:'0x'+'a'.repeat(64)}),/not a transaction hash/);
assert.throws(()=>deploymentConfig({ART42_BONUS_CONTRACT_ADDRESS:'0x'+'0'.repeat(40)}),/nonzero/);
assert.throws(()=>deploymentConfig({ART42_CONTRACT_ADDRESS:''}),/nonzero/);
assert.throws(()=>deploymentConfig({ART42_IPFS_GATEWAY:'javascript:alert(1)'}),/HTTPS/);
const script=fs.readFileSync('website/dist/config.js','utf8');
for(const pathname of ['/collection','/collection.html','/bonus','/bonus/','/bonus.html']){
 const context={window:{},location:{pathname}};vm.runInNewContext(script,context);
 assert.equal(context.window.ART42_CONFIG.kind,pathname.startsWith('/bonus')?'bonus':'collection');
}
const context={window:{ART42_CONFIG:config.bonus},URL,AbortSignal,TextDecoder,Uint8Array,atob,fetch:()=>{throw Error('Embedded metadata must not fetch any gateway.');}};
vm.runInNewContext(fs.readFileSync('website/dist/nft-client.js','utf8'),context);
const client=context.window.art42NFT;
const data={name:'42 — Édition',image:'data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64')};
const decoded=await client.metadata('data:application/json;base64,'+Buffer.from(JSON.stringify(data)).toString('base64'));
assert.equal(decoded.name,data.name);
assert.equal(decoded.image,data.image);
for(const value of ['javascript:alert(1)','data:text/html,<script>alert(1)</script>','http://insecure.test/1.png','ipfs://cid/../other'])assert.throws(()=>client.resourceURL(value,true));
console.log('Client configuration passed: separate addresses/routes, invalid address rejection, embedded Unicode metadata and safe resource URLs.');
