# Smart contracts

`Art42.sol` is the mandatory ERC-721 collection. It has ten selectable token IDs (1–10). Anyone can call `mint(tokenId)` once for each available ID; the caller pays only network gas. The constructor fixes the IPFS metadata directory. `tokenURI(id)` returns `<base><id>.json` for minted tokens. There is no owner role, metadata setter, burn, pause, or upgrade function.

The contract inherits standard ERC-721 ownership, approvals, and transfers. Safe minting checks contract recipients. `ReentrancyGuard` prevents a receiver callback from recursively minting another ID. `totalMinted()` counts successful mints; `isMinted(id)` checks an in-range ID.

`bonus/Art42OnChain.sol` is a separate single-token ERC-721 edition. Its `mint()` has no argument. Its metadata and SVG are returned directly by the contract, with no IPFS dependency.

Both sources pin OpenZeppelin **5.4.0** in their imports and are intended to be compiled and deployed in Remix. Use Solidity **0.8.30**, optimizer **200 runs**, EVM **shanghai**, and **via IR disabled**. See the [mandatory deployment guide](../deployment/README.md) and [bonus deployment guide](../deployment/bonus/README.md) for the Remix steps and public records.
