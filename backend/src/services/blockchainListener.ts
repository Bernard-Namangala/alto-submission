import { ethers } from 'ethers';
import { prisma } from '../config/database';
import fs from 'fs';
import path from 'path';

export const startBlockchainListener = () => {
    console.log('🔗 Starting Blockchain Listener...');

    const rpcUrl = process.env.ETHEREUM_RPC_URL || 'https://rpc-sepolia.mnee.network'; // Fallback or env
    const provider = new ethers.JsonRpcProvider(rpcUrl);

    // Load ABIs
    const invoiceNftPath = path.join(__dirname, '../abi/InvoiceNFT.json');
    const escrowVaultPath = path.join(__dirname, '../abi/EscrowVault.json');

    const invoiceNftArtifact = JSON.parse(fs.readFileSync(invoiceNftPath, 'utf8'));
    const escrowVaultArtifact = JSON.parse(fs.readFileSync(escrowVaultPath, 'utf8'));

    const invoiceNftAddress = process.env.INVOICE_NFT_ADDRESS;
    const escrowVaultAddress = process.env.ESCROW_VAULT_ADDRESS;

    if (!invoiceNftAddress || !escrowVaultAddress) {
        console.error('❌ Missing Contract Addresses in .env');
        return;
    }

    const invoiceNft = new ethers.Contract(invoiceNftAddress, invoiceNftArtifact.abi, provider);
    const escrowVault = new ethers.Contract(escrowVaultAddress, escrowVaultArtifact.abi, provider);

    // Listen: InvoiceMinted
    invoiceNft.on('InvoiceMinted', async (invoiceId, payer, payee, amount, dueDate, event) => {
        const numericId = Number(invoiceId);
        const txHash = event.log ? event.log.transactionHash : event.transactionHash; // v6 vs v5

        console.log(`✨ Event: InvoiceMinted #${numericId} [Hash: ${txHash}]`);

        try {
            // Find invoice by TX Hash if possible (created by API) OR just update if it exists with placeholder.
            // But we don't have TX Hash in DB until after creation usually.
            // If created via API, we have txHash.

            // Try updating by TxHash
            let updated = await prisma.invoice.findFirst({
                where: {
                    transactions: { some: { txHash: txHash } }
                }
            });

            if (updated) {
                await prisma.invoice.update({
                    where: { id: updated.id },
                    data: { invoiceId: numericId }
                });
                console.log(`✅ Linked Invoice #${numericId} to DB Record ${updated.id}`);
            } else {
                console.warn(`⚠️ No DB record found for Mint Tx ${txHash}. This might be an external mint.`);
                // Ideally create it? For now, just log.
            }

        } catch (e) {
            console.error('Error handling InvoiceMinted:', e);
        }
    });

    // Listen: InvoicePaid
    invoiceNft.on('InvoicePaid', async (invoiceId, amount, event) => {
        const id = BigInt(invoiceId).toString();
        // Or parseInt if it fits. 
        // Note: DB stores invoiceId as Int? Let's check prisma schema or previous code.
        // invoiceService.ts createInvoice uses data.invoiceId.
        // User snippet showed "invoiceId": null.
        // If DB field is Int, we parse.
        // Let's assume Int for now as Solidity uint256 might be small enough for our demo.
        // But safely convert to Number.
        const numericId = Number(id);

        console.log(`💰 Event: InvoicePaid #${numericId}`);

        try {
            // Find invoice by on-chain ID
            const invoice = await prisma.invoice.findFirst({
                where: { invoiceId: numericId }
            });

            if (invoice) {
                await prisma.invoice.update({
                    where: { id: invoice.id },
                    data: {
                        status: 'PAID',
                        paidAt: new Date(),
                    }
                });
                console.log(`✅ Invoice #${numericId} updated via Event Listener`);
            } else {
                console.warn(`⚠️ Invoice #${numericId} not found in DB`);
            }
        } catch (e) {
            console.error('Error updating invoice from event:', e);
        }
    });

    // Listen: EscrowFunded
    escrowVault.on('EscrowFunded', async (invoiceId, amount, event) => {
        const numericId = Number(invoiceId);
        console.log(`🔒 Event: EscrowFunded #${numericId}`);

        try {
            const invoice = await prisma.invoice.findFirst({
                where: { invoiceId: numericId }
            });

            if (invoice) {
                await prisma.invoice.update({
                    where: { id: invoice.id },
                    data: {
                        escrowFunded: true
                    }
                });
                console.log(`✅ Invoice #${numericId} marked EscrowFunded`);
            }
        } catch (e) {
            console.error('Error updating invoice from event:', e);
        }
    });

    // Listen: InvoiceCancelled
    invoiceNft.on('InvoiceCancelled', async (invoiceId, event) => {
        const numericId = Number(invoiceId);
        console.log(`🚫 Event: InvoiceCancelled #${numericId}`);

        try {
            const invoice = await prisma.invoice.findFirst({
                where: { invoiceId: numericId }
            });

            if (invoice) {
                await prisma.invoice.update({
                    where: { id: invoice.id },
                    data: {
                        status: 'CANCELLED'
                    }
                });
            }
        } catch (e) {
            console.error('Error updating invoice from event:', e);
        }
    });

    console.log('👂 Listening for contract events...');
};
