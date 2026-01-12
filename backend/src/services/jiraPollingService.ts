import { prisma } from '../config/database';
import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';

// Load ABI
const settlementPath = path.join(__dirname, '../abi/Settlement.json');
const settlementArtifact = JSON.parse(fs.readFileSync(settlementPath, 'utf8'));
const settlementAbi = settlementArtifact.abi;

// In-memory lock to prevent double-spending while waiting for tx confirmation
const processingQueue = new Set<string>();

export async function pollJiraTriggers() {
    try {
        console.log('🔍 Polling Jira Triggers...');

        // 1. Find active triggers for Jira WHERE status is UNPAID (to avoid double pay)
        // ... (query remains the same)
        const triggers = await prisma.trigger.findMany({
            where: {
                platform: 'jira',
                invoice: {
                    status: 'UNPAID', // Only check active invoices
                    paymentMode: { in: ['ESCROW', 'ALLOWANCE'] } // Escrow Release OR Auto-Pay
                }
            },
            include: {
                invoice: {
                    include: {
                        payer: {
                            include: {
                                integrations: {
                                    where: { platform: 'jira' }
                                }
                            }
                        }
                    }
                }
            }
        });

        if (triggers.length === 0) {
            // console.log('No active Jira triggers found.');
            return;
        }

        // Setup Blockchain
        const provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL);
        const wallet = new ethers.Wallet(process.env.PRIVATE_KEY!, provider);
        const settlement = new ethers.Contract(process.env.SETTLEMENT_ADDRESS!, settlementAbi, wallet);

        // 2. Check each trigger
        for (const trigger of triggers) {
            const invoiceId = trigger.invoice.id;

            // CHECK LOCK
            if (processingQueue.has(invoiceId)) {
                console.log(`⏳ Invoice #${trigger.invoice.invoiceId} is already processing (tx pending). Skipping...`);
                continue;
            }

            const integration = trigger.invoice.payer.integrations[0];

            if (!integration) {
                console.error(`❌ No Jira integration found for payer ${trigger.invoice.payer.email || trigger.invoice.payer.walletAddress}`);
                continue;
            }

            const { metadata, accessToken } = integration;
            const { domain, email } = metadata as any;
            const issueId = trigger.itemId;

            // Construct Auth Header
            const authHeader = `Basic ${Buffer.from(`${email}:${accessToken}`).toString('base64')}`;
            const url = `https://${domain}/rest/api/3/issue/${issueId}`;

            try {
                const res = await fetch(url, {
                    headers: {
                        'Authorization': authHeader,
                        'Accept': 'application/json'
                    }
                });

                if (!res.ok) {
                    console.error(`❌ Failed to fetch Jira issue ${issueId}: ${res.statusText}`);
                    continue;
                }

                const issueData = await res.json() as any;
                const currentStatus = issueData.fields.status.name;

                console.log(`📋 [${issueId}] Current: "${currentStatus}" | Target: "${trigger.targetStatus}"`);

                if (currentStatus === trigger.targetStatus) {
                    console.log(`✅ MATCH! Triggering On-Chain Action for Invoice #${trigger.invoice.invoiceId} (${trigger.invoice.paymentMode})...`);

                    if (!trigger.invoice.invoiceId) {
                        console.error('Skipping: No on-chain Invoice ID found');
                        continue;
                    }

                    // ADD LOCK
                    processingQueue.add(invoiceId);

                    // EXECUTE ON-CHAIN
                    try {
                        let tx;
                        if (trigger.invoice.paymentMode === 'ESCROW') {
                            console.log(`🔓 Releasing Escrow for #${trigger.invoice.invoiceId}`);
                            tx = await settlement.releaseEscrow(trigger.invoice.invoiceId);
                        } else {
                            console.log(`💸 Auto-Paying Invoice #${trigger.invoice.invoiceId} from Allowance`);
                            tx = await settlement.payInvoice(trigger.invoice.invoiceId);
                        }

                        console.log(`🚀 Transaction Sent: ${tx.hash}`);

                        await tx.wait();
                        console.log(`💰 Payment Confirmed!`);

                        // Update DB
                        await prisma.invoice.update({
                            where: { id: trigger.invoice.id },
                            data: {
                                status: 'PAID',
                                paidAt: new Date()
                            }
                        });

                        // Record Transaction
                        await prisma.transaction.create({
                            data: {
                                invoiceId: trigger.invoice.id,
                                txHash: tx.hash,
                                type: trigger.invoice.paymentMode === 'ESCROW' ? 'ESCROW_RELEASE' : 'PAYMENT',
                                status: 'CONFIRMED'
                            }
                        });

                    } catch (txErr: any) {
                        console.error(`💥 Transaction Failed: ${txErr.message}`);
                    } finally {
                        // REMOVE LOCK (Always, even if tx fails)
                        processingQueue.delete(invoiceId);
                    }
                }

            } catch (err: any) {
                console.error(`Error polling ${issueId}:`, err.message);
                // Ensure lock is cleared if logic error occurs inside the loop
                processingQueue.delete(invoiceId);
            }
        }

    } catch (error) {
        console.error('Polling Error:', error);
    }
}
