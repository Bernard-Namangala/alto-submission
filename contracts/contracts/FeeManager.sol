// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title FeeManager
 * @notice Manages platform fees for Alto invoicing
 */
contract FeeManager is Ownable {
    
    uint256 public platformFeeBps = 150;  // 1.5% default (basis points)
    address public platformWallet;
    
    uint256 public constant MAX_FEE_BPS = 500;  // 5% maximum
    
    event FeeUpdated(uint256 newFeeBps);
    event WalletUpdated(address newWallet);
    
    constructor(address _platformWallet) Ownable(msg.sender) {
        require(_platformWallet != address(0), "Invalid platform wallet");
        platformWallet = _platformWallet;
    }
    
    /**
     * @notice Calculate platform fee for a given amount
     * @param amount Base amount
     * @return Platform fee in wei
     */
    function calculatePlatformFee(uint256 amount) external view returns (uint256) {
        return (amount * platformFeeBps) / 10000;
    }
    
    /**
     * @notice Set platform fee rate
     * @param newFeeBps New fee in basis points
     */
    function setPlatformFee(uint256 newFeeBps) external onlyOwner {
        require(newFeeBps <= MAX_FEE_BPS, "Fee too high");
        platformFeeBps = newFeeBps;
        emit FeeUpdated(newFeeBps);
    }
    
    /**
     * @notice Set platform wallet address
     * @param newWallet New wallet address
     */
    function setPlatformWallet(address newWallet) external onlyOwner {
        require(newWallet != address(0), "Invalid wallet");
        platformWallet = newWallet;
        emit WalletUpdated(newWallet);
    }
}
