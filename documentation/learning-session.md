# Learning session: safe mint and callbacks

This note explains a less common case in the mandatory `Art42` contract: a smart contract receives a newly minted NFT and runs code before the mint call finishes.

## What happens during a safe mint

Suppose a smart contract calls `mint(3)`:

1. `Art42` checks that token 3 is in range and has not already been minted.
2. The contract records the mint and assigns token 3 to the caller.
3. `_safeMint` calls the receiver's `onERC721Received` function.
4. The receiver can run its own code before `mint(3)` returns.

A regular wallet address with no contract code has no receiver callback.

## The receiver can transfer the token

During its callback, the receiving contract is already the owner. It can transfer token 3 to another address. If the callback returns successfully, the mint succeeds, but `ownerOf(3)` may show the new address rather than the original receiving contract.

If the receiver rejects the NFT or its callback reverts, the whole transaction reverts. The mint and any changes made during that transaction are rolled back.

## The receiver cannot recursively mint

`Art42.mint` uses `nonReentrant`. While the first mint is still running its receiver callback, that receiver cannot call `mint` again—not for token 3 and not for a different ID such as token 4. The nested call fails.

This guard applies to `mint`; it does not block the receiver from transferring the token it just received.

Read [`Art42.sol`](../code/Art42.sol). In particular, follow the order of `totalMinted += 1`, `_safeMint`, and the receiver callback, then check `ownerOf` after the transaction.

Questions to revisit:

- Why does ERC-721 call the receiver hook during `_safeMint`?
- Why does the mint guard reject a second mint but still allow a transfer?
- What happens to the first mint if the receiver lets an error escape from its callback?
