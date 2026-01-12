// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface ISettlement {
    function notifyFunded(uint256 invoiceId) external;
}

/**
 * @title EscrowVault
 * @notice Holds escrowed funds for guaranteed invoice payments
 */
contract EscrowVault is ReentrancyGuard, Ownable {
    
    struct Escrow {
        uint256 invoiceId;
        address token;
        uint256 amount;
        address payer;
        address payee;
        bool funded;
        bool released;
        bool refunded;
    }
    
    mapping(uint256 => Escrow) public escrows;
    
    address public settlementContract;
    
    event EscrowFunded(uint256 indexed invoiceId, uint256 amount);
    event EscrowReleased(uint256 indexed invoiceId, address indexed payee, uint256 amount);
    event EscrowRefunded(uint256 indexed invoiceId, address indexed payer, uint256 amount);
    
    constructor() Ownable(msg.sender) {}
    
    /**
     * @notice Fund escrow for an invoice
     * @param invoiceId Invoice ID
     * @param token ERC20 token address (address(0) for ETH)
     * @param amount Amount to escrow
     * @param payee Recipient address
     */
    function fundEscrow(
        uint256 invoiceId,
        address token,
        uint256 amount,
        address payee
    ) external payable nonReentrant {
        require(!escrows[invoiceId].funded, "Already funded");
        require(amount > 0, "Amount must be > 0");
        
        if (token == address(0)) {
            require(msg.value == amount, "Incorrect ETH amount");
        } else {
            require(msg.value == 0, "ETH not required");
        }
        
        escrows[invoiceId] = Escrow({
            invoiceId: invoiceId,
            token: token,
            amount: amount,
            payer: msg.sender,
            payee: payee,
            funded: true,
            released: false,
            refunded: false
        });
        
        if (token != address(0)) {
            IERC20(token).transferFrom(msg.sender, address(this), amount);
        }
        
        // Notify Settlement
        if (settlementContract != address(0)) {
            ISettlement(settlementContract).notifyFunded(invoiceId);
        }
        
        emit EscrowFunded(invoiceId, amount);
    }
    
    /**
     * @notice Release escrow funds to payee (only settlement contract)
     * @param invoiceId Invoice ID
     * @param platformFee Platform fee amount
     */
    function releaseEscrow(uint256 invoiceId, uint256 platformFee) external nonReentrant {
        require(msg.sender == settlementContract, "Only settlement");
        Escrow storage escrow = escrows[invoiceId];
        
        require(escrow.funded, "Not funded");
        require(!escrow.released, "Already released");
        require(!escrow.refunded, "Already refunded");
        
        escrow.released = true;
        
        uint256 payeeAmount = escrow.amount - platformFee;
        
        if (escrow.token == address(0)) {
            // ETH Transfer
            payable(escrow.payee).transfer(payeeAmount);
            payable(owner()).transfer(platformFee);
        } else {
            // ERC20 Transfer
            IERC20(escrow.token).transfer(escrow.payee, payeeAmount);
            IERC20(escrow.token).transfer(owner(), platformFee);
        }
        
        emit EscrowReleased(invoiceId, escrow.payee, payeeAmount);
    }
    
    /**
     * @notice Refund escrow to payer (dispute resolution)
     * @param invoiceId Invoice ID
     */
    function refundEscrow(uint256 invoiceId) external onlyOwner nonReentrant {
        Escrow storage escrow = escrows[invoiceId];
        
        require(escrow.funded, "Not funded");
        require(!escrow.released, "Already released");
        require(!escrow.refunded, "Already refunded");
        
        escrow.refunded = true;
        
        if (escrow.token == address(0)) {
            payable(escrow.payer).transfer(escrow.amount);
        } else {
            IERC20(escrow.token).transfer(escrow.payer, escrow.amount);
        }
        
        emit EscrowRefunded(invoiceId, escrow.payer, escrow.amount);
    }
    
    /**
     * @notice Set settlement contract address
     * @param _settlement Settlement contract address
     */
    function setSettlementContract(address _settlement) external onlyOwner {
        require(_settlement != address(0), "Invalid address");
        settlementContract = _settlement;
    }
}
