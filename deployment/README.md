# Deploy Art42 with Remix

The subject explicitly permits Remix (IV.2). Keep this folder and the eventual public deployment record to satisfy IV.3. Sepolia deployment succeeded; see `sepolia-deployment.json` for screenshot-confirmed transaction details. Public mint evidence is saved under `../mint/`, including independently confirmed token #6.

## Before deployment

Review all ten remote metadata files and their image links using the CIDs in [`ipfs-status.json`](ipfs-status.json). Token 1 was confirmed; independent all-file verification remains pending. The metadata base is permanent after deployment. Keep both IPFS uploads pinned.

## Compile in Remix

1. Open https://remix.ethereum.org and create a blank workspace.
2. Create `code/Art42.sol` and paste the source from `../code/Art42.sol`. Its OpenZeppelin imports already pin version **5.4.0**.
3. In Solidity Compiler select **0.8.30**. Under advanced settings enable optimization with **200 runs**, select EVM **shanghai**, and leave **via IR disabled**.
4. Compile Art42.sol and select **Art42**, rather than one of its imported contracts.

## Deploy on public Sepolia

1. In MetaMask select Ethereum Sepolia and obtain Sepolia test ETH if needed. Chain ID must be **11155111**.
2. In Remix's Deploy & Run Transactions panel choose **Browser Extension / MetaMask** (older versions call this **Injected Provider - MetaMask**). Confirm the displayed network and account. A Remix VM or Sepolia fork is not a public Sepolia deployment.
3. Leave **Value at 0 wei**. In the constructor's `metadataBaseURI_` string field enter:

```text
ipfs://bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu/
```

4. After all-file IPFS review, click **Deploy**, inspect the MetaMask transaction and sign. Deployment does not mint a token.
5. Wait for confirmation. Record the contract address, deployment transaction hash, block number, deployer account, network, constructor argument and compiler settings. The existing deployment is recorded in `sepolia-deployment.json`.
6. Source verification on Sepolia Etherscan is still pending for the existing deployment. If performed, use the matching Remix settings and constructor argument, then record the verification link.

Do not redeploy just because the UI times out: first inspect the transaction hash in MetaMask or the Sepolia explorer.

## Mint and inspect

Expand Art42 under Deployed Contracts. Read `totalMinted()` (initially 0), `MAX_SUPPLY()` (10) and `isMinted(1)` (initially false). Call `mint(1)` with Value 0 and sign through MetaMask. After confirmation, `ownerOf(1)` must match the minting account, `isMinted(1)` must be true, and `tokenURI(1)` must return the base URI followed by `1.json`. Save the mint transaction and owner evidence. IDs are public; check availability before choosing an ID.

The website supports minting and transfers. Set `ART42_CONTRACT_ADDRESS` in the repository root `.env` to the new contract address, then run `npm run configure:client` and reload `/collection`. Keep the bonus address separate in `ART42_BONUS_CONTRACT_ADDRESS`. The website includes the ABIs for these contract interfaces.

Official Remix reference: https://remix-ide.readthedocs.io/en/latest/run.html

## Separate on-chain bonus

The single-token bonus uses its own [deployment guide](bonus/README.md) and [Remix settings](bonus/remix-settings.json) under this required deployment folder. Its [public Sepolia deployment is recorded](bonus/sepolia-deployment.json); minting and wallet display remain pending. Keep its address and evidence separate from the mandatory collection described above.
