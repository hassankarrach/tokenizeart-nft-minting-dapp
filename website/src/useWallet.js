import {useEffect, useState} from 'react';
import {errorMessage, SEPOLIA_CHAIN} from './nft';

const preferredKey = 'art42:account';
const isMetaMask = provider => provider?.isMetaMask && !provider.isRabby && !provider.isCoinbaseWallet;

export function useWallet() {
  const [wallet, setWallet] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [account, setSelectedAccount] = useState(null);
  const [chain, setChain] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let provider = null;
    const choose = candidate => {
      if (provider || !candidate?.request) return;
      provider = candidate;
      setWallet(candidate);
      candidate.on?.('accountsChanged', refresh);
      candidate.on?.('chainChanged', refresh);
      void refresh();
    };
    async function refresh() {
      if (!provider) return;
      try {
        const [nextAccounts, nextChain] = await Promise.all([
          provider.request({method: 'eth_accounts'}),
          provider.request({method: 'eth_chainId'}),
        ]);
        setAccounts(nextAccounts);
        setSelectedAccount(current => {
          let saved = null;
          try { saved = localStorage.getItem(preferredKey); } catch { /* Storage can be unavailable. */ }
          return nextAccounts.find(value => value.toLowerCase() === current?.toLowerCase())
            || nextAccounts.find(value => value.toLowerCase() === saved?.toLowerCase())
            || nextAccounts[0] || null;
        });
        setChain(nextChain);
      } catch (error) { setMessage(errorMessage(error)); }
    }
    const announced = event => {
      if (event.detail?.info?.rdns === 'io.metamask') choose(event.detail.provider);
    };
    window.addEventListener('eip6963:announceProvider', announced);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    const injected = window.ethereum;
    const immediate = injected?.providers?.find(isMetaMask);
    if (immediate) choose(immediate);
    const delayed = setTimeout(() => {
      const next = window.ethereum;
      choose(next?.providers?.find(isMetaMask) || (isMetaMask(next) ? next : null));
    }, 500);
    return () => {
      clearTimeout(delayed);
      window.removeEventListener('eip6963:announceProvider', announced);
      provider?.removeListener?.('accountsChanged', refresh);
      provider?.removeListener?.('chainChanged', refresh);
    };
  }, []);

  function setAccount(value) {
    setSelectedAccount(value);
    try { localStorage.setItem(preferredKey, value); } catch { /* Storage can be unavailable. */ }
  }

  async function connect(manage = false) {
    if (!wallet) { setMessage('Install or unlock MetaMask to continue.'); return false; }
    try {
      if (manage) await wallet.request({method: 'wallet_requestPermissions', params: [{eth_accounts: {}}]});
      const next = await wallet.request({method: manage ? 'eth_accounts' : 'eth_requestAccounts'});
      if (!next.length) throw Error('No account selected.');
      setAccounts(next);
      setAccount(next[0]);
      setChain(await wallet.request({method: 'eth_chainId'}));
      setMessage('');
      return true;
    } catch (error) { setMessage(errorMessage(error)); return false; }
  }

  async function switchToSepolia() {
    if (!wallet) return;
    try {
      await wallet.request({method: 'wallet_switchEthereumChain', params: [{chainId: SEPOLIA_CHAIN}]});
      setChain(SEPOLIA_CHAIN); setMessage('');
    } catch (error) { setMessage(errorMessage(error)); }
  }

  return {wallet, accounts, account, setAccount, chain, message, connect, switchToSepolia};
}
