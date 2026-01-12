// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TestUSDC
 * @dev Simple ERC20 token for testing Alto on Sepolia
 * On production, use MNEE: 0x8ccedbAe4916b79da7F3F612EfB2EB93A2bFD6cF
 */
contract TestUSDC is ERC20, Ownable {
    uint8 private _decimals;

    constructor() ERC20("Test USDC", "USDC") Ownable(msg.sender) {
        _decimals = 6; // Match USDC decimals
        _mint(msg.sender, 1000000 * 10**6); // Mint 1M test tokens
    }

    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }

    /**
     * @dev Mint more tokens for testing
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev Faucet function - anyone can claim test tokens
     */
    function faucet() external {
        _mint(msg.sender, 1000 * 10**6); // 1000 test USDC
    }
}
