import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {configureClient,root} from './configure-client.mjs';

const deployments=configureClient();
const directory=path.join(root,'website/dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2','.ico':'image/x-icon'};
const port=Number(process.env.PORT || 8080);
const gatewayPort=Number(process.env.NFT_GATEWAY_PORT || 9443);
if(!Number.isInteger(port) || port<0 || port>65535)throw Error('PORT must be between 0 and 65535.');
if(!Number.isInteger(gatewayPort) || gatewayPort<1 || gatewayPort>65535)throw Error('NFT_GATEWAY_PORT must be between 1 and 65535.');
const gatewayCert=path.join(root,'.tools/nft-gateway/cert.pem');
const gatewayKey=path.join(root,'.tools/nft-gateway/key.pem');
let gateway;
function startGateway(){
 if(!fs.existsSync(gatewayCert) || !fs.existsSync(gatewayKey)){
  console.warn('NFT gateway skipped: local HTTPS certificate is missing. See documentation/local-nft-gateway.md.');
  return;
 }
 gateway=spawn('python3',[path.join(root,'documentation/local-nft-gateway.py'),'--cert',gatewayCert,'--key',gatewayKey,'--port',String(gatewayPort)],{cwd:root,stdio:'inherit'});
 gateway.on('error',error=>console.error(`NFT gateway could not start: ${error.message}`));
 gateway.on('exit',(code,signal)=>{if(code && !signal)console.error(`NFT gateway exited with code ${code}.`);gateway=null;});
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{gateway?.kill(signal);server.close();});
const server=http.createServer((request,response)=>{
 if(!['GET','HEAD'].includes(request.method)){response.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
 let route;try{route=decodeURIComponent(new URL(request.url,'http://localhost').pathname);}catch{response.writeHead(400).end();return;}
 if(/^\/(collection|bonus)\/$/.test(route)){response.writeHead(308,{Location:route.slice(0,-1)}).end();return;}
 if(route==='/' || route==='/index.html')route='/index.html';
 if(route==='/collection' || route==='/bonus')route+='.html';
 const file=path.resolve(directory,'.'+route);
 if(!file.startsWith(directory+path.sep) || route.split('/').some(part=>part.startsWith('.'))){response.writeHead(404).end();return;}
 fs.stat(file,(error,stat)=>{
  if(error || !stat.isFile()){response.writeHead(404).end('Not found');return;}
  const headers={'Content-Type':mime[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};
  // Keep existing artwork entrance videos seekable.
  let start=0,end=stat.size-1,status=200;
  if(request.headers.range){
   const match=/^bytes=(\d+)-(\d*)$/.exec(request.headers.range);
   if(!match){response.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();return;}
   start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),end):end;status=206;
   if(start>end || start>=stat.size){response.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();return;}
   headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;
  }
  headers['Content-Length']=Math.max(0,end-start+1);
  response.writeHead(status,headers);
  if(request.method==='HEAD' || !stat.size){response.end();return;}
  const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>response.destroy());stream.pipe(response);
 });
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is already in use. Stop the old preview server, or set PORT in .env.`:error.message);process.exitCode=1;});
server.listen(port,'0.0.0.0',()=>{
 console.log(`TokenizeArt: http://localhost:${server.address().port}`);
 for(const [route,config] of Object.entries(deployments))console.log(`/${route} → ${config.contractAddress}`);
 startGateway();
});
