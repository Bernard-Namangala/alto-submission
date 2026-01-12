import { prisma } from '../config/database';
import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';

// Load ABIs
const invoiceNftPath = path.join(__dirname, '../abi/InvoiceNFT.json');
const settlementPath = path.join(__dirname, '../abi/Settlement.json');

const invoiceNftArtifact = JSON.parse(fs.readFileSync(invoiceNftPath, 'utf8'));
const settlementArtifact = JSON.parse(fs.readFileSync(settlementPath, 'utf8'));

export async function processRecurringSubscriptions() {
    try {
        console.log('🔄 Checking for due subscriptions...');

        const now = new Date();
        const dueSubscriptions = await prisma.subscription.findMany({
            where: {
                isActive: true,
                isApproved: true,  // Only process subscriptions where client has approved
                nextRunDate: {
                    lte: now
                }
            },
            include: {
                payee: {
                    select: { walletAddress: true }
                }
            }
        });

        if (dueSubscriptions.length === 0) return;

        console.log(`Found ${dueSubscriptions.length} due subscriptions.`);

        // Setup Blockchain
        const provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL);
        const wallet = new ethers.Wallet(process.env.PRIVATE_KEY!, provider);
        const invoiceNFT = new ethers.Contract(process.env.INVOICE_NFT_ADDRESS!, invoiceNftArtifact.abi, wallet);
        const settlement = new ethers.Contract(process.env.SETTLEMENT_ADDRESS!, settlementArtifact.abi, wallet);

        for (const sub of dueSubscriptions) {
            console.log(`Processing Subscription ${sub.id} for Payee ${sub.payee.walletAddress}...`);

            try {
                if (!sub.payee.walletAddress || !sub.payerAddr) {
                    console.error(`Missing wallet for subscription ${sub.id}`);
                    continue;
                }

                // 1. Mint Invoice (Owner Mint)
                // mintInvoice(payer, payee, token, amount, dueDate, lateFee, mode, uri)
                // Mode 1 = Allowance
                const dueDate = Math.floor(Date.now() / 1000) + (sub.frequency === 'WEEKLY' ? 604800 : 2592000); // +1 cycle

                const mintTx = await invoiceNFT.mintInvoice(
                    sub.payerAddr,
                    sub.payee.walletAddress,
                    sub.token,
                    sub.amount,
                    dueDate,
                    0, // Late fee
                    1, // Mode: ALLOWANCE
                    "ipfs://recurring-invoice" // Metadata placeholder
                );

                console.log(`Minting Invoice... Tx: ${mintTx.hash}`);
                const receipt = await mintTx.wait();

                // Get Invoice ID from logs
                const event = receipt.logs.find((log: any) => {
                    try { return invoiceNFT.interface.parseLog(log)?.name === 'InvoiceMinted'; } catch (e) { return false; }
                });

                if (!event) throw new Error('InvoiceMinted event not found');
                const parsedLog = invoiceNFT.interface.parseLog(event);
                const invoiceId = parsedLog?.args[0];

                console.log(`✅ Invoice #${invoiceId} Minted. auto-charging...`);

                // 2. Auto-Charge via Allowance (must use settleViaAllowance, not payInvoice)
                const payTx = await settlement.settleViaAllowance(invoiceId);
                console.log(`Charging Allowance... Tx: ${payTx.hash}`);
                await payTx.wait();

                console.log(`💰 Recurring Payment Successful!`);

                // 3. Update Next Run Date
                const nextRun = new Date(sub.nextRunDate);
                if (sub.frequency === 'WEEKLY') {
                    nextRun.setDate(nextRun.getDate() + 7);
                } else if (sub.frequency === 'MONTHLY') {
                    nextRun.setMonth(nextRun.getMonth() + 1);
                } else if (sub.frequency === 'MINUTELY') {
                    nextRun.setMinutes(nextRun.getMinutes() + 2); // Every 2 minutes
                } else {
                    // Fallback default
                    nextRun.setMonth(nextRun.getMonth() + 1);
                }

                await prisma.subscription.update({
                    where: { id: sub.id },
                    data: { nextRunDate: nextRun }
                });

                // Create Invoice Record in DB
                // Try to find payer user - required for DB record
                const payerUser = await prisma.user.findUnique({ where: { walletAddress: sub.payerAddr } });

                if (!payerUser) {
                    console.warn(`⚠️ Payer ${sub.payerAddr} not found in DB - invoice #${invoiceId} paid on-chain but not tracked in DB`);
                } else {
                    try {
                        const dbInvoice = await prisma.invoice.create({
                            data: {
                                invoiceId: Number(invoiceId),
                                amount: sub.amount,
                                token: sub.token,
                                payerId: payerUser.id,
                                payeeId: sub.payeeId,
                                dueDate: new Date(dueDate * 1000),
                                lateFeeRate: 0,
                                paymentMode: 'ALLOWANCE',
                                status: 'PAID',
                                paidAt: new Date(),
                                escrowFunded: false
                            }
                        });
                        console.log(`📝 Invoice #${invoiceId} saved to DB (ID: ${dbInvoice.id})`);
                    } catch (dbError: any) {
                        console.error(`❌ Failed to save Invoice #${invoiceId} to DB:`, dbError.message);
                    }
                }

            } catch (e: any) {
                console.error(`Failed to process subscription ${sub.id}:`, e.message);
            }
        }

    } catch (e) {
        console.error('Cron Service Error:', e);
    }
}
