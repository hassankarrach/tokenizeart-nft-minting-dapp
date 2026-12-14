import {useEffect, useState} from 'react';
import {errorMessage, gasBudget, signingContract, validateRecipient} from './nft';

const readStored = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};

export function useTransaction({wallet, account, config, abi, tokenId, bonus, nft}) {
  const pendingKey = `art42:pending:${config.contractAddress.toLowerCase()}`;
  const activityKey = `art42:last:${config.contractAddress.toLowerCase()}`;
  const [pending, setPending] = useState(() => readStored(pendingKey));
  const [activity, setActivity] = useState(() => readStored(activityKey));
  const [review, setReview] = useState(null);
  const [recipient, setRecipient] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => { setReview(null); }, [account, tokenId, config.contractAddress]);
  useEffect(() => {
    if (!pending || !nft.provider) return;
    let active = true;
    async function recover() {
      try {
        const receipt = await nft.provider.getTransactionReceipt(pending.hash);
        if (!active || !receipt) return;
        const result = {...pending, status: receipt.status === 1 ? 'confirmed' : 'reverted', blockNumber: receipt.blockNumber};
        localStorage.setItem(activityKey, JSON.stringify(result));
        localStorage.removeItem(pendingKey);
        setActivity(result);
        setPending(null);
        setMessage(receipt.status === 1 ? 'Transaction confirmed.' : 'Transaction reverted.');
        nft.refresh();
      } catch (error) { if (active) setMessage(errorMessage(error)); }
    }
    recover();
    const timer = setInterval(recover, 8000);
    return () => { active = false; clearInterval(timer); };
  }, [pending?.hash, nft.provider, pendingKey, activityKey]);

  const ownsToken = Boolean(nft.minted && account && nft.owner?.toLowerCase() === account.toLowerCase());
  const action = nft.minted ? (ownsToken ? 'transfer' : null) : 'mint';

  async function prepare(nextAction) {
    setMessage(''); setBusy(true);
    try {
      const {provider, contract} = await signingContract(wallet, account, config, abi);
      let to = null;
      let estimate;
      if (nextAction === 'mint') {
        const minted = bonus ? Number(await contract.totalMinted()) > 0 : await contract.isMinted(tokenId);
        if (minted) throw Error('This token has already been minted.');
        estimate = await contract.mint.estimateGas(...(bonus ? [] : [tokenId]));
      } else {
        to = validateRecipient(recipient.trim(), account, config.contractAddress);
        if ((await contract.ownerOf(tokenId)).toLowerCase() !== account.toLowerCase()) throw Error('This account no longer owns the NFT.');
        estimate = await contract['safeTransferFrom(address,address,uint256)'].estimateGas(account, to, tokenId);
      }
      const gasLimit = estimate * 120n / 100n;
      setReview({action: nextAction, tokenId, account, to, gasLimit, budget: await gasBudget(provider, gasLimit)});
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function submit() {
    if (!review || pending || busy || review.tokenId !== tokenId || review.account !== account) return;
    setBusy(true); setMessage('Confirm the transaction in MetaMask.');
    try {
      const {contract} = await signingContract(wallet, account, config, abi);
      let transaction;
      if (review.action === 'mint') {
        const minted = bonus ? Number(await contract.totalMinted()) > 0 : await contract.isMinted(tokenId);
        if (minted) throw Error('This token has already been minted.');
        transaction = await contract.mint(...(bonus ? [] : [tokenId]), {gasLimit: review.gasLimit});
      } else {
        if ((await contract.ownerOf(tokenId)).toLowerCase() !== account.toLowerCase()) throw Error('Ownership changed.');
        transaction = await contract['safeTransferFrom(address,address,uint256)'](account, review.to, tokenId, {gasLimit: review.gasLimit});
      }
      const record = {hash: transaction.hash, action: review.action, tokenId, account, recipient: review.to,
        contractAddress: config.contractAddress, chainId: 11155111, status: 'pending', timestamp: new Date().toISOString()};
      localStorage.setItem(pendingKey, JSON.stringify(record));
      localStorage.setItem(activityKey, JSON.stringify(record));
      setPending(record); setActivity(record); setReview(null);
      setMessage('Transaction submitted. Waiting for confirmation.');
    } catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  function downloadActivity() {
    if (!activity) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(activity, null, 2)], {type: 'application/json'}));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `art42-${activity.action}-${activity.tokenId}.json`; anchor.click();
    URL.revokeObjectURL(url);
  }

  return {pending, activity, review, setReview, recipient, setRecipient, busy, message, ownsToken, action,
    prepare, submit, downloadActivity};
}
