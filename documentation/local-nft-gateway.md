# Display the original collection in MetaMask

The user confirmed artwork display in **MetaMask Extension 13.53.0 / Brave** on October 25, 2026 using this local HTTPS gateway. The contract, token IDs, CIDs, JSON, and original PNGs remain unchanged. This is a local development workaround, not an official MetaMask repair or a public gateway service.

## Why the adapter is needed

The dedicated Pinata path URLs return the original JSON/images, but MetaMask constructs CID-subdomain URLs:

```text
https://<CID>.ipfs.<gateway-host>/<path>
```

The tested Pinata CID subdomains failed DNS. Filebase's tested subdomains failed TLS validation; dweb.link/w3s.link returned a service-worker migration notice to direct HTTP clients. Browser display through a service-worker viewer did not establish wallet compatibility. No tested external gateway was confirmed as a replacement.

[`local-nft-gateway.py`](local-nft-gateway.py) accepts the two collection CIDs under `*.ipfs.localhost:9443` and forwards to the working Pinata path endpoint. Metadata fields and complete PNG SHA-256 hashes are checked against the original catalog. Upstream errors fail explicitly; the adapter never substitutes local artwork. It uses no wallet, credentials, or signing capability.

## Setup

Run from the repository root. First check the actual upstream:

```sh
python3 documentation/local-nft-gateway.py --check
```

Continue after `PASS`, then create the local certificate:

```sh
npm run setup:nft-gateway-cert
```

The script requires Node and OpenSSL, runs without `sudo`, and is safe to rerun. It creates a private local CA under `~/.local/share/tokenizeart/nft-gateway/` and the gateway certificate under `.tools/nft-gateway/`. The CA private key remains outside the repository; do not share it.

To trust that CA in Brave, open `brave://settings/certificates`, choose **Authorities → Import**, and select `~/.local/share/tokenizeart/nft-gateway/rootCA.pem`. Enable trust for identifying websites, then restart Brave. This is a one-time browser-profile step; the script cannot silently change Brave's trust settings. Other browsers need the same CA imported in their own certificate settings.

Then start the site and gateway:

```sh
npm start
```

`npm start` runs both the website on port 8080 and the HTTPS NFT gateway on port 9443. It starts the website alone with a warning when the local certificate or key is absent. Stop both with Ctrl+C. The CA is specific to this machine; repeat setup and trust the CA separately on any other machine. The generated certificate keys and `.tools/` stay outside Git.

## Verify the exact URLs

While the server runs, open these in Brave without certificate warnings:

- [Token #6 JSON](https://bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu.ipfs.localhost:9443/6.json)
- [Token #6 original image](https://bafybeigubjamznw3cys7nnwrq5sclsxo73n6im3vf6ax4lwpkambolapju.ipfs.localhost:9443/images/6.png)

Chromium resolves `.localhost` locally. Exclude `.localhost` from an explicit HTTP proxy if necessary. The image checked during setup was 2,470,707 bytes, SHA-256 `f2426992347a8ebeb572998d9452053c14fcb82276ef45351725eb90e4b12dfe`.

In MetaMask's IPFS gateway field enter **`https://localhost:9443`**. Include the scheme: bare `localhost:9443` is rejected by this version's URL helper. Keep NFT media enabled and open token #6 on Sepolia in its current owner's account.

Success means MetaMask displays **42 — Webbed Chase #06** and its original artwork. Separately read live `ownerOf(6)` when proving ownership. Keep the adapter running during the demonstration. HTTP/TLS checks alone do not prove wallet display; the user separately confirmed that final wallet result.

## Stop and remove trust

Restore the previous MetaMask gateway and stop the adapter with Ctrl+C. To remove this dedicated browser CA, delete **TokenizeArt Local NFT Gateway Root CA** from Brave's Authorities list. Then remove the local CA files:

```sh
rm -r "$HOME/.local/share/tokenizeart/nft-gateway"
```

The on-chain bonus has embedded media and does not require this gateway.

## Source references

- [MetaMask 13.53.0 gateway editor](https://github.com/MetaMask/metamask-extension/blob/v13.53.0/ui/pages/settings/privacy-tab/ipfs-gateway-item.tsx): stores host/port.
- [MetaMask 13.53.0 image formatter](https://github.com/MetaMask/metamask-extension/blob/v13.53.0/ui/helpers/utils/util.js): CID-subdomain image retrieval.
- [mkcert](https://github.com/FiloSottile/mkcert): local trust and wildcard certificates.
- [Chromium resolver](https://github.com/chromium/chromium/blob/main/net/dns/host_resolver_manager.cc): localhost handling.
