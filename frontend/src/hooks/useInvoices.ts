import { useState, useEffect, useCallback } from 'react';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';

export function useInvoices(role: 'payee' | 'payer' = 'payee') {
    const [invoices, setInvoices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchInvoices = useCallback(async () => {
        try {
            setLoading(true);
            const token = getAuthToken();
            if (!token) {
                setLoading(false);
                return;
            }

            const res = await fetch(API_ENDPOINTS.INVOICES_LIST(role), {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!res.ok) {
                throw new Error('Failed to fetch invoices');
            }

            const data = await res.json();
            setInvoices(data);
            setError(null);
        } catch (err: any) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [role]);

    useEffect(() => {
        fetchInvoices();
    }, [fetchInvoices]);

    return { invoices, loading, error, refresh: fetchInvoices };
}
