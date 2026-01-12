import { Router } from 'express';
import { invoiceService } from '../services/invoiceService';

const router = Router();

// Create invoice (from frontend mint)
router.post('/', async (req, res) => {
    try {
        const {
            payer,
            amount,
            dueDate,
            paymentMode,
            invoiceId,
            txHash,
            trigger,
            token,
            description,
        } = req.body;

        const invoice = await invoiceService.createInvoice({
            payerAddress: payer,
            payeeId: (req as any).user?.userId,
            amount,
            dueDate: new Date(dueDate),
            invoiceId,
            txHash,
            trigger,
            paymentMode,
            token,
            description
        });

        res.json(invoice);
    } catch (error: any) {
        console.error('Create invoice error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Create subscription
router.post('/subscriptions', async (req, res) => {
    try {
        const {
            payer,
            amount,
            token,
            frequency,
            startDate
        } = req.body;

        console.log('📅 Creating Subscription:', { payer, amount, frequency, startDate });

        const subscription = await invoiceService.createSubscription({
            payerAddress: payer,
            payeeId: (req as any).user?.userId,
            token: token || 'ETH', // Default to ETH if not specified
            amount,
            frequency,
            startDate
        });

        console.log('✅ Subscription Created:', subscription.id);
        res.json(subscription);
    } catch (error: any) {
        console.error('Create subscription error:', error);
        res.status(500).json({ error: error.message });
    }
});
// List invoices
router.get('/list', async (req, res) => {
    try {
        const { role } = req.query;
        const userId = (req.query.userId as string) || (req as any).user?.userId;

        if (!userId || !role) {
            return res.status(400).json({ error: 'userId (or auth) and role required' });
        }

        const invoices = await invoiceService.listInvoices(
            userId as string,
            role as 'payer' | 'payee'
        );

        res.json(invoices);
    } catch (error: any) {
        console.error('List invoices error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get invoice detail
router.get('/:id', async (req, res) => {
    try {
        const invoice = await invoiceService.getInvoice(req.params.id);

        if (!invoice) {
            return res.status(404).json({ error: 'Invoice not found' });
        }

        res.json(invoice);
    } catch (error: any) {
        console.error('Get invoice error:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
