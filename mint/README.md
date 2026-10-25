# Minting, ownership, and transfers

Use Ethereum Sepolia and the contract address in the [deployment record](../deployment/sepolia-deployment.json), or configure a fresh Art42 address in root `.env`. The mandatory contract accepts IDs **1–10**, once per ID. Minting is public, free, and nonpayable; transactions consume test ETH for gas.

## Mint

Through the app, open `/collection`, connect an authorized MetaMask account, select an available token, choose **Mint artwork**, review the account/token/gas, and confirm in MetaMask. Closing the review sends nothing. See [app usage](../documentation/app-usage.md) for setup and error handling.

Alternatively, use Remix's deployed **Art42** instance: check `isMinted(id)`, call `mint(id)` with **0 wei**, and confirm through MetaMask. After the receipt succeeds, read `ownerOf(id)`, `isMinted(id)`, `tokenURI(id)`, and `totalMinted()`.

Save contract, network, transaction hash, receipt status/block, token ID, and current owner. Display the JSON and its original artwork. A transaction hash or pending status alone does not establish success.

## Recorded public mints

- [Token #1](sepolia-mint.json): user-confirmed mint and ownership/URI reads; exact returned values are not saved in that record.
- [Token #6](sepolia-mint-token-6.json): website mint confirmed by [explorer evidence](evidence/token-6-blockscout.json), block 11982799, October 24, 2026 at 09:05:36 UTC. Its mint Transfer issues ID 6 from zero to `0xe8Ef80B64D6111523c2C96485dcD1B7D847E3f9b`.

A mint recipient is historical: always use live `ownerOf(id)` to identify the present owner. The user confirmed original collection artwork display in MetaMask using the [local gateway](../documentation/local-nft-gateway.md).

## Transfer

Connect the current owner account, select its token, and choose **Transfer NFT**. Enter the recipient, review sender/recipient/token/gas, then confirm in MetaMask. The app calls `safeTransferFrom(address,address,uint256)` after checking the live account, chain, and ownership. Changing account or artwork closes the review. Contract recipients must support safe NFT receipt.

After confirmation, read `ownerOf(id)` again and save the receipt. The Activity tab exports the latest transaction submitted by that browser. No separate public transfer receipt is currently saved in this repository.

## Separate on-chain bonus

The [bonus mint guide](bonus/README.md) and [offline decoder](bonus/decode-token-uri.py) apply to Art42OnChain at `/bonus`. It uses **`mint()`**, without a token argument, and creates only ID 1. Keep its contract address and evidence separate. Public bonus mint evidence is not yet recorded.
