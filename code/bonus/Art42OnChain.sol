// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

// Versioned imports work directly in Remix. compile.mjs resolves the same
// OpenZeppelin 5.4.0 files via deployment/bonus/compile.mjs and the pinned npm dependency.
import {ERC721} from "@openzeppelin/contracts@5.4.0/token/ERC721/ERC721.sol";
import {Base64} from "@openzeppelin/contracts@5.4.0/utils/Base64.sol";

/// @title Art42OnChain — a separate, single-token on-chain bonus edition.
/// @notice The entire SVG and JSON are produced by this contract, without a gateway.
contract Art42OnChain is ERC721 {
    uint256 public constant TOKEN_ID = 1;
    uint256 public constant MAX_SUPPLY = 1;

    error AlreadyMinted();

    constructor() ERC721("42 - On-chain Edition", "ART42OC") {}

    /// @notice Anyone can claim the single edition once, paying only network gas.
    /// @dev _safeMint sets ownership before the receiver callback. As there is no
    /// burn function, callbacks cannot make this ID available for a second mint.
    function mint() external {
        if (_ownerOf(TOKEN_ID) != address(0)) revert AlreadyMinted();
        _safeMint(msg.sender, TOKEN_ID);
    }

    function totalMinted() external view returns (uint256) {
        return _ownerOf(TOKEN_ID) == address(0) ? 0 : 1;
    }

    /// @notice Complete vector artwork, including the 42 drawn as paths.
    /// @dev No external images, fonts, scripts or stylesheets are referenced.
    function artworkSVG() public pure returns (string memory) {
        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">',
            '<title>42 - On-chain Edition</title>',
            '<desc>A mint-green 42 on a dark geometric badge, by hkarrach.</desc>',
            '<rect width="512" height="512" rx="48" fill="#101817"/>',
            '<rect x="24" y="24" width="464" height="464" rx="30" fill="none" stroke="#39554b" stroke-width="2"/>',
            '<path d="M48 112V64h48M416 64h48v48M48 400v48h48M416 448h48v-48" fill="none" stroke="#baff8b" stroke-width="4"/>',
            '<circle cx="256" cy="256" r="164" fill="#16291f"/>',
            '<path d="M92 340h328M92 172h328" stroke="#284b36" stroke-width="2"/>',
            '<g fill="none" stroke="#baff8b" stroke-width="27" stroke-linecap="round" stroke-linejoin="round">',
            '<path d="M183 166l-58 103h108M210 166v167"/>',
            '<path d="M283 190c0-49 101-49 101 0 0 35-101 83-101 134h107"/>',
            '</g>',
            '<g fill="#baff8b"><circle cx="238" cy="64" r="3"/><circle cx="256" cy="64" r="3"/><circle cx="274" cy="64" r="3"/></g>',
            '<text x="256" y="405" fill="#dfe9d9" font-family="monospace" font-size="17" text-anchor="middle" letter-spacing="3">HKARRACH</text>',
            '<text x="256" y="433" fill="#8fa591" font-family="monospace" font-size="11" text-anchor="middle" letter-spacing="2">ON-CHAIN / ONE OF ONE</text>',
            '</svg>'
        );
    }

    /// @notice JSON and embedded SVG are reconstructible from eth_call alone.
    /// @dev Reading the URI of an unminted or invalid ID follows ERC-721 behavior.
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        string memory image = string.concat(
            "data:image/svg+xml;base64,", Base64.encode(bytes(artworkSVG()))
        );
        bytes memory json = abi.encodePacked(
            '{"name":"42 - On-chain Edition","artist":"hkarrach",',
            '"description":"A separate single-edition TokenizeArt NFT. Its complete metadata and SVG artwork are stored on-chain.",',
            '"image":"', image, '",',
            '"attributes":[{"trait_type":"Storage","value":"Fully on-chain"},',
            '{"trait_type":"Edition","value":"1 of 1"},',
            '{"trait_type":"Artist","value":"hkarrach"}]}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(json));
    }
}
