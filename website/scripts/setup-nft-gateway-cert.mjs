import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=fileURLToPath(new URL('../../',import.meta.url));
const gatewayDir=path.join(root,'.tools/nft-gateway');
const caDir=path.join(os.homedir(),'.local/share/tokenizeart/nft-gateway');
const caKey=path.join(caDir,'rootCA-key.pem');
const caCert=path.join(caDir,'rootCA.pem');
const cert=path.join(gatewayDir,'cert.pem');
const key=path.join(gatewayDir,'key.pem');
const csr=path.join(gatewayDir,'server.csr');
const extensions=path.join(gatewayDir,'server.ext');

function run(args){
 const result=spawnSync('openssl',args,{encoding:'utf8'});
 if(result.error)throw Error(`Could not run OpenSSL: ${result.error.message}`);
 if(result.status!==0)throw Error(`OpenSSL failed: ${(result.stderr || result.stdout).trim()}`);
 return result.stdout.trim();
}

function exists(file){
 try{fs.accessSync(file);return true;}
 catch(error){if(error.code==='ENOENT')return false;throw error;}
}

function createCA(){
 const hasKey=exists(caKey),hasCert=exists(caCert);
 if(hasKey!==hasCert)throw Error(`The local CA is incomplete. Keep both ${caKey} and ${caCert}, or remove the trusted CA in Brave before creating a new one.`);
 fs.mkdirSync(caDir,{recursive:true,mode:0o700});
 fs.chmodSync(caDir,0o700);
 if(!hasKey){
  run([
   'req','-x509','-newkey','rsa:3072','-nodes','-sha256','-days','3650',
   '-keyout',caKey,'-out',caCert,
   '-subj','/CN=TokenizeArt Local NFT Gateway Root CA',
   '-addext','basicConstraints=critical,CA:TRUE,pathlen:0',
   '-addext','keyUsage=critical,keyCertSign,cRLSign',
   '-addext','subjectKeyIdentifier=hash',
  ]);
 }
 fs.chmodSync(caKey,0o600);
 const keyPublic=run(['pkey','-in',caKey,'-pubout']);
 const certPublic=run(['x509','-in',caCert,'-pubkey','-noout']);
 if(keyPublic!==certPublic)throw Error('The local CA certificate does not match its private key.');
 run(['x509','-in',caCert,'-checkend','0','-noout']);
}

function createServerCertificate(){
 fs.mkdirSync(gatewayDir,{recursive:true,mode:0o700});
 fs.chmodSync(gatewayDir,0o700);
 run([
  'req','-new','-newkey','rsa:2048','-nodes',
  '-keyout',key,'-out',csr,'-subj','/CN=localhost',
 ]);
 fs.chmodSync(key,0o600);
 fs.writeFileSync(extensions,[
  'basicConstraints=critical,CA:FALSE',
  'keyUsage=critical,digitalSignature,keyEncipherment',
  'extendedKeyUsage=serverAuth',
  'subjectAltName=@alt_names',
  '[alt_names]',
  'DNS.1=localhost',
  'DNS.2=*.ipfs.localhost',
  'IP.1=127.0.0.1',
  'IP.2=::1',
  '',
 ].join('\n'),{mode:0o600});
 try{
  run([
   'x509','-req','-in',csr,'-CA',caCert,'-CAkey',caKey,'-CAcreateserial',
   '-out',cert,'-days','365','-sha256','-extfile',extensions,
  ]);
 }finally{
  fs.rmSync(csr,{force:true});
  fs.rmSync(extensions,{force:true});
 }
 run(['verify','-CAfile',caCert,cert]);
 run(['x509','-in',cert,'-noout','-checkhost','localhost']);
 run(['x509','-in',cert,'-noout','-checkhost','bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu.ipfs.localhost']);
 run(['x509','-in',cert,'-noout','-checkhost','bafybeigubjamznw3cys7nnwrq5sclsxo73n6im3vf6ax4lwpkambolapju.ipfs.localhost']);
 run(['x509','-in',cert,'-noout','-checkip','127.0.0.1']);
 run(['x509','-in',cert,'-noout','-checkip','::1']);
}

try{
 createCA();
 createServerCertificate();
 console.log('Created the local HTTPS certificate for localhost and both collection CID subdomains.');
 console.log(`In Brave, open brave://settings/certificates and import this CA under Authorities:\n${caCert}`);
 console.log('Trust it for identifying websites, then restart Brave. This browser trust step is required once per browser profile.');
 console.log('The CA private key is stored outside the repository. Do not share it. The server certificate is ignored by Git under .tools/.');
 console.log('After Brave trusts the CA, run npm start to start the website and NFT gateway.');
}catch(error){
 console.error(`NFT gateway certificate setup failed: ${error.message}`);
 process.exitCode=1;
}
