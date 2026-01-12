import express from 'express';
import { prisma } from '../config/database';
import { authenticate } from '../middleware/auth';

const router = express.Router();

// List Clients
router.get('/', authenticate, async (req: any, res) => {
    try {
        const clients = await prisma.client.findMany({
            where: { ownerId: req.user.userId },
            orderBy: { createdAt: 'desc' }
        });
        res.json(clients);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Create Client
router.post('/', authenticate, async (req: any, res) => {
    try {
        const { name, email, company, walletAddress } = req.body;

        const client = await prisma.client.create({
            data: {
                name,
                email,
                company,
                walletAddress,
                owner: {
                    connect: { id: req.user.userId }
                }
            }
        });
        res.status(201).json(client);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Update Client
router.put('/:id', authenticate, async (req: any, res) => {
    try {
        const { id } = req.params;
        const { name, email, company, walletAddress } = req.body;

        const client = await prisma.client.update({
            where: { id, ownerId: req.user.userId }, // Ensure ownership
            data: { name, email, company, walletAddress }
        });
        res.json(client);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Delete Client
router.delete('/:id', authenticate, async (req: any, res) => {
    try {
        const { id } = req.params;
        await prisma.client.delete({
            where: { id, ownerId: req.user.userId }
        });
        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

export default router;
