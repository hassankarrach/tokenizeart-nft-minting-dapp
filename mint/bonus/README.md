# Mint and verify the on-chain bonus

Art42OnChain is a separate, single-token contract. Use the address in its [deployment record](../../deployment/bonus/sepolia-deployment.json), or deploy a fresh instance in Remix using the [bonus deployment guide](../../deployment/bonus/README.md). Each instance can mint token **1** only once.

## Demonstrate in Remix

1. Connect MetaMask to **Ethereum Sepolia** and load the intended Art42OnChain address in Remix.
2. Check `totalMinted()`. If it returns `0`, call `mint()` with **0 wei** and confirm in MetaMask. This function takes no token-ID argument.
3. After a successful transaction, read `ownerOf(1)` and `tokenURI(1)`. The URI contains Base64-encoded JSON with an embedded Base64-encoded SVG. The metadata names `hkarrach` and the artwork shows 42. `artworkSVG()` also returns the complete SVG directly.
4. Show the NFT in the owning wallet or the website at `/bonus`. Save the new contract address and mint transaction for the defense.

The recorded bonus deployment had not been minted at its last verification. Check its current `totalMinted()` before using it; deploy a new instance if token 1 is already taken. The collection and bonus contracts have different addresses and mint functions.
