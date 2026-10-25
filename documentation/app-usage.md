# Using the NFT app

## Start

From the repository root, with Node 24 and Python 3:

```sh
npm ci
cp .env.example .env  # once; preserve this file on subsequent starts
npm run prepare:client
npm start
```

Open http://localhost:8080 in a browser with MetaMask. Connect, authorize the accounts you want to use, and enter the collection. Connection asks for address access, not a signature. The collection requires a live connected account; this is a client-side gate, not cryptographic sign-in or contract access control.

## Account and network

Click the address in the collection header to select any account MetaMask exposes to the app. Manage accounts in MetaMask opens its permission selection. A selected account is remembered but must still be authorized on each visit. Account changes made in MetaMask are reflected in the app. Use Ethereum Sepolia (11155111); the artwork action offers Switch to Sepolia on another chain. Only test ETH is needed for transaction gas.

## Mint

Select a token in the card strip. Selection changes the featured preview without repositioning the list. Checking availability takes at least 1.5 seconds; the button stays in Checking for slower reads. An available token offers Mint artwork.

Mint artwork opens a review with the token, receiving account, network and estimated gas budget. Closing it sends nothing. Confirm in MetaMask rechecks account/network/availability, estimates gas again and opens the wallet's transaction confirmation. The contract's mint is free and nonpayable; gas is still charged in Sepolia test ETH. Any available ID 1–10 may be selected, once per ID; there is no per-wallet cap.

After submission use View transaction to inspect the explorer. A pending hash is retained locally across refreshes and blocks further submissions. Receipt lookup repeats while the app is visible. Confirmed success or revert updates feedback and ownership/availability. A rejected wallet request can be retried. Dropped/replaced transactions need inspection in MetaMask/explorer; don't clear storage and blindly resend.

## Ownership and metadata

Select the Ownership tab. The owner and token URI come from the configured contract. Minted tokens automatically load metadata and render its `image`; Load metadata retries a failed retrieval. The mandatory page resolves `ipfs://` through the configured path gateway. Unminted mandatory tokens display clearly labelled bundled catalog previews because `tokenURI` reverts before minting. A metadata failure displays an error rather than claiming that the bundled image is a successful chain retrieval.

The `/bonus` page reads `artworkSVG()` from the selected contract for its unminted preview. Once minted, it decodes the complete JSON and embedded SVG from `tokenURI(1)`. It makes no IPFS or image-gateway request for the bonus NFT. The same account picker, mint review, ownership, transfer, and activity panels apply to both pages. Collection calls `mint(tokenId)`; bonus calls `mint()` with no token argument.

This app renders NFTs independently of MetaMask's NFT gallery. The original collection's MetaMask gateway workaround remains documented in [local-nft-gateway.md](local-nft-gateway.md).

## Transfer

An owned minted token offers Transfer NFT; another account's token shows Already minted. Enter a recipient, then Review transfer to check sender, recipient, token and gas. This step does not send a transaction. Confirm in MetaMask performs ownership/account/network checks again and calls the three-argument safeTransferFrom through the selected owner signer. The recipient cannot be invalid, zero, self or the collection contract. Contract recipients must support safe NFT receipt; gas estimation can reject incompatible recipients. The wallet signs the final transaction.

Changing account/artwork closes review rather than authorizing a different transfer. On confirmation, ownership refreshes. Standard approvals/operators remain contract functionality accessible with Remix or explorer Custom ABI; this app's transfer flow is for the current owner.

## Transaction evidence

Select the Activity tab and download the JSON after confirmation. It contains the action, sender, recipient for transfers, token ID, Sepolia chain ID, contract, transaction hash, status, timestamp and receipt block when known. Save relevant records in mint/ for review. A pending record is not proof of success. Browser history contains only the latest app transaction, not every transaction by an account. Verify records against an explorer when preparing evidence.

## Fresh deployment configuration

Deploy with Remix, then edit **the repository root `.env`**:

```dotenv
ART42_CONTRACT_ADDRESS=0xae475e3209c9de138a1911417f632a957712fe3a
ART42_BONUS_CONTRACT_ADDRESS=0xc4ce85c6b21219755ccee38b948084cf92314cfd
ART42_IPFS_GATEWAY=https://beige-joint-horse-902.mypinata.cloud/ipfs/
PORT=8080
```

Use the new **contract address**, not the deployment transaction hash. Each address is independent: `/collection` selects Art42, and `/bonus` selects Art42OnChain. Run `npm run configure:client`, then reload the browser to apply changes to the running app. Restarting `npm start` also regenerates the configuration. Startup loads `.env` and generates public `website/dist/config.js`; shell environment variables take precedence. Editing `.env` alone does not change generated browser settings. No Solidity recompilation is needed for address changes. `npm run configure:client` regenerates only this config; `npm run prepare:client` also regenerates both ABIs from pinned source.

The app checks Sepolia, deployed bytecode existence, ERC-721/metadata interfaces, supply, and the page-specific getters before enabling writes. These are the two project interfaces, not a universal arbitrary-NFT adapter. A new mandatory deployment should use the same original ten artwork metadata files so its unminted catalog previews remain appropriate. The minted preview always uses the selected contract's actual metadata. Pending transactions and browser history are scoped by contract address; switching deployments does not overwrite the previous contract's pending record.

No private key or RPC secret belongs in these settings. Only the explicit public settings above enter `config.js`; `.env` itself is outside the served directory. The local server supports `/collection`, `/bonus`, and the `.html` variants, disables browser caching, and serves video ranges. A separate static host must map the clean routes to their `.html` files or use `/collection.html` and `/bonus.html` directly. For static publication, run `npm run configure:client` with the desired addresses before uploading `website/dist/`.

## Verification and limits

`npm test` covers contract behavior. `npm run test:ui` covers mocked mint/transfer/account interactions and guards. Desktop/mobile browser checks also exercised fresh local deployments through real browser scripts: mint review, no-argument bonus mint, bonus safe transfer, collection mint with an ID, nested on-chain metadata, gateway artwork, and isolated activity. Read-only browser checks against the current public Sepolia addresses also rendered the unminted bonus SVG and token #6’s actual IPFS metadata/image without page errors. These checks do not replace a public user-signed bonus mint. Public website mint #6 has independent Blockscout evidence in mint/. No new public transaction was sent during this application completion pass.

Right-column tabs: Artwork shows character details, Ownership shows live owner/metadata links, and Activity shows the latest browser transaction/export. Each uses the same bounded panel above the live transaction status and card strip, so switching tabs does not move or reset the card list. Tabs support arrow keys, Home/End and standard tab focus. On mobile the shared panel also has a fixed height with internal scrolling.
