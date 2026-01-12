
import express from 'express';
import { parseInvoicePrompt } from '../services/aiService';

const router = express.Router();

router.post('/parse', async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) return res.status(400).json({ error: 'Prompt required' });

        const result = await parseInvoicePrompt(prompt);

        if (!result) {
            return res.status(400).json({ error: 'Could not parse invoice details.' });
        }

        res.json(result);
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

export default router;
