import { API_BASE_URL } from './api-config';

export async function getNonce(): Promise<string> {
    const res = await fetch(`${API_BASE_URL}/auth/nonce`);
    const data = await res.json();
    return data.nonce;
}

export async function register(email: string, password: string, name?: string) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Registration failed');
    }

    return res.json();
}

export async function loginWithEmail(email: string, password: string) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Login failed');
    }

    return res.json();
}

export async function loginWithSignature(message: string, signature: string) {
    const res = await fetch(`${API_BASE_URL}/auth/wallet/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, signature }),
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Login failed');
    }

    return res.json();
}

export function saveAuthToken(token: string) {
    localStorage.setItem('alto_auth_token', token);
}

export function getAuthToken(): string | null {
    return localStorage.getItem('alto_auth_token');
}

export function clearAuthToken() {
    localStorage.removeItem('alto_auth_token');
}
