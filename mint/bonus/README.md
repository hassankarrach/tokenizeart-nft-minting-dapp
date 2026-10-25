# Mint and demonstrate the on-chain bonus

Use the new address from the [bonus deployment](../../deployment/bonus/README.md), your controlled minting account, and Ethereum Sepolia. This contract has only **one NFT: ID 1**. The existing ten-piece collection has a different address and separate records.

The current verified bonus contract is **`0xc4ce85c6b21219755ccee38b948084cf92314cfd`**, deployed by `0xa798e1210b6e5803bf491944713bb5bb5ed3d330`. `totalMinted()` was `0` after deployment verification. The next public action is `mint()` from your intended account; no mint receipt has been supplied yet.

## Mint and prove ownership

1. Expand **Art42OnChain** in Remix's Deployed Contracts. If needed, recompile the bonus source and use **Add Contract** (called **At Address** in older versions) with the new bonus address on Sepolia to reconnect to it.
2. `totalMinted()` should initially return `0`. Call **`mint()`** with **0 wei** and confirm the transaction in MetaMask. There is no token-ID argument and there are no constructor arguments.
3. After confirmation, read **`totalMinted()`**: expected `1`.
4. Read **`ownerOf(1)`**: expected your minting address.
5. Read **`tokenURI(1)`**: expected a long string starting **`data:application/json;base64,`**. Copy the entire URI, excluding Remix's `0: string:` label or surrounding display quotes.

Record the new contract address, mint transaction hash, block, network, token ID, minting account, current owner, and metadata URI separately under `mint/bonus/` once confirmed. Public mint evidence is still pending; do not fill it using local test addresses. Minting again reverts, even after transfer. For another mint demonstration, deploy a new bonus instance.

## Decode the metadata and artwork

From the repository root:

```sh
python3 mint/bonus/decode-token-uri.py
```

Paste the complete URI when prompted and press Enter. The helper uses no network or wallet access. It checks the artist/name and embedded SVG, then writes:

```text
artifacts/bonus/decoded/metadata.json
artifacts/bonus/decoded/artwork.svg
```

Open the SVG in a browser to inspect the **42** badge. Inspect the JSON to show **42 - On-chain Edition**, **hkarrach**, and the embedded image. The helper decodes the input you supply; it does not independently prove the input came from the public contract. Show the live Remix `tokenURI(1)` call alongside it. Ownership is independently shown by `ownerOf(1)`.

## Display in MetaMask

1. Use the owning account and **Sepolia**. Keep NFT media display enabled.
2. Import the **new bonus contract address** with **token ID 1**.
3. Check that **42 - On-chain Edition** and the mint-green 42 badge display. This is a distinct new NFT import, not a refresh of the mandatory collection.

The bonus metadata/image contain no IPFS or HTTPS media links, so reading them does not require the local gateway. Keep the gateway running if you also demonstrate the mandatory collection. Actual MetaMask rendering remains to be confirmed after public minting.

## Explain the bonus during correction

The contract embeds the complete SVG in `artworkSVG()`. `tokenURI(1)` Base64-encodes that SVG into the JSON `image` field, then Base64-encodes the entire JSON. Both payloads therefore come from contract execution. The `http://www.w3.org/2000/svg` namespace identifies the SVG format; it is not a media fetch. The first contract demonstrates the IPFS collection, and this separate edition demonstrates complete on-chain storage. Do not claim the original PNG collection has been moved on-chain.


## Use the bonus website

The app also supports this contract at `/bonus`. Set `ART42_BONUS_CONTRACT_ADDRESS` in root `.env`, restart `npm start`, and reload. Confirm the explorer contract link, then mint through the review/MetaMask flow. The unminted preview is a live `artworkSVG()` call; after minting the displayed image comes from `tokenURI(1)`. Ownership, transfer, and downloaded transaction records work on this page as on `/collection`. The two contract addresses and their browser histories remain separate. See [app usage](../../documentation/app-usage.md).
