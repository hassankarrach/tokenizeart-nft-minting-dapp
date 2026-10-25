# Separate on-chain bonus edition

Art42OnChain is a separate ERC-721 edition with **one token, ID 1**. Its complete SVG artwork and JSON metadata come from contract execution. The original ten-token Art42 collection continues using unchanged PNGs and IPFS metadata.

| | Mandatory collection | Bonus edition |
| --- | --- | --- |
| Source | [`code/Art42.sol`](../code/Art42.sol) | [`code/bonus/Art42OnChain.sol`](../code/bonus/Art42OnChain.sol) |
| Supply | IDs 1–10 | ID 1 |
| Mint | `mint(tokenId)` | `mint()` |
| Storage | Fixed IPFS references | Embedded JSON and SVG |
| Page | `/collection` | `/bonus` |
| Configuration | `ART42_CONTRACT_ADDRESS` | `ART42_BONUS_CONTRACT_ADDRESS` |

The badge is an original mint-green **42** by **hkarrach**. Metadata name: **42 - On-chain Edition**. Both the top-level `artist` and Artist attribute identify `hkarrach`.

## Public status

[Deployment and evidence](../deployment/bonus/sepolia-deployment.json) verify contract `0xc4ce85c6b21219755ccee38b948084cf92314cfd`, transaction `0x8ae38967b3cbf321f7f1e230b9a8a22f1eccc320e1ca7520d337e0e87f61d68f`, block **11990187**, October 25, 2026 at **10:10:24 UTC**. Two public RPC receipts agreed and the complete deployed runtime matched the local artifact, including metadata. Explorer source verification is a separate check.

`totalMinted()` was `0` when checked. The app rendered the live pre-mint SVG, but a public mint receipt, current token owner, and real-wallet bonus rendering are not yet recorded. Do not substitute local test evidence for these checks.

## Storage design

`artworkSVG()` returns the full SVG, including paths forming the 42. After minting, `tokenURI(1)` returns `data:application/json;base64,...`; its decoded `image` is `data:image/svg+xml;base64,...`. Both payloads can be reconstructed with blockchain reads alone, without IPFS or an image server.

The SVG references no external images, scripts, downloaded fonts, or stylesheets. Labels use generic font fallback. Its `http://www.w3.org/2000/svg` namespace is a format identifier, not a resource download. Wallets still need RPC access and support for embedded SVG media.

## Contract behavior

Minting is public and free: the first successful caller claims ID 1. No administrator or reserved mint exists. There is no burn, URI setter, pause, upgrade, or withdrawal function. Ownership, approvals, operators, and transfers use OpenZeppelin ERC-721. Transfer changes the owner, not the artwork.

Safe minting sets ownership before the receiver callback. A callback cannot mint a second edition; failed receipt rolls the whole mint back. Unminted/invalid tokenURI queries revert. For another new mint demonstration, deploy another bonus instance.

## Build and demonstrate

```sh
npm run compile:bonus
npm run test:bonus
```

Solidity **0.8.30**, OpenZeppelin **5.4.0**, optimizer **200 runs**, EVM **shanghai**, via IR **disabled**. Artifacts and standard JSON verification input go to ignored `artifacts/bonus/`. The ordinary compile/test commands still target Art42.

Follow the [bonus deployment guide](../deployment/bonus/README.md), then the [mint/ownership/decoder guide](../mint/bonus/README.md). Put a fresh bonus address in root `.env`, run `npm run configure:client`, and reload `/bonus`. The app reads `artworkSVG()` before minting and embedded tokenURI metadata afterward; both pages retain their own addresses and transaction histories.

Four local tests cover interfaces, payment rejection, single issuance, nested JSON/SVG decoding, transfers/approvals, failed receivers, and reentrant attempts. Local Shanghai measurements were 6,573 runtime bytes, 1,182 SVG bytes, and 2,609 URI bytes. Local gas measurements are not public fee estimates.

Present this edition separately during correction. It demonstrates complete on-chain content technically, but the subject does not explicitly guarantee bonus credit for a separate edition. The mandatory collection must not be described as fully on-chain.
