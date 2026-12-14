# TokenizeArt — NFT Minting DApp

An Ethereum Sepolia ERC-721 project by **hkarrach**, with ten original **42** artworks on IPFS and a separate one-token bonus edition whose complete JSON and SVG are on-chain. The website supports MetaMask account selection, mint review, ownership, metadata display, transfers, and transaction records.

| Edition | Supply | Sepolia contract | Interface |
| --- | --- | --- | --- |
| Mandatory collection | IDs 1–10 | [`0xae475e3209c9de138a1911417f632a957712fe3a`](https://sepolia.etherscan.io/address/0xae475e3209c9de138a1911417f632a957712fe3a) | `/collection`, `mint(tokenId)` |
| On-chain bonus | ID 1 | [`0xc4ce85c6b21219755ccee38b948084cf92314cfd`](https://sepolia.etherscan.io/address/0xc4ce85c6b21219755ccee38b948084cf92314cfd) | `/bonus`, `mint()` |

The mandatory collection has confirmed public mint evidence, including [token #6](mint/sepolia-mint-token-6.json), and user-confirmed MetaMask artwork display through the [local gateway](documentation/local-nft-gateway.md). The [bonus deployment](deployment/bonus/sepolia-deployment.json) and exact runtime match are verified; its public mint and wallet display have not yet been recorded. Mint recipients are historical evidence: read `ownerOf` for current ownership.

## Run locally

Use Node **24** (`.nvmrc`) and npm. Python 3 is used for the optional local NFT gateway.

```sh
npm ci
cp .env.example .env
npm run configure:client
# Optional: enable the local MetaMask NFT artwork gateway (one-time setup)
npm run setup:nft-gateway-cert
npm start
```

Copy `.env.example` only on first setup. Open http://localhost:8080 in Brave or another browser with MetaMask, connect an account, and use **Ethereum Sepolia**, chain ID **11155111**. Minting is free; transactions consume test ETH for gas. All public writes require your wallet confirmation.

The optional certificate setup requires no `sudo`; import its CA into Brave as described in the [local NFT gateway guide](documentation/local-nft-gateway.md). The web client works without setting up the gateway.

For a fresh deployment, set `ART42_CONTRACT_ADDRESS` and/or `ART42_BONUS_CONTRACT_ADDRESS` in root `.env`, then restart `npm start`. Use contract addresses, not transaction hashes. The pages support the two project interfaces; they are not a universal NFT contract adapter. No wallet secrets belong in configuration.

## Verify

Compile and deploy the contracts in Remix using the settings in `deployment/`. Demonstrate live minting, ownership, and metadata with the deployed contracts during evaluation.

## Project layout and guides

- [`code/`](code/README.md): Solidity contracts and policy/security explanation.
- [`deployment/`](deployment/README.md): Remix deployment instructions, settings, and public deployment records.
- [`mint/`](mint/README.md): mint/transfer instructions and transaction evidence.
- [`website/dist/assets/`](website/dist/assets/): artwork and presentation files used by the frontend.
- [`website/`](website/README.md): frontend structure and presentation behavior.
- [`documentation/`](documentation/README.md): application usage, IPFS, gateway setup, bonus overview, and requirements.

## Technology choices

Ethereum's EVM and ERC-721 provide standard NFT ownership, approvals, and transfers. Sepolia makes deployment and demonstration possible with test funds. Solidity and version-pinned OpenZeppelin imports keep the implementation readable and reproducible. Remix is used to compile and deploy with MetaMask.

IPFS content addresses preserve the original PNGs without storing large images on-chain. The mandatory contract fixes its metadata URI and has no administrator, setter, or upgrade mechanism; continued image availability requires pinning. The separate bonus uses a compact SVG so both artwork and metadata can be reconstructed from contract calls alone. It does not move the original PNG collection on-chain.

The frontend uses HTML, CSS, JavaScript, ethers, and MetaMask. Connecting exposes authorized addresses but is not a signed login. The contract enforces ownership and transfer authorization. Keep private keys, recovery phrases, local certificates, dependencies, and generated artifacts out of Git. GitHub publication is separate from school submission.
