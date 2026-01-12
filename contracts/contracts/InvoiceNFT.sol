// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title InvoiceNFT
 * @notice ERC721 NFT representing invoices with embedded payment logic
 * @dev Each invoice is minted as an NFT to the payer (client)
 */
contract InvoiceNFT is ERC721, Ownable {
    
    enum InvoiceStatus { Unpaid, Paid, Cancelled, Disputed }
    enum PaymentMode { PayNow, Allowance, Escrow }
    
    struct Invoice {
        uint256 amount;              // Payment amount in wei
        address token;               // ERC-20 token address (address(0) for ETH)
        address payer;               // Client address
        address payee;               // Contractor address
        uint256 dueDate;             // Unix timestamp
        uint256 lateFeeRate;         // Basis points per day (e.g., 100 = 1%)
        InvoiceStatus status;
        PaymentMode mode;
        uint256 createdAt;
        uint256 paidAt;
        bool escrowFunded;
    }
    
    uint256 public invoiceCounter;
    mapping(uint256 => Invoice) public invoices;
    mapping(uint256 => string) public invoiceMetadataURI;  // IPFS URI
    
    address public settlementContract;
    
    event InvoiceMinted(
        uint256 indexed invoiceId,
        address indexed payer,
        address indexed payee,
        uint256 amount,
        address token
    );
    
    event InvoicePaid(uint256 indexed invoiceId, uint256 paidAmount);
    event InvoiceCancelled(uint256 indexed invoiceId);
    
    constructor() ERC721("Alto Invoice", "ALTO-INV") Ownable(msg.sender) {}
    
    /**
     * @notice Mint new invoice NFT
     * @param payer Client who will pay
     * @param payee Contractor who will receive payment
     * @param token ERC20 token address (or address(0) for ETH)
     * @param amount Payment amount in wei
     * @param dueDate Unix timestamp for due date
     * @param lateFeeRate Basis points per day late fee
     * @param mode Payment mode (PayNow, Allowance, Escrow)
     * @param metadataURI IPFS URI for invoice metadata
     */
    function mintInvoice(
        address payer,
        address payee,
        address token,
        uint256 amount,
        uint256 dueDate,
        uint256 lateFeeRate,
        PaymentMode mode,
        string calldata metadataURI
    ) external returns (uint256) {
        require(msg.sender == payee || msg.sender == owner(), "Caller must be payee or owner");
        require(payer != address(0), "Invalid payer");
        require(payee != address(0), "Invalid payee");
        require(amount > 0, "Amount must be > 0");
        
        uint256 newInvoiceId = ++invoiceCounter;
        
        invoices[newInvoiceId] = Invoice({
            amount: amount,
            token: token,
            payer: payer,
            payee: payee,
            dueDate: dueDate,
            lateFeeRate: lateFeeRate,
            status: InvoiceStatus.Unpaid,
            mode: mode,
            createdAt: block.timestamp,
            paidAt: 0,
            escrowFunded: false
        });
        
        invoiceMetadataURI[newInvoiceId] = metadataURI;
        
        _mint(payer, newInvoiceId);  // NFT owned by payer
        
        emit InvoiceMinted(newInvoiceId, payer, payee, amount, token);
        
        return newInvoiceId;
    }
    
    /**
     * @notice Mark invoice as paid (only Settlement contract)
     * @dev Transfers NFT to payee as proof of completed work
     * @param invoiceId ID of the invoice
     */
    function markPaid(uint256 invoiceId) external {
        require(msg.sender == settlementContract, "Only settlement contract");
        require(invoices[invoiceId].status == InvoiceStatus.Unpaid, "Already processed");
        
        Invoice storage invoice = invoices[invoiceId];
        invoice.status = InvoiceStatus.Paid;
        invoice.paidAt = block.timestamp;
        
        emit InvoicePaid(invoiceId, invoice.amount);
        
        // Transfer NFT to payee as receipt/proof-of-work
        // The payer no longer needs it, the payee gets it as proof of completed work
        address currentOwner = ownerOf(invoiceId);
        _transfer(currentOwner, invoice.payee, invoiceId);
    }
    
    /**
     * @notice Calculate late fee for an invoice
     * @param invoiceId ID of the invoice
     * @return Late fee amount in wei
     */
    function calculateLateFee(uint256 invoiceId) public view returns (uint256) {
        Invoice memory invoice = invoices[invoiceId];
        
        if (block.timestamp <= invoice.dueDate) {
            return 0;
        }
        
        uint256 daysLate = (block.timestamp - invoice.dueDate) / 1 days;
        uint256 lateFee = (invoice.amount * invoice.lateFeeRate * daysLate) / 10000;
        
        return lateFee;
    }
    
    /**
     * @notice Get total amount due (base + late fees)
     * @param invoiceId ID of the invoice
     */
    function getTotalDue(uint256 invoiceId) external view returns (uint256) {
        Invoice memory invoice = invoices[invoiceId];
        return invoice.amount + calculateLateFee(invoiceId);
    }
    
    /**
     * @notice Set settlement contract address
     * @param _settlement Address of settlement contract
     */
    function setSettlementContract(address _settlement) external onlyOwner {
        require(_settlement != address(0), "Invalid address");
        settlementContract = _settlement;
    }
    
    /**
     * @notice Mark escrow as funded
     * @param invoiceId ID of the invoice
     */
    function markEscrowFunded(uint256 invoiceId) external {
        require(msg.sender == settlementContract, "Only settlement contract");
        invoices[invoiceId].escrowFunded = true;
    }
    
    /**
     * @notice Cancel invoice (only payer)
     * @param invoiceId ID of the invoice
     */
    function cancelInvoice(uint256 invoiceId) external {
        Invoice storage invoice = invoices[invoiceId];
        require(msg.sender == invoice.payer || msg.sender == owner(), "Not authorized");
        require(invoice.status == InvoiceStatus.Unpaid, "Cannot cancel");
        require(!invoice.escrowFunded, "Escrow funded");
        
        invoice.status = InvoiceStatus.Cancelled;
        emit InvoiceCancelled(invoiceId);
        
        _burn(invoiceId);
    }

    /**
     * @notice Override tokenURI to return IPFS metadata URI
     * @param tokenId The invoice/token ID
     * @return The metadata URI (IPFS URL)
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        // Check if token exists (will revert if not)
        _requireOwned(tokenId);
        
        string memory uri = invoiceMetadataURI[tokenId];
        
        // If no IPFS URI set, return a default or empty
        if (bytes(uri).length == 0) {
            return "";
        }
        
        return uri;
    }

    /**
     * @notice Update metadata URI (only payee or owner, before payment)
     * @param invoiceId ID of the invoice
     * @param newURI New IPFS URI
     */
    function updateMetadataURI(uint256 invoiceId, string calldata newURI) external {
        Invoice memory invoice = invoices[invoiceId];
        require(msg.sender == invoice.payee || msg.sender == owner(), "Not authorized");
        require(invoice.status == InvoiceStatus.Unpaid, "Invoice already processed");
        
        invoiceMetadataURI[invoiceId] = newURI;
    }
}
