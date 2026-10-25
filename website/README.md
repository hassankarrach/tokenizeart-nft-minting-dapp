# TokenizeArt frontend

Buildless HTML/CSS/JavaScript with locally bundled ethers and MetaMask-signed transactions. Start from the repository root:

```sh
npm ci
cp .env.example .env  # first setup only
npm run prepare:client
npm start
```

Open http://localhost:8080. `/collection` uses the ten-token Art42 deployment; `/bonus` uses Art42OnChain. Set their independent addresses in root `.env`, run `npm run configure:client`, and reload. Startup also regenerates public `dist/config.js`. See [application usage](../documentation/app-usage.md) for the complete workflow.

## Structure

- `dist/wallet.js`: MetaMask discovery, authorized account restoration/picker, and connected-page gate.
- `dist/mint.js`: availability/ownership, mint and transfer review, signatures, pending receipt recovery, and per-contract activity.
- `dist/nft-client.js`: separate contract adapters, compatibility checks, IPFS/HTTPS references, and embedded JSON/SVG decoding.
- `dist/collection.js`: artwork selection, search/rarity filtering, card navigation, and entrance videos.
- `dist/bonus.js`: live `artworkSVG()` preview before minting and embedded tokenURI artwork afterward.
- `dist/collection-tabs.js`: Artwork, Ownership, and Activity tabs with keyboard navigation.
- `scripts/prepare-client.mjs`: regenerate both ABIs from pinned Solidity sources and write public configuration.
- `scripts/configure-client.mjs`: validate explicit public environment settings and generate `dist/config.js`.
- `scripts/serve.mjs`: static development server, clean page routes, uncached responses, and video range requests.

A static host can use `/collection.html` and `/bonus.html` directly, or map clean routes to those files. Generate configuration before uploading `dist/`. The server never serves root `.env`.

## Presentation

The home gallery loops vertically; reduced motion disables movement. The collection uses a square left preview, right-side tabs, and a manually scrollable card strip below the tabs. Arrow navigation reveals an off-screen selection; clicking a card preserves the strip's position. Mobile stacks preview and details.

Selecting original tokens 1–4 starts their MP4 intro immediately. Metadata/account/availability updates change the underlying still without interrupting playback. Selecting the card again replays; selecting another artwork cancels. Reduced motion skips intros, and media errors fall back to the still. Different contract artwork does not inherit an original intro merely because it has the same ID.

Minted images come from the configured contract's metadata. Unminted mandatory tokens show labelled catalog previews. The bonus preview comes from `artworkSVG()` and uses no bundled substitute. Carousel cutouts and videos are presentation assets and do not alter token metadata or original images.

`dist/surface.css` applies static grain to the outer page background and a soft-light overlay to the left image/video preview. Inner panels remain clean; the overlay ignores pointer events and sits below labels/actions.

To regenerate the bundled mandatory catalog after editing canonical local metadata:

```sh
python3 website/scripts/sync-collection.py
```

This does not change published IPFS content or an immutable deployed contract. Fonts/icons retain their attribution under `dist/assets/`; ethers licensing is under `dist/vendor/`.

## Validation

Run `npm run test:ui` from the repository root. Mocked checks cover both contract profiles, exact mint arguments, review without broadcast, selected signer, account/network/owner guards, rejection and pending recovery, metadata failures, and separate histories. Desktop/mobile browser checks also exercised fresh local deployments and actual intro playback. Read-only public checks rendered the current bonus SVG and token #6's IPFS artwork; public writes still require the user in MetaMask.
