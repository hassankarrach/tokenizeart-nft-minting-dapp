# Deploy Art42 with Remix

The subject explicitly permits Remix (IV.2). Keep this folder and the eventual public deployment record to satisfy IV.3. Sepolia deployment succeeded; see `sepolia-deployment.json` for screenshot-confirmed transaction details. Public mint evidence is saved under `../mint/`, including independently confirmed token #6.

## Before deployment

Review all ten remote metadata files and their image links using the CIDs in `../assets/ipfs-status.json`. Token 1 was confirmed; independent all-file verification remains pending. The metadata base is permanent after deployment. Keep both IPFS uploads pinned.

## Compile in Remix

1. Open https://remix.ethereum.org and create a blank workspace.
2. Create `code/Art42.sol` and paste the source from `../code/Art42.sol`.
3. In the Remix copy only, pin the two imports to our tested dependency version:

```solidity
import {ERC721} from "@openzeppelin/contracts@5.4.0/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts@5.4.0/utils/ReentrancyGuard.sol";
```

The repository imports resolve through the pinned npm dependency. These versioned Remix imports load the same OpenZeppelin release; do not use an unpinned latest release. All other source stays unchanged.

4. In Solidity Compiler select **0.8.30**. Under advanced settings enable optimization with **200 runs**, select EVM **shanghai**, and leave **via IR disabled**.
5. Compile Art42.sol and select **Art42**, rather than one of its imported contracts.

## Deploy on public Sepolia

1. In MetaMask select Ethereum Sepolia and obtain Sepolia test ETH if needed. Chain ID must be **11155111**.
2. In Remix's Deploy & Run Transactions panel choose **Browser Extension / MetaMask** (older versions call this **Injected Provider - MetaMask**). Confirm the displayed network and account. A Remix VM or Sepolia fork is not a public Sepolia deployment.
3. Leave **Value at 0 wei**. In the constructor's `metadataBaseURI_` string field enter:

```text
ipfs://bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu/
```

4. After all-file IPFS review, click **Deploy**, inspect the MetaMask transaction and sign. Deployment does not mint a token.
5. Wait for confirmation. Save the contract address, deployment transaction hash, block number, deployer account, network, constructor argument and compiler settings in `deployment/sepolia-deployment.json`. Export the Remix workspace/compilation artifacts here for reproduction and source verification; preserve the versioned imports used in Remix.
6. Verify source on Sepolia Etherscan with the matching compiler, optimizer, EVM version and constructor argument. Save the verification link with the deployment record.

Do not redeploy just because the UI times out: first inspect the transaction hash in MetaMask or the Sepolia explorer.

## Mint and inspect

Expand Art42 under Deployed Contracts. Read `totalMinted()` (initially 0), `MAX_SUPPLY()` (10) and `isMinted(1)` (initially false). Call `mint(1)` with Value 0 and sign through MetaMask. After confirmation, `ownerOf(1)` must match the minting account, `isMinted(1)` must be true, and `tokenURI(1)` must return the base URI followed by `1.json`. Save the mint transaction and owner evidence. IDs are public; check availability before choosing an ID.

The website supports minting and transfers. Set `ART42_CONTRACT_ADDRESS` in the repository root `.env` to the new contract address, then restart `npm start` and reload `/collection`. Keep the bonus address separate in `ART42_BONUS_CONTRACT_ADDRESS`. `npm run prepare:client` regenerates both ABIs and the public configuration from the pinned sources.

## Local compilation and tests

Keep `compile.mjs`: it supports local compilation and contract tests, independently of Remix.

```sh
npm ci
npm run compile
npm test
```

Official Remix reference: https://remix-ide.readthedocs.io/en/latest/run.html

## Separate on-chain bonus

The single-token bonus uses its own [deployment guide](bonus/README.md), [compiler](bonus/compile.mjs), and [Remix settings](bonus/remix-settings.json) under this required deployment folder. Its [public Sepolia deployment is verified](bonus/sepolia-deployment.json); minting and wallet display remain pending. Keep its address and evidence separate from the mandatory collection described above.
