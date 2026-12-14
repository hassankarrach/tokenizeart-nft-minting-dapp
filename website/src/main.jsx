import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import {useWallet} from './useWallet';
import {useNft} from './useNft';
import {useTransaction} from './useTransaction';
import {resourceUrl, SEPOLIA_CHAIN} from './nft';

const at = selector => document.querySelector(selector);
const place = (selector, content) => at(selector) && createPortal(content, at(selector));
const number = id => String(id).padStart(2, '0');
const title = item => item?.name?.replace(/^42 — /, '').replace(/ #\d+$/, '') || 'Artwork';
const trait = (item, key) => item?.attributes?.find(value => value.trait_type === key)?.value || 'None';
const accents = {Common: '#d8c487', Uncommon: '#6ed7bf', Rare: '#c595e9', Legendary: '#73c8ee'};

function useJson(url) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let active = true;
    fetch(url).then(response => {
      if (!response.ok) throw Error(`Could not load ${url}`);
      return response.json();
    }).then(value => { if (active) setData(value); })
      .catch(error => { if (active) setData({error: error.message}); });
    return () => { active = false; };
  }, [url]);
  return data;
}

function useViewableUrl(uri, gateway) {
  const [href, setHref] = useState(null);
  useEffect(() => {
    if (!uri) { setHref(null); return; }
    let active = true;
    let blobUrl = null;
    try {
      const url = resourceUrl(uri, gateway, uri.startsWith('data:image/'));
      if (!url.startsWith('data:')) { setHref(url); return; }
      fetch(url).then(response => response.blob()).then(blob => {
        blobUrl = URL.createObjectURL(blob);
        if (active) setHref(blobUrl);
        else URL.revokeObjectURL(blobUrl);
      }).catch(() => { if (active) setHref(null); });
    } catch { setHref(null); }
    return () => { active = false; if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [uri, gateway]);
  return href;
}

function WalletPicker({wallet, close}) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return createPortal(<dialog ref={dialog} className="wallet-picker" aria-labelledby="wallet-picker-title" onClose={close}>
    <div className="wallet-picker-heading"><div><p>YOUR WALLET. YOUR COLLECTION.</p><h2 id="wallet-picker-title">MetaMask accounts</h2></div>
      <button className="wallet-close" onClick={() => dialog.current?.close()} aria-label="Close account picker">×</button></div>
    <p className="wallet-picker-note">Choose an account to use for minting.</p>
    <div className="wallet-options">{wallet.accounts.map(address => <button key={address} className="wallet-option" aria-pressed={wallet.account === address}
      onClick={() => { wallet.setAccount(address); dialog.current?.close(); }}>
      <span className="wallet-initial">{address.slice(2, 4).toUpperCase()}</span><span>{address.slice(0, 8)}…{address.slice(-6)}</span>
      <span>{wallet.account === address ? 'Selected' : 'Use account'}</span>
    </button>)}</div>
    <button className="manage-accounts" onClick={() => wallet.connect(true)}>Manage accounts in MetaMask ↗</button>
  </dialog>, document.body);
}

function WalletControls({wallet, home}) {
  const [picker, setPicker] = useState(false);
  useEffect(() => {
    const button = at('#connect-wallet');
    if (!button) return;
    const click = () => {
      if (home && wallet.account) { location.assign('/collection'); return; }
      if (!wallet.account) { void wallet.connect().then(connected => { if (home && connected) location.assign('/collection'); }); return; }
      setPicker(true);
    };
    button.addEventListener('click', click);
    return () => button.removeEventListener('click', click);
  }, [wallet.account, wallet.connect, home]);
  const short = address => `${address.slice(0, 6)}…${address.slice(-4)}`;
  return <>
    {place('#button-label', home && wallet.account ? 'Enter collection' : wallet.account ? short(wallet.account) : 'Connect Wallet')}
    {place('#wallet-status', wallet.message || (wallet.account ? `MetaMask · ${short(wallet.account)}` : ''))}
    {picker && <WalletPicker wallet={wallet} close={() => setPicker(false)} />}
  </>;
}

const columns = [[1, 4, 7, 10], [2, 5, 8], [3, 6, 9]];
const descriptions = ['Campus tiger', 'Lounging shark with bottles and a glass', 'Ginger cat in green beanie', 'Horse on a pink scooter', 'Frog in formal clothing', 'Web-patterned dinosaur chasing a superhero', 'Rabbit performing a side kick', 'Older character in a toy truck', 'Football character holding a baguette', 'Blue-clothed martial artist'];
function Home({wallet}) {
  return <>
    <WalletControls wallet={wallet} home />
    {place('#gallery-columns', columns.map((ids, index) => <div className="column" key={index}><div className="track" style={{'--duration': `${46 + index * 7}s`}}>
      {[0, 1].map(repeat => <div className="set" key={repeat}>{ids.map(id => <figure className={`art ${id === 6 ? 'duo' : id === 4 ? 'food' : ''}`} key={id}>
        <img src={`/assets/character-${number(id)}-branded.png`} alt={descriptions[id - 1]} decoding="async" />
      </figure>)}</div>)}
    </div></div>))}
  </>;
}

function Card({item, selected, select}) {
  const tier = trait(item, 'Rarity');
  return <article className={`card collectible-card ${selected ? 'selected' : ''}`} data-id={item.token_id} style={{'--card-accent': accents[tier]}}>
    <button className="image-button" aria-label={`View ${title(item)}`} aria-pressed={selected} onClick={select}>
      <span className="card-window"><img className="card-artwork" src={item.image.startsWith('http') ? item.image : `/${item.image}`} alt={title(item)} loading="lazy" /></span>
      <span className="card-topline"><span>42 ORIGINALS</span><span>#{number(item.token_id)}</span></span>
    </button>
    <div className="card-body"><svg className="card-plinth" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={`plinth-${item.token_id}`} x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stopColor="#303432" /><stop offset="0.55" stopColor="#101411" /><stop offset="1" stopColor="#020403" /></linearGradient></defs>
      <path d="M1 2 L20 20 H136 L153 37 V57 L171 76 H278 L299 56 V108 L288 119 H12 L1 108 Z" fill={`url(#plinth-${item.token_id})`} />
      <path d="M1 2 L20 20 H136 L153 37 V57 L171 76 H278 L299 56" fill="none" stroke="#dce5d5" strokeOpacity=".65" strokeWidth="1.5" />
      <path d="M1 2 V108 L12 119 H288 L299 108 V56 M12 116 H288" fill="none" stroke="#5d685e" strokeOpacity=".6" strokeWidth="1" />
    </svg><div className="plinth-title"><h3>{title(item)}</h3></div><div className="card-bottom"><span className="card-rarity">{tier}</span></div></div>
  </article>;
}

function MintReview({transaction, tokenId, account}) {
  const review = transaction.review;
  return <>
    <div className="transfer-heading"><div><p>YOUR COLLECTION</p><h2 id="mint-title">Mint artwork</h2></div><button id="mint-close" type="button" onClick={() => { transaction.setReview(null); at('#mint-dialog').close(); }} aria-label="Close mint review">×</button></div>
    <p id="mint-review-token">Token #{tokenId}</p><p className="transfer-network">Ethereum Sepolia · Free mint</p>
    <dl><dt>Mint to</dt><dd id="mint-review-account">{account}</dd><dt>Estimated gas budget</dt><dd id="mint-review-gas">{review?.budget}</dd></dl>
    <p id="mint-review-error" role="status">{transaction.message}</p>
    <button id="mint-submit" type="button" disabled={transaction.busy} onClick={transaction.submit}>Confirm in MetaMask</button>
  </>;
}

function ActionIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /><path d="M20 3v4M22 5h-4M4 17v2M5 18H3" /></svg>;
}

function Edition({bonus, config, catalog, wallet}) {
  const [tokenId, setTokenId] = useState(1);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('artwork');
  const [playIntro, setPlayIntro] = useState(false);
  const abi = useJson(bonus ? '/art42-onchain-abi.json' : '/art42-abi.json');
  const item = bonus ? {name: '42 On-chain', description: 'A one of one SVG NFT stored completely on-chain.', attributes: []}
    : catalog?.items?.find(value => value.token_id === tokenId);
  const nft = useNft({wallet: wallet.wallet, chain: wallet.chain, config, abi: Array.isArray(abi) ? abi : null, tokenId, bonus});
  const transaction = useTransaction({wallet: wallet.wallet, account: wallet.account, config, abi, tokenId, bonus, nft});
  const data = nft.metadata || item;
  const metadataLink = useViewableUrl(nft.uri, config.ipfsGateway);
  const artworkLink = useViewableUrl(nft.metadata?.image, config.ipfsGateway);
  const image = nft.metadata?.image || (bonus ? nft.preview : item?.image && `/${item.image}`);
  const items = useMemo(() => (catalog?.items || []).filter(value =>
    (filter === 'All' || trait(value, 'Rarity') === filter) &&
    `${value.name} ${value.attributes?.map(a => a.value).join(' ')}`.toLowerCase().includes(search.toLowerCase())
  ), [catalog, filter, search]);
  const index = items.findIndex(value => value.token_id === tokenId);
  const video = !bonus && !nft.metadata && [1, 2, 4].includes(tokenId)
    ? `/assets/video/character-${number(tokenId)}-intro.mp4` : null;

  useEffect(() => {
    const input = at('#search');
    if (!input) return;
    const change = event => setSearch(event.target.value);
    input.addEventListener('input', change);
    return () => input.removeEventListener('input', change);
  }, []);
  useEffect(() => {
    if (wallet.account) { document.documentElement.classList.remove('wallet-guard'); return; }
    document.documentElement.classList.add('wallet-guard');
    const timer = setTimeout(() => { if (!wallet.account) location.assign('/'); }, 4500);
    return () => clearTimeout(timer);
  }, [wallet.account]);
  useEffect(() => {
    for (const name of ['artwork', 'ownership', 'activity']) {
      at(`#panel-${name}`).hidden = tab !== name;
    }
  }, [tab]);
  useEffect(() => { setPlayIntro(Boolean(video) && !matchMedia('(prefers-reduced-motion: reduce)').matches); }, [tokenId]);
  useEffect(() => { for (const selector of ['#mint-dialog', '#transfer-dialog']) { const dialog = at(selector); if (dialog?.open) dialog.close(); } }, [tokenId, wallet.account]);

  useEffect(() => {
    const link = (selector, href) => { const node = at(selector); if (node) { node.hidden = !href; if (href) node.href = href; } };
    link('#proof-contract', `${config.explorerUrl}/address/${config.contractAddress}`);
    link('#proof-metadata', metadataLink);
    link('#proof-artwork', artworkLink);
    link('#mint-transaction', (transaction.pending || transaction.activity)?.hash && `${config.explorerUrl}/tx/${(transaction.pending || transaction.activity).hash}`);
  }, [config, metadataLink, artworkLink, transaction.pending, transaction.activity]);

  const primary = transaction.pending ? 'Transaction pending' : transaction.busy ? 'Confirm in wallet' : nft.status === 'loading' ? 'Checking…'
    : !wallet.account ? 'Connect wallet' : wallet.chain !== SEPOLIA_CHAIN ? 'Switch to Sepolia'
    : transaction.action === 'transfer' ? 'Transfer NFT' : transaction.action === 'mint' ? 'Mint artwork' : 'Already minted';
  const primaryClick = () => {
    if (!wallet.account) { void wallet.connect(); return; }
    if (wallet.chain !== SEPOLIA_CHAIN) { void wallet.switchToSepolia(); return; }
    if (transaction.action === 'transfer') { at('#transfer-dialog').showModal(); return; }
    if (transaction.action === 'mint') void transaction.prepare('mint');
  };
  useEffect(() => {
    if (transaction.review?.action === 'mint' && !at('#mint-dialog')?.open) at('#mint-dialog')?.showModal();
    if (transaction.pending) at('#transfer-dialog')?.close();
  }, [transaction.review, transaction.pending]);

  return <>
    <WalletControls wallet={wallet} />
    {place('#featured', <>
      {image ? <img className="artwork-slide" src={image} alt={title(data)} data-token={tokenId} /> : <p className="loading">{bonus ? 'Loading on-chain artwork…' : 'Loading collection…'}</p>}
      {playIntro && video && <video className="artwork-video" src={video} autoPlay muted playsInline poster="/assets/scene-base.png" onEnded={() => setPlayIntro(false)} onError={() => setPlayIntro(false)} />}
      <div className="image-top"><span>{bonus ? 'ON-CHAIN EDITION' : 'TOKENIZEART ORIGINALS'}</span><span>{`#${number(tokenId)} / ${bonus ? '01' : '10'}`}</span></div>
      {!bonus && <span className="scene-rarity">{trait(item, 'Rarity')}</span>}
      <div className="image-bottom">{bonus && <span className="badge">ONE OF ONE</span>}
        <button className="image-mint" type="button" disabled={Boolean(transaction.pending || transaction.busy || (nft.minted && !transaction.ownsToken))} onClick={primaryClick}><span>{primary}</span><ActionIcon /></button>
      </div>
    </>)}
    {place('#artwork-heading', bonus ? <><div className="detail-top"><span>THE ON-CHAIN EDITION / #01</span></div><h1>42 On-chain<span className="title-number"> #01</span></h1></> :
      <><div className="detail-top"><span>THE COLLECTION / #{number(tokenId)}</span></div><h1>{title(data)}<span className="title-number"> #{number(tokenId)}</span></h1></>)}
    {place('#active-details', <><p className="description">{data?.description?.split(' Part of TokenizeArt')[0] || 'Reading artwork metadata…'}</p>
      <div className="traits">{(bonus ? data?.attributes : ['Expression', 'Outfit', 'Accessory', 'Background'].map(key => ({trait_type: key, value: trait(data, key)})))?.map(attribute =>
        <div key={attribute.trait_type}><small>{attribute.trait_type}</small><span>{attribute.value}</span></div>)}</div></>)}
    {place('.right-tabs', ['artwork', 'ownership', 'activity'].map(name => <button key={name} id={`tab-${name}`} role="tab" aria-controls={`panel-${name}`} aria-selected={tab === name} tabIndex={tab === name ? 0 : -1} type="button" onClick={() => setTab(name)}>{name[0].toUpperCase() + name.slice(1)}</button>))}
    {place('[data-current-token]', `Token #${tokenId}`)}
    {place('#proof-owner', nft.status === 'loading' ? 'Checking ownership…' : nft.owner || 'Not minted')}
    {place('#proof-uri', nft.uri || 'Available after minting')}
    {place('#proof-contract', `${config.contractAddress.slice(0, 8)}…${config.contractAddress.slice(-6)}`)}
    {place('#proof-status', nft.error || '')}
    {place('#last-activity', transaction.activity ? `${transaction.activity.action} #${transaction.activity.tokenId} · ${transaction.activity.status} · ${transaction.activity.hash}` : 'No transaction recorded on this browser yet.')}
    {place('#result-count', `${items.length} artwork${items.length === 1 ? '' : 's'}`)}
    {!bonus && place('#filters', ['All', 'Common', 'Uncommon', 'Rare', 'Legendary'].map(value => <button key={value} className={filter === value ? 'selected' : ''} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>))}
    {!bonus && place('#artwork-grid', items.length ? items.map(value => <Card key={value.token_id} item={value} selected={tokenId === value.token_id} select={() => setTokenId(value.token_id)} />) : <p className="empty">No characters match. Try another search or rarity.</p>)}
    {!bonus && place('#previous-artwork', <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>)}
    {!bonus && place('#next-artwork', <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>)}
    {place('#artwork-source', nft.metadata ? 'Live artwork from the selected contract’s tokenURI' : bonus ? 'Reading the on-chain edition…' : 'Catalog preview · checking on-chain ownership…')}
    {place('#mint-availability', !wallet.account ? 'Connect MetaMask to check Sepolia availability.' : nft.status === 'loading' ? 'Checking Sepolia availability…' : nft.error ? nft.error : nft.minted ? `Token #${tokenId} is minted. Owner: ${nft.owner}` : `Token #${tokenId} is available. Free mint · Sepolia gas applies.`)}
    {place('#mint-feedback', transaction.message)}
    {place('#mint-refresh', 'Refresh availability')}
    {place('#proof-metadata', nft.uri ? 'View metadata ↗' : '')}
    {place('#proof-artwork', nft.metadata?.image ? 'View original artwork ↗' : '')}
    {place('#proof-load', 'Load metadata')}
    {place('#export-activity', 'Download transaction record')}
    {place('#mint-transaction', (transaction.pending || transaction.activity)?.hash ? 'View transaction ↗' : '')}
    {place('#mint-form', <MintReview transaction={transaction} tokenId={tokenId} account={wallet.account} />)}
    {place('#transfer-form', <><div className="transfer-heading"><div><p>YOUR COLLECTION</p><h2 id="transfer-title">Transfer NFT</h2></div><button id="transfer-close" type="button" onClick={() => at('#transfer-dialog').close()} aria-label="Close transfer dialog">×</button></div>
      <p>Token #{tokenId}</p><p className="transfer-network">Ethereum Sepolia · Network gas applies</p>
      <label htmlFor="transfer-recipient">Recipient address</label><input id="transfer-recipient" value={transaction.recipient} onChange={event => transaction.setRecipient(event.target.value)} placeholder="0x…" />
      {transaction.review?.action === 'transfer' && <div id="transfer-review"><dl><dt>From</dt><dd>{wallet.account}</dd><dt>To</dt><dd>{transaction.review.to}</dd><dt>Estimated gas budget</dt><dd>{transaction.review.budget}</dd></dl><p>Check the recipient carefully. Confirming moves this NFT to that address.</p></div>}
      <p role="status">{transaction.message}</p><button type="button" onClick={() => transaction.review?.action === 'transfer' ? transaction.submit() : transaction.prepare('transfer')} disabled={transaction.busy}>{transaction.review?.action === 'transfer' ? 'Confirm in MetaMask' : 'Review transfer'}</button>
    </>)}
    <EditionEvents items={items} index={index} tokenId={tokenId} setTokenId={setTokenId} nft={nft} transaction={transaction} />
  </>;
}

function EditionEvents({items, index, tokenId, setTokenId, nft, transaction}) {
  useEffect(() => {
    const previous = at('#previous-artwork'), next = at('#next-artwork');
    if (!previous || !next) return;
    previous.disabled = index <= 0; next.disabled = index < 0 || index >= items.length - 1;
    const back = () => setTokenId(items[index - 1].token_id);
    const forward = () => setTokenId(items[index + 1].token_id);
    previous.addEventListener('click', back); next.addEventListener('click', forward);
    return () => { previous.removeEventListener('click', back); next.removeEventListener('click', forward); };
  }, [items, index, setTokenId]);
  useEffect(() => {
    const refresh = at('#mint-refresh'), load = at('#proof-load'), exportButton = at('#export-activity'), close = at('#mint-close');
    refresh?.addEventListener('click', nft.refresh); load?.addEventListener('click', nft.refresh);
    if (exportButton) exportButton.disabled = !transaction.activity;
    if (load) load.disabled = !nft.uri;
    exportButton?.addEventListener('click', transaction.downloadActivity);
    const dismiss = () => { transaction.setReview(null); at('#mint-dialog')?.close(); };
    close?.addEventListener('click', dismiss);
    return () => { refresh?.removeEventListener('click', nft.refresh); load?.removeEventListener('click', nft.refresh); exportButton?.removeEventListener('click', transaction.downloadActivity); close?.removeEventListener('click', dismiss); };
  }, [nft.refresh, nft.uri, transaction.activity, transaction.downloadActivity, transaction.setReview]);
  return null;
}

function App() {
  const wallet = useWallet();
  const config = useJson('/config.json');
  const catalog = useJson('/collection.json');
  const path = location.pathname;
  if (!config || config.error) return <p role="status">{config?.error || 'Loading site configuration…'}</p>;
  if (path === '/collection' || path === '/collection.html') return <Edition config={config.collection} catalog={catalog} wallet={wallet} />;
  if (path === '/bonus' || path === '/bonus.html') return <Edition bonus config={config.bonus} catalog={catalog} wallet={wallet} />;
  return <Home wallet={wallet} />;
}

const dynamicSlots = ['#button-label', '#wallet-status', '#gallery-columns', '#featured', '#artwork-heading', '#active-details', '.right-tabs', '[data-current-token]', '#proof-owner', '#proof-uri', '#proof-contract', '#proof-status', '#last-activity', '#result-count', '#filters', '#artwork-grid', '#previous-artwork', '#next-artwork', '#artwork-source', '#mint-availability', '#mint-feedback', '#mint-refresh', '#proof-metadata', '#proof-artwork', '#proof-load', '#export-activity', '#mint-transaction', '#mint-form', '#transfer-form'];
for (const selector of dynamicSlots) { const node = at(selector); if (node) node.replaceChildren(); }
createRoot(at('#react-root')).render(<App />);
