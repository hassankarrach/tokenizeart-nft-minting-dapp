# Deploy the single-token on-chain bonus

This deploys [`code/bonus/Art42OnChain.sol`](../../code/bonus/Art42OnChain.sol) as a separate ERC-721 contract. The original mandatory collection retains its address and configuration. Read the [bonus overview](../../documentation/bonus.md) for storage design and contract behavior.

Public Sepolia deployment succeeded on October 25, 2026 at **`0xc4ce85c6b21219755ccee38b948084cf92314cfd`**. [Deployment record](sepolia-deployment.json) includes matching successful receipts from two public RPCs and an exact match between deployed runtime bytecode and the local compiled artifact. `totalMinted()` was `0` when checked; minting and wallet display are next.

## Local preparation

From the repository root, using Node 24 and installed dependencies:

```sh
npm run compile:bonus
npm run test:bonus
```

Use `npm ci` first for a fresh checkout. In the current workspace, `export PATH="$PWD/.tools/bin:$PATH"` enables the downloaded Node runtime if needed. Artifacts and the complete standard JSON verification input are generated under ignored `artifacts/bonus/`.

## Remix compilation

1. Open https://remix.ethereum.org.
2. Create `code/bonus/Art42OnChain.sol` and copy the entire source from the repository file. Its OpenZeppelin imports already pin **5.4.0**; leave them unchanged.
3. In Solidity Compiler choose **0.8.30**. In advanced settings choose **EVM shanghai**, enable **optimization / 200 runs**, and leave **via IR disabled**.
4. Compile and select **Art42OnChain**, not one of the imported contracts.

These settings are also saved in [remix-settings.json](remix-settings.json). The generated standard JSON input uses the same source path and settings for source verification.

## Public deployment

1. Select your intended account and **Ethereum Sepolia** in MetaMask. Sepolia's chain ID is **11155111**; the account needs test ETH for gas.
2. In Remix Deploy & Run, select the MetaMask/browser extension provider (also called Injected Provider in older versions). Confirm the displayed account and Sepolia network. A Remix VM deployment is local, not public Sepolia.
3. Select **Art42OnChain**. Leave Value at **0 wei**. The constructor has **no parameters**.
4. Click **Deploy**, review the transaction, and confirm in MetaMask. Wait for confirmation.
5. Copy the new deployed address and transaction hash. Save the network, address, deployer, transaction hash, block, compiler settings, and zero constructor arguments in a separate deployment record. The current verified instance is recorded in `deployment/bonus/sepolia-deployment.json`; retain it separately when recording any later defense deployment.
6. Continue with the [bonus mint guide](../../mint/bonus/README.md). Deployment alone does not create the NFT.

The sole mint is public: the first successful caller claims token 1. Mint from your intended account after deployment. There is no reserved mint or administrator.

Keep the mandatory deployment record separate. Set `ART42_BONUS_CONTRACT_ADDRESS` in the repository root `.env` to this bonus address, restart `npm start`, and open `/bonus`. The dedicated page reads `artworkSVG()` before minting and embedded metadata afterward; it calls `mint()` without a token argument. `/collection` continues using `ART42_CONTRACT_ADDRESS` and `mint(tokenId)`. Remix and the owning wallet remain alternative ways to demonstrate the bonus.

Official Remix references: [compiler](https://remix-ide.readthedocs.io/en/latest/compile.html), [Deploy & Run](https://remix-ide.readthedocs.io/en/latest/run.html).
