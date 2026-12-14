import {useCallback, useEffect, useState} from 'react';
import {errorMessage, loadMetadata, readContract, svgDataUrl} from './nft';

export function useNft({wallet, chain, config, abi, tokenId, bonus}) {
  const [state, setState] = useState({status: 'idle'});
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(value => value + 1), []);

  useEffect(() => {
    let current = true;
    if (!wallet || !config || !abi) {
      setState({status: 'idle'});
      return;
    }
    setState({status: 'loading'});
    async function read() {
      try {
        const {provider, contract} = await readContract(wallet, config, abi);
        const minted = bonus ? Number(await contract.totalMinted()) > 0 : await contract.isMinted(tokenId);
        const owner = minted ? await contract.ownerOf(tokenId) : null;
        const uri = minted ? await contract.tokenURI(tokenId) : null;
        const preview = bonus && !minted ? svgDataUrl(await contract.artworkSVG()) : null;
        if (current) setState({status: 'ready', provider, minted, owner, uri, preview});
        if (!uri) return;
        const metadata = await loadMetadata(uri, config.ipfsGateway);
        if (current) setState(previous => ({...previous, metadata}));
      } catch (error) {
        if (current) setState({status: 'error', error: errorMessage(error)});
      }
    }
    read();
    return () => { current = false; };
  }, [wallet, chain, config, abi, tokenId, bonus, version]);

  return {...state, refresh};
}
