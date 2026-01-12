import express from 'express';
import { prisma } from '../config/database';
import { verifyWebhookSignature } from '../services/githubService';
import { ethers } from 'ethers';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Load Settlement ABI
const settlementAbiPath = path.join(__dirname, '../abi/Settlement.json');
let settlementAbi: any[] = [];
try {
    const artifact = JSON.parse(fs.readFileSync(settlementAbiPath, 'utf8'));
    settlementAbi = artifact.abi;
} catch (e) {
    console.warn('Settlement ABI not found, webhook settlement will fail');
}

// Store raw body for signature verification
router.use(express.json({
    verify: (req: any, res, buf) => {
        req.rawBody = buf.toString();
    }
}));

/**
 * GitHub Webhook Handler
 * Receives PR events and triggers invoice settlement
 */
router.post('/github', async (req: any, res) => {
    try {
        const signature = req.headers['x-hub-signature-256'] as string;
        const event = req.headers['x-github-event'] as string;
        const deliveryId = req.headers['x-github-delivery'] as string;

        console.log(`📬 GitHub Webhook: ${event} [${deliveryId}]`);

        // Verify webhook signature (skip if rawBody not available - common in dev)
        const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;
        if (webhookSecret && req.rawBody) {
            if (!verifyWebhookSignature(req.rawBody, signature, webhookSecret)) {
                console.error('❌ Invalid webhook signature');
                return res.status(401).json({ error: 'Invalid signature' });
            }
        } else if (webhookSecret && !req.rawBody) {
            console.warn('⚠️ rawBody not available, skipping signature verification');
        }

        // Handle ping event (sent when webhook is first created)
        if (event === 'ping') {
            console.log('🏓 GitHub webhook ping received - webhook verified!');
            return res.json({ message: 'pong' });
        }

        // Only process pull_request events
        if (event !== 'pull_request') {
            return res.json({ message: 'Event ignored' });
        }

        const payload = req.body;
        const action = payload.action;
        const pr = payload.pull_request;
        const repo = payload.repository;

        console.log(`🔀 PR #${pr.number} in ${repo.full_name}: ${action}`);

        // Only process merged PRs
        if (action !== 'closed' || !pr.merged) {
            return res.json({ message: 'Not a merged PR, ignoring' });
        }

        console.log(`✅ PR #${pr.number} merged! Looking for matching triggers...`);

        // Find matching triggers
        const triggers = await prisma.trigger.findMany({
            where: {
                type: 'GITHUB_PR_MERGED',
                platform: 'github',
                repo: repo.full_name,
                prNumber: pr.number
            },
            include: {
                invoice: {
                    include: {
                        payer: true,
                        payee: true
                    }
                }
            }
        });

        if (triggers.length === 0) {
            console.log(`⚠️ No triggers found for PR #${pr.number} in ${repo.full_name}`);
            return res.json({ message: 'No matching triggers' });
        }

        console.log(`🎯 Found ${triggers.length} matching trigger(s)`);

        // Process each trigger
        for (const trigger of triggers) {
            const invoice = trigger.invoice;

            if (invoice.status === 'PAID') {
                console.log(`Invoice ${invoice.id} already paid, skipping`);
                continue;
            }

            console.log(`💰 Processing invoice ${invoice.id} (${invoice.paymentMode})`);

            try {
                // Initialize blockchain connection
                const provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL || process.env.RPC_URL || 'http://127.0.0.1:8545');
                const wallet = new ethers.Wallet(process.env.PRIVATE_KEY!, provider);

                const settlement = new ethers.Contract(
                    process.env.SETTLEMENT_ADDRESS!,
                    settlementAbi,
                    wallet
                );

                // Handle based on payment mode
                if (invoice.paymentMode === 'ESCROW' && invoice.escrowFunded) {
                    // Release escrowed funds
                    console.log(`🔓 Releasing escrow for invoice #${invoice.invoiceId}...`);
                    const tx = await settlement.releaseEscrow(invoice.invoiceId);
                    await tx.wait();
                    console.log(`✅ Escrow released! Tx: ${tx.hash}`);

                    // Update DB
                    await prisma.invoice.update({
                        where: { id: invoice.id },
                        data: { status: 'PAID', paidAt: new Date() }
                    });

                } else if (invoice.paymentMode === 'ALLOWANCE') {
                    // Auto-pay via allowance
                    console.log(`💳 Settling via allowance for invoice #${invoice.invoiceId}...`);
                    const tx = await settlement.settleViaAllowance(invoice.invoiceId);
                    await tx.wait();
                    console.log(`✅ Paid via allowance! Tx: ${tx.hash}`);

                    // Update DB
                    await prisma.invoice.update({
                        where: { id: invoice.id },
                        data: { status: 'PAID', paidAt: new Date() }
                    });

                } else {
                    console.log(`⚠️ Invoice ${invoice.id} is PayNow mode - requires manual payment`);
                    // Could send notification here
                }

            } catch (blockchainError: any) {
                console.error(`❌ Blockchain error for invoice ${invoice.id}:`, blockchainError.message);
            }
        }

        res.json({ message: 'Webhook processed', triggersFound: triggers.length });

    } catch (error: any) {
        console.error('GitHub webhook error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * Test endpoint to simulate a PR merge webhook
 * For development only
 */
router.post('/github/test', async (req, res) => {
    try {
        const { repo, prNumber } = req.body;

        if (!repo || !prNumber) {
            return res.status(400).json({ error: 'repo and prNumber required' });
        }

        console.log(`🧪 Simulating PR merge: ${repo} #${prNumber}`);

        // Find matching triggers
        const triggers = await prisma.trigger.findMany({
            where: {
                type: 'GITHUB_PR_MERGED',
                platform: 'github',
                repo,
                prNumber: parseInt(prNumber)
            },
            include: {
                invoice: true
            }
        });

        if (triggers.length === 0) {
            return res.json({
                success: false,
                message: `No triggers found for ${repo} #${prNumber}`
            });
        }

        res.json({
            success: true,
            message: `Found ${triggers.length} trigger(s)`,
            triggers: triggers.map(t => ({
                id: t.id,
                invoiceId: t.invoiceId,
                invoiceStatus: t.invoice.status
            }))
        });

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
