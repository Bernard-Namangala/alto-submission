import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

// Provider
export const provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL);

// Relayer wallet (for meta-transactions)
export const relayerWallet = process.env.PRIVATE_KEY
    ? new ethers.Wallet(process.env.PRIVATE_KEY, provider)
    : null;

// Contract ABIs (simplified for now)
const INVOICE_NFT_ABI = [
    "function mintInvoice(address payer, address payee, address token, uint256 amount, uint256 dueDate, uint256 lateFeeRate, uint8 mode, string metadataURI) external returns (uint256)",
    "function invoices(uint256) external view returns (uint256 amount, address token, address payer, address payee, uint256 dueDate, uint256 lateFeeRate, uint8 status, uint8 mode, uint256 createdAt, uint256 paidAt, bool escrowFunded)",
    "function getTotalDue(uint256 invoiceId) external view returns (uint256)",
    "function updateMetadataURI(uint256 invoiceId, string newURI) external",
    "function tokenURI(uint256 tokenId) external view returns (string)",
    "event InvoiceMinted(uint256 indexed invoiceId, address indexed payer, address indexed payee, uint256 amount, address token)"
];

const SETTLEMENT_ABI = [
    "function settleViaAllowance(uint256 invoiceId) external",
    "function releaseEscrow(uint256 invoiceId) external"
];

// Contract instances
export const getInvoiceNFTContract = () => {
    if (!relayerWallet) throw new Error('Relayer wallet not configured');
    return new ethers.Contract(
        process.env.INVOICE_NFT_ADDRESS!,
        INVOICE_NFT_ABI,
        relayerWallet
    );
};

export const getSettlementContract = () => {
    if (!relayerWallet) throw new Error('Relayer wallet not configured');
    return new ethers.Contract(
        process.env.SETTLEMENT_ADDRESS!,
        SETTLEMENT_ABI,
        relayerWallet
    );
};
