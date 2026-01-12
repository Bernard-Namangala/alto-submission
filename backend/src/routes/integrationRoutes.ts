import express from 'express';
import { verifyAndConnectJira } from '../services/integrationService';
import { prisma } from '../config/database';

const router = express.Router();

// Shared handler for GET / and GET /:scope
const getIntegrationsHandler = async (req: any, res: any) => {
    try {
        let userId: string | undefined;

        // 1. Check for Public Wallet Lookup (For Payer check)
        if (req.params.scope === 'public' && req.query.wallet) {
            const user = await prisma.user.findUnique({
                where: { walletAddress: req.query.wallet as string }
            });
            if (!user) return res.json([]); // No user = no integrations
            userId = user.id;
        }
        // 2. Private User Lookup (My Integrations)
        else if ((!req.params.scope || req.params.scope === 'list') && req.user) {
            userId = req.user.userId;
        } else {
            // Fallback for scope routing issues, or invalid request
            if (req.query.wallet) {
                // handle case where scope is omitted but wallet is passed?
                // No, let's be strict. /public?wallet=...
                return res.status(400).json({ error: 'Use /public?wallet=ADDRESS' });
            }
            // Allow pass-through if it's just / (my integrations)
            if (!req.params.scope) userId = req.user?.userId;
        }

        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized or User Not Found' });
        }

        const integrations = await prisma.integration.findMany({
            where: { userId }
        });

        // Don't send sensitive tokens back
        const sanitized = integrations.map(i => ({
            id: i.id,
            platform: i.platform,
            connected: true,
            createdAt: i.createdAt
        }));

        res.json(sanitized);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch integrations' });
    }
};

// Register routes separately to avoid path-to-regexp issues with optional params
router.get('/', getIntegrationsHandler);
router.get('/:scope', getIntegrationsHandler);

// Connect Jira
router.post('/jira', async (req: any, res) => {
    try {
        const userId = req.user.userId;
        const { domain, email, apiToken } = req.body;

        if (!domain || !email || !apiToken) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const result = await verifyAndConnectJira(userId, { domain, email, apiToken });
        res.json(result);
    } catch (error: any) {
        res.status(400).json({ error: error.message });
    }
});

// Test Trigger Route
router.post('/jira/test', async (req: any, res) => {
    try {
        const userId = req.user.userId;
        const { issueId, targetStatus } = req.body;

        // Create Dummy Invoice + Trigger
        const invoice = await prisma.invoice.create({
            data: {
                amount: '100',
                token: '0x000',
                payerId: userId,
                payeeId: userId, // Self-pay for test
                dueDate: new Date(),
                lateFeeRate: 0,
                status: 'UNPAID',
                paymentMode: 'ESCROW',
                // Create triggers
                trigger: {
                    create: {
                        type: 'JIRA_ISSUE_RESOLVED',
                        platform: 'jira',
                        itemId: issueId,
                        targetStatus: targetStatus || 'Done'
                    }
                }
            }
        });

        res.json({ success: true, message: 'Monitoring started', invoiceId: invoice.id });
    } catch (err: any) {
        console.error(err);
        res.status(400).json({ error: err.message });
    }
});

// ========== GitHub Integration ==========
import {
    exchangeCodeForToken,
    getGitHubUser,
    listUserRepos,
    listRepoPRs,
    createRepoWebhook
} from '../services/githubService';

// Start GitHub OAuth flow
router.get('/github/auth', (req: any, res) => {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const redirectUri = `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/integrations/github/callback`;
    const scope = 'repo';

    const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scope}`;

    res.json({ authUrl });
});

// GitHub OAuth callback
router.get('/github/callback', async (req: any, res) => {
    try {
        const { code, state } = req.query;

        if (!code) {
            return res.status(400).send('Missing authorization code');
        }

        // Exchange code for access token
        const accessToken = await exchangeCodeForToken(code as string);

        // Get GitHub user info
        const githubUser = await getGitHubUser(accessToken);

        // For now, redirect to frontend with success
        // The frontend will then call POST /github/connect to save the token
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        res.redirect(`${frontendUrl}/integrations?github=success&token=${accessToken}&login=${githubUser.login}`);

    } catch (error: any) {
        console.error('GitHub OAuth error:', error);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        res.redirect(`${frontendUrl}/integrations?github=error&message=${encodeURIComponent(error.message)}`);
    }
});

// Connect GitHub (save token after OAuth)
router.post('/github', async (req: any, res) => {
    try {
        const userId = req.user.userId;
        const { accessToken, githubUsername } = req.body;

        if (!accessToken) {
            return res.status(400).json({ error: 'Missing access token' });
        }

        // Verify token by fetching user
        const githubUser = await getGitHubUser(accessToken);

        // Save or update integration
        const integration = await prisma.integration.upsert({
            where: {
                userId_platform: { userId, platform: 'github' }
            },
            update: {
                accessToken,
                metadata: { username: githubUser.login, id: githubUser.id }
            },
            create: {
                userId,
                platform: 'github',
                accessToken,
                metadata: { username: githubUser.login, id: githubUser.id }
            }
        });

        console.log(`✅ GitHub connected for user ${userId} (${githubUser.login})`);

        res.json({
            success: true,
            username: githubUser.login
        });

    } catch (error: any) {
        console.error('GitHub connect error:', error);
        res.status(400).json({ error: error.message });
    }
});

// Get user's repos
router.get('/github/repos', async (req: any, res) => {
    try {
        const userId = req.user.userId;

        const integration = await prisma.integration.findUnique({
            where: { userId_platform: { userId, platform: 'github' } }
        });

        if (!integration) {
            return res.status(404).json({ error: 'GitHub not connected' });
        }

        const repos = await listUserRepos(integration.accessToken);

        res.json(repos.map(r => ({
            id: r.id,
            name: r.name,
            fullName: r.full_name,
            private: r.private,
            url: r.html_url
        })));

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Get repos for a specific client (by wallet address) - for freelancers creating invoices
router.get('/github/repos/public', async (req: any, res) => {
    try {
        const { wallet } = req.query;

        if (!wallet) {
            return res.status(400).json({ error: 'wallet query parameter required' });
        }

        // Find user by wallet
        const user = await prisma.user.findUnique({
            where: { walletAddress: wallet as string }
        });

        if (!user) {
            return res.json([]); // No user = no repos
        }

        // Get their GitHub integration
        const integration = await prisma.integration.findUnique({
            where: { userId_platform: { userId: user.id, platform: 'github' } }
        });

        if (!integration) {
            return res.json([]); // No GitHub = no repos
        }

        const repos = await listUserRepos(integration.accessToken);

        res.json(repos.map(r => ({
            id: r.id,
            name: r.name,
            fullName: r.full_name,
            private: r.private,
            url: r.html_url
        })));

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Get PRs for a repo
router.get('/github/repos/:owner/:repo/pulls', async (req: any, res) => {
    try {
        const userId = req.user.userId;
        const { owner, repo } = req.params;

        const integration = await prisma.integration.findUnique({
            where: { userId_platform: { userId, platform: 'github' } }
        });

        if (!integration) {
            return res.status(404).json({ error: 'GitHub not connected' });
        }

        const prs = await listRepoPRs(integration.accessToken, `${owner}/${repo}`);

        res.json(prs.map(pr => ({
            number: pr.number,
            title: pr.title,
            state: pr.state,
            url: pr.html_url,
            author: pr.user.login
        })));

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Get PRs for a repo using client's wallet (for freelancers creating invoices)
router.get('/github/repos/:owner/:repo/pulls/public', async (req: any, res) => {
    try {
        const { owner, repo } = req.params;
        const { wallet } = req.query;

        if (!wallet) {
            return res.status(400).json({ error: 'wallet query parameter required' });
        }

        // Find user by wallet
        const user = await prisma.user.findUnique({
            where: { walletAddress: wallet as string }
        });

        if (!user) {
            return res.json([]);
        }

        const integration = await prisma.integration.findUnique({
            where: { userId_platform: { userId: user.id, platform: 'github' } }
        });

        if (!integration) {
            return res.json([]);
        }

        const prs = await listRepoPRs(integration.accessToken, `${owner}/${repo}`);

        res.json(prs.map(pr => ({
            number: pr.number,
            title: pr.title,
            state: pr.state,
            url: pr.html_url,
            author: pr.user.login
        })));

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Register webhook on a repo
router.post('/github/repos/:owner/:repo/webhook', async (req: any, res) => {
    try {
        const userId = req.user.userId;
        const { owner, repo } = req.params;

        const integration = await prisma.integration.findUnique({
            where: { userId_platform: { userId, platform: 'github' } }
        });

        if (!integration) {
            return res.status(404).json({ error: 'GitHub not connected' });
        }

        const webhookUrl = `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/webhooks/github`;
        const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET || 'alto_webhook_secret';

        const hook = await createRepoWebhook(
            integration.accessToken,
            `${owner}/${repo}`,
            webhookUrl,
            webhookSecret
        );

        console.log(`🪝 Webhook registered on ${owner}/${repo}`);

        res.json({
            success: true,
            hookId: hook.id,
            message: `Webhook registered on ${owner}/${repo}`
        });

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
