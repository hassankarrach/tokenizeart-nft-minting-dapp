# TokenizeArt frontend

The website uses HTML, CSS, JavaScript, ethers, and MetaMask. The files in `dist/` are served directly. From the repository root:

```sh
npm ci
cp .env.example .env  # first setup only
npm start
```

Open http://localhost:8080. `/collection` uses the ten-token Art42 deployment; `/bonus` uses Art42OnChain. Set their independent addresses in root `.env` and restart the server. See [application usage](../documentation/app-usage.md).

## Main files

- `dist/wallet.js`: MetaMask connection and account selection.
- `dist/mint.js`: mint and transfer review, transaction submission, ownership, and activity.
- `dist/nft-client.js`: contract compatibility and metadata handling.
- `dist/collection.js`: artwork selection, previews, search, and entrance videos.
- `dist/bonus.js`: on-chain SVG and metadata display.
- `dist/art42-abi.json` and `dist/art42-onchain-abi.json`: contract interfaces.
- `scripts/configure-client.mjs`: validates public settings and generates `dist/config.js`.
- `scripts/serve.mjs`: local static server and clean routes.

The bundled catalog in `dist/collection.json` provides previews before minting. After minting, metadata comes from the selected contract's `tokenURI`. The four videos in `dist/assets/video/` are entrance animations. The local server never serves root `.env`.
