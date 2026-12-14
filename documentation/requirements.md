# Requirements and evidence

Sources: supplied [TokenizeArt v1.00 subject](subject-v1.00.txt) and the saved [community correction mirror](references/tokenizeart-correction-42evalhub.txt), retrieved October 24, 2026. The subject and actual campus evaluation sheet take precedence over the mirror. This table records evidence, not a guaranteed grade.

| Requirement | Implementation / evidence | Remaining demonstration |
| --- | --- | --- |
| Artwork visibly includes 42 | Ten branded PNGs in `website/public/assets/`; user-confirmed wallet display | Show the artwork in the owning wallet |
| Distributed image storage | Published IPFS image and metadata directories; [storage guide](storage.md) | Keep content pinned; all-ten independent hash audit is not recorded |
| Explain blockchain/language choices | Root [README](../README.md) | Explain the tradeoffs during correction |
| NFT standard and readable source | ERC-721/ERC-165, OpenZeppelin, [contract policy](../code/README.md) | Explain ownership, approvals, safe receivers, and immutable metadata |
| Metadata includes login and 42/title | `hkarrach`, names containing 42; token #6 metadata retrieved through its contract URI | Read live tokenURI and display its JSON/image |
| Deployment materials | [Remix guide](../deployment/README.md), settings, public records | Deploy a fresh instance when required by the evaluator |
| Public mint | [Token #6 mint](../mint/sepolia-mint-token-6.json) with an explorer transaction link | Mint an available token during correction |
| Display and ownership | MetaMask display confirmed through the [local gateway](local-nft-gateway.md); app reads live owner/metadata | Before correction, run `npm run setup:nft-gateway-cert` and trust its CA in Brave; read current ownerOf because a historical mint recipient is not current ownership proof |
| Documentation and required folders | Root README; `code/`, `deployment/`, `mint/`, `documentation/` | Rehearse from the submitted checkout |
| Graphical minting website bonus | `/collection` and `/bonus`, MetaMask review/signing, availability and transaction feedback | Demonstrate the configured public deployment |
| On-chain image and metadata bonus | Separate [Art42OnChain edition](bonus.md); public deployment and exact runtime match verified | Public bonus mint and wallet display are not yet recorded; explain that this is a separate edition |
| Artwork quality bonus | Original reviewed collection | Evaluator judgment |

The mandatory contract stores IPFS references; only the separate bonus stores complete artwork and metadata on-chain. The subject does not explicitly guarantee that a separate edition earns the bonus. Show both parts clearly.

The correction mirror asks for deployment and minting with the evaluator. Use root `.env` to configure fresh addresses without changing application logic. The bonus has one mint per deployment; deploy another instance if a new mint is required.

The subject's video paragraph concerns an optional demonstration recording and requests a link. The repository's three MP4s under `website/public/assets/video/` are entrance animations played by the collection page. The mirror uses broader wording, so confirm the campus interpretation for these runtime assets. Link any separate demonstration recording.

Explorer source verification, a separate transfer transaction, marketplace listing, and all-ten hash checking are useful evidence but are not separate mandatory checks explicitly listed in the saved subject. The repository contains no saved public bonus mint or transfer receipt; do not substitute local test transactions for that evidence.
