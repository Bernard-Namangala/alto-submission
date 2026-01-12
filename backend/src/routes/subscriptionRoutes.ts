import express from 'express';
import { prisma } from '../config/database';
import { authenticate } from '../middleware/auth';

const router = express.Router();

// Get subscription by ID (public for client approval)
router.get('/:id', async (req, res) => {
    try {
        const subscription = await prisma.subscription.findUnique({
            where: { id: req.params.id },
            include: {
                payee: {
                    select: { name: true, walletAddress: true }
                }
            }
        });

        if (!subscription) {
            return res.status(404).json({ error: 'Subscription not found' });
        }

        res.json(subscription);
    } catch (error: any) {
        console.error('Get subscription error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Mark subscription as approved (called when client approves allowance)
router.post('/:id/approve', async (req, res) => {
    try {
        const subscription = await prisma.subscription.update({
            where: { id: req.params.id },
            data: { isApproved: true }
        });

        console.log(`✅ Subscription ${subscription.id} approved by client`);
        res.json({ success: true, subscription });
    } catch (error: any) {
        console.error('Approve subscription error:', error);
        res.status(500).json({ error: error.message });
    }
});

// List subscriptions for the logged-in user (as payee/freelancer)
router.get('/', authenticate, async (req, res) => {
    try {
        const userId = (req as any).user?.userId;
        const role = req.query.role as string || 'payee';

        let subscriptions;
        if (role === 'payee') {
            // Freelancer viewing subscriptions they created
            subscriptions = await prisma.subscription.findMany({
                where: { payeeId: userId },
                orderBy: { createdAt: 'desc' }
            });
        } else {
            // Client viewing subscriptions they're paying for
            const user = await prisma.user.findUnique({ where: { id: userId } });
            if (!user?.walletAddress) {
                return res.json([]);
            }
            subscriptions = await prisma.subscription.findMany({
                where: { payerAddr: user.walletAddress },
                include: {
                    payee: { select: { name: true, walletAddress: true } }
                },
                orderBy: { createdAt: 'desc' }
            });
        }

        res.json(subscriptions);
    } catch (error: any) {
        console.error('List subscriptions error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Cancel subscription
router.post('/:id/cancel', authenticate, async (req, res) => {
    try {
        const subscription = await prisma.subscription.update({
            where: { id: req.params.id },
            data: { isActive: false }
        });

        console.log(`🛑 Subscription ${subscription.id} cancelled`);
        res.json({ success: true, subscription });
    } catch (error: any) {
        console.error('Cancel subscription error:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
