// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockMNEE
 * @dev Mock ERC-20 token for testing purposes
 */
contract MockMNEE is ERC20 {
    constructor() ERC20("Mock MNEE", "MNEE") {
        // Mint 1 million tokens to deployer for testing
        _mint(msg.sender, 1_000_000 * 10**18);
    }

    /**
     * @dev Public mint function for testing
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
