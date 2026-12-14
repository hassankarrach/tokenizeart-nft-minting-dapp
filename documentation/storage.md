# IPFS artwork and metadata

The mandatory collection uses the existing public IPFS directories below. Local metadata drafts may contain relative paths; they are not the uploaded token metadata. The on-chain bonus uses embedded JSON/SVG and does not use IPFS.

| Content | Published location |
| --- | --- |
| Images | `ipfs://bafybeigubjamznw3cys7nnwrq5sclsxo73n6im3vf6ax4lwpkambolapju/images/1.png` through `10.png` |
| Metadata | `ipfs://bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu/1.json` through `10.json` |
| Constructor base | `ipfs://bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu/` |

The image CID contains an `images/` subfolder. The metadata CID contains JSON files directly. The trailing slash on the constructor base is required. The earlier metadata CID listed as superseded in [storage history](../deployment/ipfs-status.json) contains local image references and must not be used for deployment.

Token #6's actual JSON and original PNG were retrieved through the dedicated Pinata path gateway and displayed in the app; MetaMask display was separately user-confirmed through the [local adapter](local-nft-gateway.md). All-ten independent remote hash verification has not been recorded. Keep both directories pinned.

## Availability and immutability

The Art42 contract has no URI setter. A new image or metadata file changes its CID; local edits do not update existing NFTs. Maintain active pins and local originals. A CID identifies content but does not guarantee hosting; see [IPFS persistence](https://docs.ipfs.tech/concepts/persistence/).

The bundled PNGs in `website/public/assets/` are local copies of the published artwork, not interchangeable with IPFS directory CIDs. A gateway error may be a retrieval problem rather than damaged content. Wallet gateways must support the exact request format the wallet uses; a browser service-worker viewer is not sufficient evidence.
