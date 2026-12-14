# TokenizeArt React client

The home, collection, and bonus pages are React driven. Their original HTML structure and CSS remain in `index.html`, `collection.html`, `bonus.html`, and `public/*.css`. React fills the dynamic slots through portals, so the existing layout and selectors stay in place.

From the repository root, use Node 24:

```sh
npm ci
cp .env.example .env # first setup only
npm start
```

Open http://localhost:8080. For development, use `npm run dev`. `npm run build` generates `website/dist/`; it is not tracked. The configured contract addresses are written as public settings to `website/public/config.json` during build. Never put wallet secrets in `.env`.

## Source

- `src/main.jsx` renders the gallery, artwork cards, tabs, metadata, and transaction controls into the original page structure.
- `src/useWallet.js` manages MetaMask accounts and Sepolia selection.
- `src/useNft.js` reads ownership and metadata.
- `src/useTransaction.js` manages mint and transfer review, receipts, and activity.
- `src/nft.js` contains contract and metadata helpers.
- `public/assets/` holds the original artwork, fonts, icons, and three entrance videos.

The collection and bonus pages use separate contract addresses and ABIs. See [application usage](../documentation/app-usage.md).
