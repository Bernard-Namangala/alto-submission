import { prisma } from '../config/database';

interface JiraCredentials {
    domain: string;
    email: string;
    apiToken: string;
}

export async function verifyAndConnectJira(userId: string, credentials: JiraCredentials) {
    const { domain, email, apiToken } = credentials;

    // Clean domain (remove https:// or trailing slashes)
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const baseUrl = `https://${cleanDomain}`;

    // Create Basic Auth Header
    const authHeader = `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`;

    try {
        // 1. Verify credentials by fetching current user
        const response = await fetch(`${baseUrl}/rest/api/3/myself`, {
            headers: {
                'Authorization': authHeader,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            console.error('Jira verification failed:', await response.text());
            throw new Error('Failed to verify Jira credentials. Please check your domain, email, and API token.');
        }

        const jiraUser = await response.json() as any; // Cast to any or define interface

        // 2. Save Integration
        // Check if exists first
        const existing = await prisma.integration.findUnique({
            where: {
                userId_platform: {
                    userId,
                    platform: 'jira'
                }
            }
        });

        const data = {
            userId,
            platform: 'jira',
            accessToken: apiToken, // Storing raw for MVP
            metadata: {
                domain: cleanDomain,
                email,
                jiraAccountId: jiraUser.accountId,
                displayName: jiraUser.displayName,
                avatarUrl: jiraUser.avatarUrls?.['48x48']
            }
        };

        if (existing) {
            await prisma.integration.update({
                where: { id: existing.id },
                data
            });
        } else {
            await prisma.integration.create({
                data
            });
        }

        return { success: true, user: jiraUser };

    } catch (error: any) {
        throw new Error(error.message || 'Failed to connect to Jira');
    }
}
