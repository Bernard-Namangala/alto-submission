import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import invoiceRoutes from './routes/invoiceRoutes';
import authRoutes from './routes/authRoutes';
import integrationRoutes from './routes/integrationRoutes';
import { authenticate } from './middleware/auth';
import userRoutes from './routes/userRoutes';
import aiRoutes from './routes/aiRoutes';
import clientRoutes from './routes/clientRoutes';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Routes
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);

// Public Invoice Access (for Pay Page)
app.get('/api/public/invoices/:id', async (req, res) => {
    try {
        const { invoiceService } = require('./services/invoiceService');
        const invoice = await invoiceService.getInvoice(req.params.id);
        if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
        res.json(invoice);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

app.use('/api/invoices', authenticate, invoiceRoutes);

// GitHub OAuth callback must be public (before authenticate middleware)
import { exchangeCodeForToken, getGitHubUser } from './services/githubService';
app.get('/api/integrations/github/callback', async (req, res) => {
    try {
        const { code } = req.query;

        if (!code) {
            return res.status(400).send('Missing authorization code');
        }

        // Exchange code for access token
        const accessToken = await exchangeCodeForToken(code as string);

        // Get GitHub user info
        const githubUser = await getGitHubUser(accessToken);

        // Redirect to frontend with token
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        res.redirect(`${frontendUrl}/integrations?github=success&token=${accessToken}&login=${githubUser.login}`);

    } catch (error: any) {
        console.error('GitHub OAuth error:', error);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        res.redirect(`${frontendUrl}/integrations?github=error&message=${encodeURIComponent(error.message)}`);
    }
});

app.use('/api/integrations', authenticate, integrationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', authenticate, aiRoutes);
app.use('/api/clients', clientRoutes);

// Public subscription access (for approval page)
import subscriptionRoutes from './routes/subscriptionRoutes';
app.use('/api/subscriptions', subscriptionRoutes);

// Public webhook endpoints (GitHub, etc.)
import webhookRoutes from './routes/webhookRoutes';
app.use('/api/webhooks', webhookRoutes);

import { pollJiraTriggers } from './services/jiraPollingService';
import { processRecurringSubscriptions } from './services/cronService';
import { startBlockchainListener } from './services/blockchainListener';

// Start Blockchain Listener
try {
    startBlockchainListener();
} catch (e) {
    console.error('Failed to start blockchain listener:', e);
}

// Start Polling
// 1. Jira Triggers (Every 60s)
setInterval(() => {
    pollJiraTriggers();
}, 60000);

// 2. Recurring Subscriptions (Every 60s)
setInterval(() => {
    processRecurringSubscriptions();
}, 60000);

// Start server
app.listen(PORT, () => {
    console.log(`✅ Alto backend running on port ${PORT}`);
});
