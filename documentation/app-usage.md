# Using the TokenizeArt website

## Start

Use Node 24 from the repository root:

```sh
npm ci
cp .env.example .env  # first setup only
npm start
```

Open http://localhost:8080. `/collection` is the ten-token Art42 contract and `/bonus` is the separate on-chain edition.

## Connect and inspect

Connect MetaMask and select **Ethereum Sepolia** (chain ID 11155111). Connecting grants account access but does not sign a transaction. Select an authorized account in the header. The app checks the configured contract and current ownership before a write.

Before minting, collection artwork and details are labelled local previews. After minting, metadata and the image come from the contract's `tokenURI`. The Ownership tab shows the owner, contract, and metadata links. The bonus page reads `artworkSVG()` before minting and embedded JSON/SVG from `tokenURI(1)` afterward.

## Mint and transfer

For an available token, choose **Mint artwork**, review the token, account, and estimated gas, then confirm in MetaMask. The collection calls `mint(tokenId)`; the bonus calls `mint()` without an argument. Minting has no contract fee; Sepolia test ETH pays gas.

The current owner can review and submit a `safeTransferFrom` transfer. A pending transaction blocks duplicate submission until its receipt is found. Activity can be downloaded as JSON. Check the explorer and live `ownerOf` for current proof.

## Change the deployment

Set `ART42_CONTRACT_ADDRESS` and/or `ART42_BONUS_CONTRACT_ADDRESS` in root `.env`, then restart `npm start`. Use contract addresses, not transaction hashes. The configuration script generates public `website/dist/config.json`; the committed ABIs describe the two project interfaces. Compile and deploy new contracts in Remix. Do not place wallet secrets in `.env`.
