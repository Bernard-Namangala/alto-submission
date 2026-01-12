import express from 'express';
import { prisma } from '../config/database';

const router = express.Router();

// Check if user exists (Public)
router.get('/check', async (req, res) => {
    try {
        const { wallet } = req.query;
        if (!wallet || typeof wallet !== 'string') {
            return res.status(400).json({ error: 'Wallet address required' });
        }

        const user = await prisma.user.findUnique({
            where: { walletAddress: wallet }
        });

        if (user) {
            return res.json({
                exists: true,
                name: user.name,
                // Don't send other info
            });
        } else {
            return res.json({ exists: false });
        }
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

import { authenticate } from '../middleware/auth';

// ... (existing code)

import { ethers } from 'ethers';

// ... (existing code)

// Link Wallet to Account (Protected)
router.post('/link-wallet', authenticate, async (req: any, res) => {
    try {
        const userId = req.user.userId;
        const { walletAddress, signature } = req.body;

        if (!walletAddress || !signature) {
            return res.status(400).json({ error: 'Wallet address and signature required' });
        }

        // 1. Verify Signature
        // Message must match exactly what frontend signs
        const message = `Link wallet ${walletAddress} to Alto account ${userId}`;

        const recoveredAddress = ethers.verifyMessage(message, signature);

        if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
            return res.status(400).json({ error: 'Invalid signature. You must sign the linking message.' });
        }

        // 2. Check if wallet is already taken by ANOTHER user
        const existing = await prisma.user.findUnique({
            where: { walletAddress }
        });

        if (existing && existing.id !== userId) {
            return res.status(400).json({ error: 'Wallet address already linked to another account.' });
        }

        // 3. Link to current user
        await prisma.user.update({
            where: { id: userId },
            data: { walletAddress }
        });

        res.json({ success: true, message: 'Wallet linked successfully' });
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

// Unlink Wallet (Protected)
router.post('/unlink-wallet', authenticate, async (req: any, res) => {
    try {
        const userId = req.user.userId;

        await prisma.user.update({
            where: { id: userId },
            data: { walletAddress: null }
        });

        res.json({ success: true, message: 'Wallet unlinked successfully' });
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

export default router;
