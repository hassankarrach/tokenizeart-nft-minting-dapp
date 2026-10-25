// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

// Test-only receiver contracts, excluded from the public bonus compilation.

import {IERC721Receiver} from "@openzeppelin/contracts@5.4.0/token/ERC721/IERC721Receiver.sol";

interface IOnChainEdition {
    function mint() external;
}

contract NonReceiver {
    function claim(address edition) external {
        IOnChainEdition(edition).mint();
    }
}

contract ReentrantReceiver is IERC721Receiver {
    bool public reentrySucceeded;

    function claim(address edition) external {
        IOnChainEdition(edition).mint();
    }

    function onERC721Received(address, address, uint256, bytes calldata)
        external returns (bytes4)
    {
        (reentrySucceeded,) = msg.sender.call(abi.encodeCall(IOnChainEdition.mint, ()));
        return IERC721Receiver.onERC721Received.selector;
    }
}
