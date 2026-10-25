# IPFS artwork and metadata

The mandatory collection uses the existing public IPFS directories below. Local metadata drafts may contain relative paths; they are not the uploaded token metadata. The on-chain bonus uses embedded JSON/SVG and does not use IPFS.

| Content | Published location |
| --- | --- |
| Images | `ipfs://bafybeigubjamznw3cys7nnwrq5sclsxo73n6im3vf6ax4lwpkambolapju/images/1.png` through `10.png` |
| Metadata | `ipfs://bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu/1.json` through `10.json` |
| Constructor base | `ipfs://bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu/` |

The image CID contains an `images/` subfolder. The metadata CID contains JSON files directly. The trailing slash on the constructor base is required. The earlier metadata CID listed as superseded in [storage history](../assets/ipfs-status.json) contains local image references and must not be used for deployment.

Token #6's actual JSON and original PNG were retrieved through the dedicated Pinata path gateway and displayed in the app; MetaMask display was separately user-confirmed through the [local adapter](local-nft-gateway.md). All-ten independent remote hash verification has not been recorded. Keep both directories pinned.

## Reproduce upload files

From the repository root:

```sh
python3 assets/scripts/prepare_ipfs.py --images-cid bafybeigubjamznw3cys7nnwrq5sclsxo73n6im3vf6ax4lwpkambolapju --images-path images
```

The script copies the reviewed branded PNGs to `assets/ipfs-upload/images/1.png` through `10.png`, checks source hashes, and generates `assets/ipfs-upload/metadata/1.json` through `10.json` with `ipfs://` image references. It does not upload or modify original artwork. Staging is ignored because it duplicates canonical assets.

For a new collection upload, prepare and pin the image directory first. Record the returned CID and any wrapper path, then regenerate metadata with that actual CID/path. Pin only the generated metadata directory and record its separate CID. Open all JSON files and their image references before deploying an immutable contract. Dashboard folders/groups do not necessarily correspond to IPFS directories.

Use public IPFS files that do not require cookies or access tokens. See [Pinata uploads](https://docs.pinata.cloud/files/uploading-files) and [IPFS pinning](https://docs.ipfs.tech/quickstart/pin/) for provider instructions.

## Availability and immutability

The Art42 contract has no URI setter. A new image or metadata file changes its CID; local edits do not update existing NFTs. Maintain active pins and local originals. A CID identifies content but does not guarantee hosting; see [IPFS persistence](https://docs.ipfs.tech/concepts/persistence/).

The hashes in `assets/collection.json` are PNG file SHA-256 values, not interchangeable with IPFS directory CIDs. A gateway error may be a retrieval problem rather than damaged content. Wallet gateways must support the exact request format the wallet uses; a browser service-worker viewer is not sufficient evidence.
