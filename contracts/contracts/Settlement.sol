// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./InvoiceNFT.sol";
import "./FeeManager.sol";
import "./EscrowVault.sol";

/**
 * @title Settlement
 * @notice Executes invoice payments with multiple payment modes
 */
contract Settlement is ReentrancyGuard {
    
    InvoiceNFT public invoiceNFT;
    FeeManager public feeManager;
    EscrowVault public escrowVault;
    
    event InvoiceSettled(
        uint256 indexed invoiceId,
        address indexed payer,
        address indexed payee,
        uint256 amount,
        uint256 lateFee,
        uint256 platformFee
    );
    
    constructor(address _invoiceNFT, address _feeManager, address _escrowVault) {
        invoiceNFT = InvoiceNFT(_invoiceNFT);
        feeManager = FeeManager(_feeManager);
        escrowVault = EscrowVault(_escrowVault);
    }
    
    /**
     * @notice Pay invoice directly (PayNow mode)
     * @param invoiceId Invoice ID
     */
    function payInvoice(uint256 invoiceId) external payable nonReentrant {
        (
            uint256 amount,
            address token,
            address payer,
            address payee,
            ,
            ,
            InvoiceNFT.InvoiceStatus status,
            InvoiceNFT.PaymentMode mode,
            ,
            ,
        ) = invoiceNFT.invoices(invoiceId);
        
        require(status == InvoiceNFT.InvoiceStatus.Unpaid, "Already processed");
        require(mode == InvoiceNFT.PaymentMode.PayNow, "Wrong payment mode");
        require(msg.sender == payer, "Only payer");
        
        uint256 lateFee = invoiceNFT.calculateLateFee(invoiceId);
        uint256 totalDue = amount + lateFee;
        
        uint256 platformFee = feeManager.calculatePlatformFee(totalDue);
        
        if (token == address(0)) {
            // ETH payment
            require(msg.value >= totalDue, "Insufficient payment");
            payable(payee).transfer(totalDue - platformFee);
            payable(feeManager.platformWallet()).transfer(platformFee);
            
            // Refund excess
            if (msg.value > totalDue) {
                payable(payer).transfer(msg.value - totalDue);
            }
        } else {
            // ERC-20 payment
            IERC20(token).transferFrom(payer, payee, totalDue - platformFee);
            IERC20(token).transferFrom(payer, feeManager.platformWallet(), platformFee);
        }
        
        invoiceNFT.markPaid(invoiceId);
        
        emit InvoiceSettled(invoiceId, payer, payee, amount, lateFee, platformFee);
    }
    
    /**
     * @notice Settle invoice via allowance (AutoPay mode)
     * @param invoiceId Invoice ID
     */
    function settleViaAllowance(uint256 invoiceId) external nonReentrant {
        (
            uint256 amount,
            address token,
            address payer,
            address payee,
            ,
            ,
            InvoiceNFT.InvoiceStatus status,
            InvoiceNFT.PaymentMode mode,
            ,
            ,
        ) = invoiceNFT.invoices(invoiceId);
        
        require(status == InvoiceNFT.InvoiceStatus.Unpaid, "Already processed");
        require(mode == InvoiceNFT.PaymentMode.Allowance, "Wrong mode");
        require(token != address(0), "Allowance requires ERC20");
        
        uint256 lateFee = invoiceNFT.calculateLateFee(invoiceId);
        uint256 totalDue = amount + lateFee;
        
        uint256 platformFee = feeManager.calculatePlatformFee(totalDue);
        
        IERC20(token).transferFrom(payer, payee, totalDue - platformFee);
        IERC20(token).transferFrom(payer, feeManager.platformWallet(), platformFee);
        
        invoiceNFT.markPaid(invoiceId);
        
        emit InvoiceSettled(invoiceId, payer, payee, amount, lateFee, platformFee);
    }
    
    /**
     * @notice Release escrow payment
     * @param invoiceId Invoice ID
     */
    function releaseEscrow(uint256 invoiceId) external nonReentrant {
        (
            uint256 amount,
            ,
            address payer,
            address payee,
            ,
            ,
            InvoiceNFT.InvoiceStatus status,
            InvoiceNFT.PaymentMode mode,
            ,
            ,
            bool escrowFunded
        ) = invoiceNFT.invoices(invoiceId);
        
        require(status == InvoiceNFT.InvoiceStatus.Unpaid, "Already processed");
        require(mode == InvoiceNFT.PaymentMode.Escrow, "Not escrow mode");
        require(escrowFunded, "Escrow not funded");
        
        uint256 lateFee = invoiceNFT.calculateLateFee(invoiceId);
        uint256 totalDue = amount + lateFee;
        uint256 platformFee = feeManager.calculatePlatformFee(totalDue);
        
        escrowVault.releaseEscrow(invoiceId, platformFee);
        
        invoiceNFT.markPaid(invoiceId);
        
        emit InvoiceSettled(invoiceId, payer, payee, amount, lateFee, platformFee);
    }

    /**
     * @notice Notify that escrow is funded (called by EscrowVault)
     * @param invoiceId Invoice ID
     */
    function notifyFunded(uint256 invoiceId) external {
        require(msg.sender == address(escrowVault), "Only EscrowVault");
        invoiceNFT.markEscrowFunded(invoiceId);
    }
}
