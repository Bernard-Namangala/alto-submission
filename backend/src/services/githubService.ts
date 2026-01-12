import crypto from 'crypto';

const GITHUB_API_BASE = 'https://api.github.com';

interface GitHubTokenResponse {
    access_token?: string;
    error?: string;
    error_description?: string;
}

interface GitHubUser {
    login: string;
    id: number;
}

interface GitHubRepo {
    id: number;
    name: string;
    full_name: string;
    private: boolean;
    html_url: string;
}

interface GitHubPR {
    number: number;
    title: string;
    state: string;
    html_url: string;
    user: { login: string };
}

interface GitHubWebhook {
    id: number;
    active: boolean;
}

interface GitHubError {
    message?: string;
    errors?: Array<{ message: string }>;
}

/**
 * Verify GitHub webhook signature
 * @see https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
 */
export function verifyWebhookSignature(
    payload: string,
    signature: string | undefined,
    secret: string
): boolean {
    if (!signature) return false;

    const expected = 'sha256=' + crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('hex');

    try {
        return crypto.timingSafeEqual(
            Buffer.from(signature),
            Buffer.from(expected)
        );
    } catch {
        return false;
    }
}

/**
 * Exchange OAuth code for access token
 */
export async function exchangeCodeForToken(code: string): Promise<string> {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error('GitHub OAuth credentials not configured');
    }

    const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            client_id: clientId,
            client_secret: clientSecret,
            code
        })
    });

    const data = await response.json() as GitHubTokenResponse;

    if (data.error) {
        throw new Error(data.error_description || data.error);
    }

    if (!data.access_token) {
        throw new Error('No access token received');
    }

    return data.access_token;
}

/**
 * Get authenticated user info
 */
export async function getGitHubUser(accessToken: string): Promise<GitHubUser> {
    const response = await fetch(`${GITHUB_API_BASE}/user`, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28'
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch GitHub user');
    }

    return await response.json() as GitHubUser;
}

/**
 * List user's repositories
 */
export async function listUserRepos(accessToken: string): Promise<GitHubRepo[]> {
    const response = await fetch(`${GITHUB_API_BASE}/user/repos?sort=updated&per_page=50`, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28'
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch repositories');
    }

    return await response.json() as GitHubRepo[];
}

/**
 * List open PRs for a repository
 */
export async function listRepoPRs(accessToken: string, repoFullName: string): Promise<GitHubPR[]> {
    const response = await fetch(`${GITHUB_API_BASE}/repos/${repoFullName}/pulls?state=open&per_page=30`, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28'
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch pull requests');
    }

    return await response.json() as GitHubPR[];
}

/**
 * Create webhook on a repository
 */
export async function createRepoWebhook(
    accessToken: string,
    repoFullName: string,
    webhookUrl: string,
    webhookSecret: string
): Promise<GitHubWebhook> {
    const response = await fetch(`${GITHUB_API_BASE}/repos/${repoFullName}/hooks`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'X-GitHub-Api-Version': '2022-11-28'
        },
        body: JSON.stringify({
            name: 'web',
            active: true,
            events: ['pull_request'],
            config: {
                url: webhookUrl,
                content_type: 'json',
                secret: webhookSecret,
                insecure_ssl: '0'
            }
        })
    });

    if (!response.ok) {
        const error = await response.json() as GitHubError;
        // If hook already exists, that's okay
        if (error.errors?.[0]?.message?.includes('already exists')) {
            console.log(`Webhook already exists on ${repoFullName}`);
            return { id: 0, active: true };
        }
        throw new Error(error.message || 'Failed to create webhook');
    }

    return await response.json() as GitHubWebhook;
}

/**
 * Delete webhook from a repository
 */
export async function deleteRepoWebhook(
    accessToken: string,
    repoFullName: string,
    hookId: number
): Promise<void> {
    await fetch(`${GITHUB_API_BASE}/repos/${repoFullName}/hooks/${hookId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28'
        }
    });
}
