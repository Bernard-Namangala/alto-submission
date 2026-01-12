/**
 * API Configuration
 * Centralized configuration for backend API URLs
 */

// Base API URL from environment variable
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Helper to build full API URLs
export const apiUrl = (path: string) => {
    // Remove leading slash if present to avoid double slashes
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    // Remove /api prefix if the base URL already includes it
    const pathWithoutApi = cleanPath.startsWith('api/') ? cleanPath.slice(4) : cleanPath;
    return `${API_BASE_URL}/${pathWithoutApi}`;
};

// Common API endpoints
export const API_ENDPOINTS = {
    // Auth
    AUTH_ME: apiUrl('auth/me'),

    // Users
    USERS_CHECK: (wallet: string) => apiUrl(`users/check?wallet=${wallet}`),
    USERS_LINK_WALLET: apiUrl('users/link-wallet'),
    USERS_UNLINK_WALLET: apiUrl('users/unlink-wallet'),

    // Invoices
    INVOICES: apiUrl('invoices'),
    INVOICES_LIST: (role: string) => apiUrl(`invoices/list?role=${role}`),
    INVOICES_BY_ID: (id: string) => apiUrl(`invoices/${id}`),
    INVOICES_SUBSCRIPTIONS: apiUrl('invoices/subscriptions'),
    PUBLIC_INVOICES: (id: string) => apiUrl(`public/invoices/${id}`),

    // AI
    AI_PARSE: apiUrl('ai/parse'),

    // Clients
    CLIENTS: apiUrl('clients'),

    // Integrations
    INTEGRATIONS: apiUrl('integrations'),
    INTEGRATIONS_PUBLIC: (wallet: string) => apiUrl(`integrations/public?wallet=${wallet}`),

    // GitHub
    GITHUB_AUTH: apiUrl('integrations/github/auth'),
    GITHUB_CONNECT: apiUrl('integrations/github'),
    GITHUB_REPOS: apiUrl('integrations/github/repos'),
    GITHUB_REPOS_PUBLIC: (wallet: string) => apiUrl(`integrations/github/repos/public?wallet=${wallet}`),
    GITHUB_REPO_WEBHOOK: (owner: string, repo: string) => apiUrl(`integrations/github/repos/${owner}/${repo}/webhook`),
    GITHUB_REPO_PULLS_PUBLIC: (owner: string, repo: string, wallet: string) =>
        apiUrl(`integrations/github/repos/${owner}/${repo}/pulls/public?wallet=${wallet}`),

    // Jira
    JIRA_CONNECT: apiUrl('integrations/jira'),
    JIRA_TEST: apiUrl('integrations/jira/test'),

    // Subscriptions
    SUBSCRIPTIONS: apiUrl('subscriptions'),
    SUBSCRIPTIONS_BY_ROLE: (role: string) => apiUrl(`subscriptions?role=${role}`),
    SUBSCRIPTIONS_BY_ID: (id: string) => apiUrl(`subscriptions/${id}`),
    SUBSCRIPTIONS_APPROVE: (id: string) => apiUrl(`subscriptions/${id}/approve`),
    SUBSCRIPTIONS_CANCEL: (id: string) => apiUrl(`subscriptions/${id}/cancel`),
};
