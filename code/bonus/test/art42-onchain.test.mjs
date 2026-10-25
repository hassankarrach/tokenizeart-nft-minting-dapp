import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import ganache from 'ganache';
import { BrowserProvider, ContractFactory, ZeroAddress } from 'ethers';
import { compileBonus } from '../../../deployment/bonus/compile.mjs';

let chain, provider, users, compiled;
before(async () => {
  compiled = compileBonus(true);
  chain = ganache.provider({ logging: { quiet: true }, chain: { hardfork: 'shanghai' }, wallet: { totalAccounts: 3 } });
  provider = new BrowserProvider(chain, undefined, { cacheTimeout: -1 });
  provider.pollingInterval = 10;
  users = await Promise.all([0, 1, 2].map(index => provider.getSigner(index)));
});
after(async () => { await provider.destroy(); await chain.disconnect(); });

async function deploy(name = 'Art42OnChain') {
  const source = name === 'Art42OnChain' ? 'code/bonus/Art42OnChain.sol' : 'code/bonus/test/Receivers.sol';
  const artifact = compiled.contracts[source][name];
  const contract = await new ContractFactory(artifact.abi, artifact.evm.bytecode.object, users[0]).deploy();
  await contract.waitForDeployment();
  return contract;
}
const send = async promise => (await promise).wait();
async function rejects(promise) {
  await assert.rejects(async () => { const result = await promise; if (result?.wait) await result.wait(); });
}

test('single-token ERC-721 interfaces, nonexistent tokens, and nonpayable mint', async () => {
  const edition = await deploy();
  assert.equal(await edition.MAX_SUPPLY(), 1n);
  assert.equal(await edition.TOKEN_ID(), 1n);
  assert.equal(await edition.totalMinted(), 0n);
  for (const interfaceId of ['0x01ffc9a7', '0x80ac58cd', '0x5b5e139f']) {
    assert.equal(await edition.supportsInterface(interfaceId), true);
  }
  assert.equal(await edition.supportsInterface('0xffffffff'), false);
  for (const id of [0, 1, 2]) await rejects(edition.tokenURI(id));
  await rejects(edition.mint({ value: 1n }));
  assert.equal(await edition.totalMinted(), 0n);
  assert.ok(compiled.contract.evm.deployedBytecode.object.length / 2 < 24576);
});

test('minted metadata and complete self-contained artwork come from chain reads alone', async () => {
  const edition = await deploy();
  const receipt = await send(edition.connect(users[1]).mint());
  const holder = await users[1].getAddress();
  assert.equal(await edition.ownerOf(1), holder);
  assert.equal(await edition.totalMinted(), 1n);
  const event = receipt.logs.map(log => { try { return edition.interface.parseLog(log); } catch { return null; } })
    .find(log => log?.name === 'Transfer');
  assert.equal(event.args.from, ZeroAddress);
  assert.equal(event.args.to, holder);
  assert.equal(event.args.tokenId, 1n);

  const uri = await edition.tokenURI(1);
  assert.ok(uri.startsWith('data:application/json;base64,'));
  // Fetching a data URI performs no HTTP/IPFS request, as in a wallet's JSON fetch.
  const metadata = await (await fetch(uri)).json();
  assert.equal(metadata.name, '42 - On-chain Edition');
  assert.equal(metadata.artist, 'hkarrach');
  assert.ok(metadata.image.startsWith('data:image/svg+xml;base64,'));
  const svg = Buffer.from(metadata.image.split(',')[1], 'base64').toString('utf8');
  assert.equal(svg, await edition.artworkSVG());
  assert.match(svg, /^<svg\b/);
  assert.match(svg, /<title>42 - On-chain Edition<\/title>/);
  assert.match(svg, /<path\b/);
  assert.doesNotMatch(svg, /(?:href\s*=|url\(|<script\b|<foreignObject\b|ipfs:\/\/)/i);
  assert.equal(metadata.image, 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'));
  console.log(`Bonus mint gas: ${receipt.gasUsed}; SVG: ${Buffer.byteLength(svg)} bytes; tokenURI: ${Buffer.byteLength(uri)} bytes.`);
});

test('transfer and approval work, and the edition cannot be minted again after transfer', async () => {
  const edition = await deploy();
  const [owner, recipient, operator] = await Promise.all(users.map(user => user.getAddress()));
  await send(edition.mint());
  await rejects(edition.connect(users[1]).transferFrom(owner, recipient, 1));
  await rejects(edition.transferFrom(owner, ZeroAddress, 1));
  await send(edition.approve(operator, 1));
  await send(edition.connect(users[2]).transferFrom(owner, recipient, 1));
  assert.equal(await edition.ownerOf(1), recipient);
  assert.equal(await edition.getApproved(1), ZeroAddress);
  await rejects(edition.mint());
  await rejects(edition.connect(users[1]).mint());
  assert.equal(await edition.totalMinted(), 1n);
});

test('failed safe-mint callback rolls back; reentry cannot issue a second edition', async () => {
  const edition = await deploy();
  const nonReceiver = await deploy('NonReceiver');
  await rejects(nonReceiver.claim(edition.target, { gasLimit: 500000 }));
  assert.equal(await edition.totalMinted(), 0n);
  await rejects(edition.ownerOf(1));
  const receiver = await deploy('ReentrantReceiver');
  await send(receiver.claim(edition.target));
  assert.equal(await receiver.reentrySucceeded(), false);
  assert.equal(await edition.ownerOf(1), receiver.target);
  assert.equal(await edition.totalMinted(), 1n);
});
