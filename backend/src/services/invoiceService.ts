import { prisma } from '../config/database';
import { getInvoiceNFTContract } from '../config/blockchain';
import { uploadInvoiceMetadata, getIpfsUrl } from './pinataService';
import { ethers } from 'ethers';

export const invoiceService = {

    async createInvoice(data: {
        payerAddress: string;
        payeeAddress?: string; // Optional, defaults to finding by ID or something? No, passing address is good.
        // Actually, frontend sends 'payer' address. 'payee' is the logged in user.
        // We'll update function signature.
        payeeId?: string; // If we have the ID from auth
        token?: string;
        amount: string;
        dueDate: Date;
        paymentMode: 'PAY_NOW' | 'ALLOWANCE' | 'ESCROW';
        invoiceId?: number;
        txHash?: string;
        trigger?: any;
        description?: string;
        items?: Array<{ description: string; quantity: number; rate: string; amount: string }>;
    }) {
        // 1. Find or create users
        // Payee must exist (it's the creator)
        let payee;
        if (data.payeeId) {
            payee = await prisma.user.findUnique({ where: { id: data.payeeId } });
        }

        // Upsert Payer
        let payer = await prisma.user.findUnique({
            where: { walletAddress: data.payerAddress }
        });

        if (!payer) {
            // Create pending user
            payer = await prisma.user.create({
                data: {
                    walletAddress: data.payerAddress,
                    name: 'Unknown User'
                }
            });
        }

        if (!payee) throw new Error('Payee not found');

        // Check if invoice with this on-chain ID already exists (prevents duplicate submissions)
        if (data.invoiceId) {
            const existingInvoice = await prisma.invoice.findUnique({
                where: { invoiceId: data.invoiceId },
                include: {
                    payer: true,
                    payee: true,
                    trigger: true,
                    items: true
                }
            });

            if (existingInvoice) {
                console.log(`Invoice with on-chain ID ${data.invoiceId} already exists, returning existing invoice`);
                return existingInvoice;
            }
        }

        // 2. Create invoice in database with items
        let invoice = await prisma.invoice.create({
            data: {
                invoiceId: data.invoiceId, // The On-Chain ID
                amount: data.amount,
                token: data.token || 'ETH', // Default to ETH if not specified
                payerId: payer.id,
                payeeId: payee.id,
                dueDate: data.dueDate,
                lateFeeRate: 0, // Default for now
                paymentMode: data.paymentMode,
                status: 'UNPAID',
                escrowFunded: false,
            }
        });

        // 3. Upload metadata to IPFS (if PINATA_JWT is configured)
        if (process.env.PINATA_JWT && data.invoiceId) {
            try {
                // Format amount from wei to readable
                const amountFormatted = ethers.formatEther(data.amount);

                const ipfsCid = await uploadInvoiceMetadata({
                    invoiceId: data.invoiceId,
                    amount: amountFormatted,
                    token: data.token || 'ETH',
                    payee: payee.walletAddress || 'Unknown',
                    payer: data.payerAddress,
                    dueDate: data.dueDate.toISOString(),
                    status: 'UNPAID',
                    paymentMode: data.paymentMode,
                    description: data.description,
                    items: data.items,
                    createdAt: new Date().toISOString()
                });

                const ipfsUrl = getIpfsUrl(ipfsCid);

                // Update invoice in DB with IPFS hash
                invoice = await prisma.invoice.update({
                    where: { id: invoice.id },
                    data: {
                        ipfsHash: ipfsCid,
                        metadataURI: ipfsUrl
                    }
                });

                console.log(`📦 Invoice #${data.invoiceId} IPFS metadata: ${ipfsUrl}`);

                // Update on-chain metadata via smart contract
                try {
                    const provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL || process.env.RPC_URL || 'http://127.0.0.1:8545');
                    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY!, provider);
                    const invoiceNft = await getInvoiceNFTContract();
                    const contractWithSigner = invoiceNft.connect(wallet) as any;

                    console.log(`🔗 Updating on-chain metadata for invoice #${data.invoiceId}...`);
                    const tx = await contractWithSigner.updateMetadataURI(data.invoiceId, ipfsUrl);
                    await tx.wait();
                    console.log(`✅ On-chain metadata updated! Tx: ${tx.hash}`);
                } catch (chainError: any) {
                    console.warn(`⚠️ On-chain metadata update failed: ${chainError.message}`);
                    // Don't fail - the IPFS URL is still in the DB
                }

            } catch (error: any) {
                console.error('⚠️ IPFS upload failed, continuing without metadata:', error.message);
                // Don't fail the invoice creation if IPFS fails
            }
        }

        // 4. Create Trigger if present
        if (data.trigger) {
            await prisma.trigger.create({
                data: {
                    invoiceId: invoice.id,
                    type: data.trigger.type,
                    platform: data.trigger.platform,
                    // Jira fields
                    itemId: data.trigger.itemId,
                    targetStatus: data.trigger.targetStatus,
                    // GitHub fields
                    repo: data.trigger.repo,
                    prNumber: data.trigger.prNumber
                }
            });
        }

        // 5. Record Transaction
        if (data.txHash) {
            await prisma.transaction.create({
                data: {
                    invoiceId: invoice.id,
                    txHash: data.txHash,
                    type: 'MINT',
                    status: 'CONFIRMED'
                }
            });
        }

        return invoice;
    },

    async listInvoices(userId: string, role: 'payer' | 'payee') {
        return prisma.invoice.findMany({
            where: role === 'payer' ? { payerId: userId } : { payeeId: userId },
            include: {
                payer: { select: { id: true, name: true, walletAddress: true, email: true } },
                payee: { select: { id: true, name: true, walletAddress: true } },
                trigger: true,
                items: true
            },
            orderBy: { createdAt: 'desc' }
        });
    },

    async createSubscription(data: {
        payeeId: string;
        payerAddress: string;
        token: string;
        amount: string;
        frequency: 'WEEKLY' | 'MONTHLY' | 'MINUTELY';
        startDate?: string;
    }) {
        let nextRun = new Date();

        // Use Start Date if provided, otherwise default logic
        if (data.startDate) {
            nextRun = new Date(data.startDate);
            // Ensure we don't schedule in the past? 
            // For testing, allowing past/now is fine.
        } else {
            if (data.frequency === 'WEEKLY') {
                nextRun.setDate(nextRun.getDate() + 7);
            } else if (data.frequency === 'MONTHLY') {
                nextRun.setMonth(nextRun.getMonth() + 1);
            } else if (data.frequency === 'MINUTELY') {
                nextRun.setMinutes(nextRun.getMinutes() + 2);
            }
        }

        return prisma.subscription.create({
            data: {
                payeeId: data.payeeId,
                payerAddr: data.payerAddress,
                token: data.token,
                amount: data.amount,
                frequency: data.frequency,
                nextRunDate: nextRun
            }
        });
    },

    async getInvoice(id: string) {
        return prisma.invoice.findUnique({
            where: { id },
            include: {
                payer: true,
                payee: true,
                trigger: true,
                transactions: true,
                items: true
            }
        });
    }
};
