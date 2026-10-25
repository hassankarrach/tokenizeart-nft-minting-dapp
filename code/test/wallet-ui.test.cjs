const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync('website/dist/wallet.js','utf8');
async function setup({gated=false,preferred=null,pathname}={}){
 const events={},nodes={},timers=[],navigation=[],storage=new Map(preferred?[['art42:account',preferred]]:[]);let time=0;
 class Node{
  constructor(){this.children=[];this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};this.parts={};}
  setAttribute(){}addEventListener(n,f){this[n]=f;}append(...items){this.children.push(...items);}replaceChildren(){this.children=[];}
  querySelector(s){return this.parts[s] ||=new Node();}showModal(){this.open=true;}close(){this.open=false;}
 }
 for(const id of ['#connect-wallet','#button-label','#wallet-status'])nodes[id]=new Node();
 const body=new Node(),html=new Node();
 const win={addEventListener(n,f){events[n]=f;},dispatchEvent(e){events[e.type]?.(e);}};
 const ctx={window:win,document:{body,documentElement:html,querySelector:id=>nodes[id],querySelectorAll:()=>[],createElement:()=>new Node()},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,o){this.type=type;this.detail=o.detail;}},setTimeout(fn,ms){timers.push({at:time+ms,fn});},location:{pathname:pathname || (gated?'/collection.html':'/'),assign:url=>navigation.push(url)}};
 vm.runInNewContext(code,ctx);
 const settle=async()=>{for(let i=0;i<15;i++)await new Promise(r=>setImmediate(r));};
 async function advance(ms){const end=time+ms;await settle();while(true){timers.sort((a,b)=>a.at-b.at);if(!timers.length || timers[0].at>end)break;const next=timers.shift();time=next.at;next.fn();await settle();}time=end;await settle();}
 function announce(rdns,name,wallet){events['eip6963:announceProvider']({detail:{info:{rdns,name},provider:wallet}});}
 return {win,nodes,body,html,navigation,storage,announce,advance,settle};
}
const A='0x1111111111111111111111111111111111111111',B='0x2222222222222222222222222222222222222222';
function wallet({authorized=true,delayed=false}={}){
 let reads=0,prompts=0,permissions=0;const listeners={};let exposed=authorized?[A,B]:[];
 return {listeners,get prompts(){return prompts;},get permissions(){return permissions;},on(n,f){listeners[n]=f;},async request({method}){
  if(method==='eth_accounts')return delayed && ++reads===1?[]:exposed;
  if(method==='eth_requestAccounts'){prompts++;exposed=[A,B];return exposed;}
  if(method==='wallet_requestPermissions'){permissions++;exposed=[B,A];return [];}
 }};
}
(async()=>{
 let t=await setup({gated:true,preferred:B}),meta=wallet({delayed:true}),other=wallet();
 t.announce('io.rabby','Rabby',other);assert.equal(t.win.tokenizeWallet,undefined,'Only MetaMask should be selected');
 t.announce('io.metamask','MetaMask',meta);await t.advance(3000);
 assert.equal(t.win.tokenizeWallet,meta);assert.equal(t.win.tokenizeAccount,B);assert.equal(meta.prompts,0);assert.equal(t.body.children[0].classes.has('is-visible'),false);assert.equal(t.navigation.length,0);
 t.nodes['#connect-wallet'].click();const dialog=t.body.children[1],options=dialog.querySelector('.wallet-options');assert.equal(options.children.length,2);
 options.children[0].click();assert.equal(t.win.tokenizeAccount,A);assert.equal(t.storage.get('art42:account'),A);assert.equal(meta.prompts,0,'Selecting an exposed account needs no permissions prompt');
 meta.listeners.accountsChanged([B,A]);assert.equal(t.win.tokenizeAccount,B,'Follow MetaMask account changes');
 t.nodes['#connect-wallet'].click();dialog.querySelector('.manage-accounts').click();await t.settle();assert.equal(meta.permissions,1);assert.equal(t.win.tokenizeAccount,B);
 meta.listeners.accountsChanged([]);await t.advance(1200);assert.deepEqual(t.navigation,['./']);
 t=await setup({gated:true});await t.advance(6000);assert.deepEqual(t.navigation,['./'],'Unauthorized direct visit returns home');
 t=await setup();meta=wallet({authorized:false});t.announce('io.metamask','MetaMask',meta);t.nodes['#connect-wallet'].click();await t.settle();assert.equal(t.navigation.length,0);assert.equal(t.body.children[0].classes.has('is-visible'),true);await t.advance(1200);assert.deepEqual(t.navigation,['collection.html']);assert.equal(meta.prompts,1);
 for(const pathname of ['/collection','/bonus','/bonus.html']){t=await setup({pathname});meta=wallet();t.announce('io.metamask','MetaMask',meta);await t.advance(3000);assert.equal(t.navigation.length,0);t.nodes['#connect-wallet'].click();assert.equal(t.body.children[1].open,true,'All edition routes open the account picker');}
 console.log('Passed MetaMask account checks: selected-account restoration, picker, permission management, accountsChanged, unauthorized gate, disconnect redirect and loading transition.');
})().catch(e=>{console.error(e);process.exitCode=1;});
