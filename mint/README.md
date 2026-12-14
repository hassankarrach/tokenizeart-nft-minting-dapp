# Mint and verify Art42

The mandatory Art42 contract is deployed on Ethereum Sepolia at the address in the [deployment record](../deployment/sepolia-deployment.json). Each ID from **1 to 10** can be minted once. Minting has no contract fee; the wallet pays Sepolia test ETH for gas.

## Demonstrate in Remix

1. In Remix, connect MetaMask to **Ethereum Sepolia** and load the deployed Art42 contract. Check that the contract address matches the deployment record.
2. Call `isMinted(id)` for an available ID. Call `mint(id)` with **0 wei** and confirm in MetaMask.
3. After the transaction succeeds, read `ownerOf(id)` and `tokenURI(id)`. The owner should be the minting account unless the token has since been transferred. Open the metadata and image to show the artwork and its visible 42.

The [token #6 record](sepolia-mint-token-6.json) includes a successful public mint transaction and an [explorer link](https://eth-sepolia.blockscout.com/tx/0xc793ed58b2f5e80c9846fb01aec66e31313c580fc8b78b9ccf94da56a3430c7c). Its recorded recipient is historical; use live `ownerOf(6)` to show current ownership.

The website at `/collection` also supports minting and transfers through MetaMask. See [app usage](../documentation/app-usage.md). The separate on-chain edition has its own [bonus mint guide](bonus/README.md) and uses `mint()` with no token-ID argument.
