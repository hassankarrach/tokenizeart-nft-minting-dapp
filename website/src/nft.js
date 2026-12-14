import {BrowserProvider, Contract, formatEther, getAddress, isAddress, ZeroAddress} from 'ethers';

export const SEPOLIA_CHAIN = '0xaa36a7';

export function errorMessage(error) {
  if (error?.code === 4001 || error?.code === 'ACTION_REJECTED') return 'Cancelled in MetaMask.';
  if (error?.code === -32002) return 'A MetaMask request is already open.';
  if (error?.code === 'INSUFFICIENT_FUNDS') return 'Not enough Sepolia test ETH for gas.';
  return error?.shortMessage || error?.reason || error?.message || 'Request failed.';
}

export function resourceUrl(uri, gateway, image = false) {
  if (typeof uri !== 'string' || uri.length > 2_000_000) throw Error('Invalid NFT resource.');
  if (uri.startsWith('ipfs://')) {
    const path = uri.slice(7).replace(/^ipfs\//, '');
    if (!/^[a-zA-Z0-9]+(?:\/[^?#\\]*)?$/.test(path) || path.split('/').includes('..')) {
      throw Error('Invalid IPFS reference.');
    }
    return gateway + path;
  }
  if (image && /^data:image\/(svg\+xml|png|jpeg|webp|gif)[;,]/i.test(uri)) return uri;
  if (!image && /^data:application\/json[;,]/i.test(uri)) return uri;
  const url = new URL(uri);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('Unsupported NFT URL.');
  return url.href;
}

export async function loadMetadata(uri, gateway) {
  const url = resourceUrl(uri, gateway);
  let metadata;
  if (url.startsWith('data:')) {
    const [header, payload] = url.split(',', 2);
    const json = header.endsWith(';base64')
      ? new TextDecoder().decode(Uint8Array.from(atob(payload), character => character.charCodeAt(0)))
      : decodeURIComponent(payload);
    metadata = JSON.parse(json);
  } else {
    const response = await fetch(url, {signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw Error('Metadata gateway request failed.');
    metadata = await response.json();
  }
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) throw Error('Invalid metadata.');
  return {...metadata, image: resourceUrl(metadata.image, gateway, true)};
}

export async function readContract(wallet, config, abi) {
  if (!wallet) throw Error('Connect MetaMask first.');
  const chain = await wallet.request({method: 'eth_chainId'});
  if (chain !== SEPOLIA_CHAIN) throw Error('Switch MetaMask to Ethereum Sepolia.');
  const provider = new BrowserProvider(wallet);
  if (await provider.getCode(config.contractAddress) === '0x') {
    throw Error('No contract exists at this address on Sepolia.');
  }
  const contract = new Contract(config.contractAddress, abi, provider);
  const [erc721, metadata, supply] = await Promise.all([
    contract.supportsInterface('0x80ac58cd'),
    contract.supportsInterface('0x5b5e139f'),
    contract.MAX_SUPPLY(),
  ]);
  if (!erc721 || !metadata || Number(supply) !== config.maxSupply) {
    throw Error('This address is not compatible with this page.');
  }
  return {provider, contract};
}

export async function signingContract(wallet, account, config, abi) {
  const {provider, contract} = await readContract(wallet, config, abi);
  const accounts = await wallet.request({method: 'eth_accounts'});
  if (!accounts.some(value => value.toLowerCase() === account?.toLowerCase())) {
    throw Error('The selected account is no longer connected.');
  }
  const signer = await provider.getSigner(account);
  return {provider, contract: contract.connect(signer)};
}

export async function gasBudget(provider, estimate) {
  const fees = await provider.getFeeData();
  const price = fees.maxFeePerGas || fees.gasPrice;
  return price ? `${formatEther(estimate * price)} Sepolia ETH` : 'Check MetaMask';
}

export function validateRecipient(value, sender, contractAddress) {
  if (!isAddress(value)) throw Error('Enter a valid Ethereum address.');
  const recipient = getAddress(value);
  if (recipient === ZeroAddress) throw Error('The recipient cannot be the zero address.');
  if (recipient.toLowerCase() === sender.toLowerCase()) throw Error('Choose a different recipient.');
  if (recipient.toLowerCase() === contractAddress.toLowerCase()) throw Error('The NFT contract cannot receive itself.');
  return recipient;
}

export function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
