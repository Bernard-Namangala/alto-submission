'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency, getRelativeTime, formatDate, formatWeiToUsd } from '@/lib/utils';
import {
  SearchNormal1,
  FilterSearch,
  Add,
  DocumentText1,
  MoneyRecive,
  MoneySend
} from 'iconsax-reactjs';
import Link from 'next/link';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const statusTabs = ['All', 'Open', 'Paid', 'Overdue'] as const;

export default function InvoicesPage() {
  const [roleTab, setRoleTab] = useState<'sent' | 'received'>('sent');
  const [statusTab, setStatusTab] = useState<typeof statusTabs[number]>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sentInvoices, setSentInvoices] = useState<any[]>([]);
  const [receivedInvoices, setReceivedInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      // Fetch invoices I sent (as payee/freelancer)
      const sentRes = await fetch(API_ENDPOINTS.INVOICES_LIST('payee'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (sentRes.ok) {
        setSentInvoices(await sentRes.json());
      }

      // Fetch invoices I received (as payer/client)
      const receivedRes = await fetch(API_ENDPOINTS.INVOICES_LIST('payer'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (receivedRes.ok) {
        setReceivedInvoices(await receivedRes.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const currentInvoices = roleTab === 'sent' ? sentInvoices : receivedInvoices;

  const filteredInvoices = currentInvoices.filter((invoice) => {
    // Status filter
    if (statusTab !== 'All') {
      if (statusTab === 'Open' && invoice.status !== 'UNPAID') return false;
      if (statusTab === 'Paid' && invoice.status !== 'PAID') return false;
      if (statusTab === 'Overdue' && !(invoice.status === 'UNPAID' && new Date(invoice.dueDate) < new Date())) return false;
    }

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const invNum = (invoice.invoiceId || invoice.id).toString().toLowerCase();
      const otherParty = roleTab === 'sent'
        ? (invoice.payer?.name || '').toLowerCase()
        : (invoice.payee?.name || '').toLowerCase();
      return invNum.includes(q) || otherParty.includes(q);
    }
    return true;
  });

  const pendingReceivedCount = receivedInvoices.filter(i => i.status === 'UNPAID').length;

  if (!isClient) return null;

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[var(--bg-primary)]">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-8 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
      <Sidebar />

      <main className="flex-1 lg:ml-64 p-8 lg:p-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <BlurReveal>
            <h1 className="text-3xl lg:text-4xl font-bold text-[var(--color-heading)] tracking-tight">Invoices</h1>
            <p className="text-[var(--color-text)] mt-2 text-lg">Manage, track, and create invoices.</p>
          </BlurReveal>

          <ScaleIn delay={0.2}>
            <Link href="/invoices/create">
              <button className="btn-primary flex items-center gap-2 px-6 py-3 shadow-lg shadow-indigo-500/20">
                <span>Create New</span>
              </button>
            </Link>
          </ScaleIn>
        </div>

        {/* Role Tabs */}
        <BlurReveal delay={0.1} className="flex gap-3 mb-8">
          <button
            onClick={() => setRoleTab('sent')}
            className={cn(
              "flex items-center gap-3 px-6 py-4 rounded-2xl font-bold text-sm transition-all border",
              roleTab === 'sent'
                ? "bg-white text-gray-900 border-gray-200 shadow-sm"
                : "bg-transparent text-gray-400 border-transparent hover:bg-white/50 hover:text-gray-600"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
              roleTab === 'sent' ? "bg-blue-50 text-blue-600" : "bg-gray-100 text-gray-400"
            )}>
              <MoneySend size={20} variant="Bold" />
            </div>
            <div className="text-left">
              <p className="font-bold text-sm">Sent</p>
              <p className="text-xs text-gray-400 font-medium">{sentInvoices.length} invoices</p>
            </div>
          </button>
          <button
            onClick={() => setRoleTab('received')}
            className={cn(
              "flex items-center gap-3 px-6 py-4 rounded-2xl font-bold text-sm transition-all border",
              roleTab === 'received'
                ? "bg-white text-gray-900 border-gray-200 shadow-sm"
                : "bg-transparent text-gray-400 border-transparent hover:bg-white/50 hover:text-gray-600"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all relative",
              roleTab === 'received' ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-400"
            )}>
              <MoneyRecive size={20} variant="Bold" />
              {pendingReceivedCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
                  {pendingReceivedCount}
                </span>
              )}
            </div>
            <div className="text-left">
              <p className="font-bold text-sm">Received</p>
              <p className="text-xs text-gray-400 font-medium">{receivedInvoices.length} invoices</p>
            </div>
          </button>
        </BlurReveal>

        <BlurReveal delay={0.2} className="willow-card p-6 border border-gray-100 shadow-sm bg-white">
          {/* Controls Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            {/* Status Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
              {statusTabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setStatusTab(tab)}
                  className={cn(
                    "px-4 py-2 rounded-lg font-bold text-sm transition-all whitespace-nowrap",
                    statusTab === tab
                      ? "bg-[var(--color-primary)] text-white shadow-md shadow-indigo-500/20"
                      : "text-gray-400 hover:bg-gray-50 hover:text-gray-600"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Search and filters */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <SearchNormal1 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search invoices..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-700 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                />
              </div>
              <button className="p-2.5 bg-white border border-gray-200 rounded-xl text-gray-500 hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all">
                <FilterSearch size={20} />
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full">
              <thead>
                <tr className="text-left border-b border-gray-100">
                  <th className="px-4 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Due Date</th>
                  <th className="px-4 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {roleTab === 'sent' ? 'Client' : 'From'}
                  </th>
                  <th className="px-4 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Invoice ID</th>
                  <th className="px-4 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Method</th>
                  <th className="px-4 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Amount</th>
                  {roleTab === 'received' && (
                    <th className="px-4 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredInvoices.map((invoice, index) => {
                  const otherParty = roleTab === 'sent' ? invoice.payer : invoice.payee;
                  return (
                    <tr key={invoice.id} className="hover:bg-gray-50/80 transition-colors group">
                      <td className="px-4 py-5">
                        <div>
                          <div className="font-medium text-gray-900">{formatDate(invoice.dueDate)}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{getRelativeTime(invoice.dueDate)}</div>
                        </div>
                      </td>
                      <td className="px-4 py-5">
                        <Badge status={invoice.status} />
                      </td>
                      <td className="px-4 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-xs ring-2 ring-white">
                            {(otherParty?.name?.[0] || 'U')}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-gray-700">{otherParty?.name || 'Unknown'}</div>
                            <div className="text-xs text-gray-400 font-mono">{otherParty?.walletAddress?.slice(0, 6)}...{otherParty?.walletAddress?.slice(-4)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-5">
                        <Link href={`/invoices/${invoice.id}`} className="text-sm font-bold text-[var(--color-primary)] hover:underline flex items-center gap-1">
                          <DocumentText1 size={16} variant="Bulk" className="opacity-70" />
                          #{invoice.invoiceId || invoice.id.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="px-4 py-5">
                        <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                          {invoice.paymentMode === 'ESCROW' && (invoice.escrowFunded || invoice.status === 'PAID') && '🔒 '}
                          {invoice.paymentMode}
                        </span>
                      </td>
                      <td className="px-4 py-5 text-right">
                        <span className="text-base font-bold text-gray-900">${formatCurrency(formatWeiToUsd(invoice.amount), '')}</span>
                      </td>
                      {roleTab === 'received' && (
                        <td className="px-4 py-5 text-right">
                          {invoice.status === 'UNPAID' && (
                            <Link href={`/pay/${invoice.id}`}>
                              <button className="bg-[var(--color-primary)] text-white px-4 py-2 rounded-lg text-sm font-bold shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition-colors">
                                Pay Now
                              </button>
                            </Link>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredInvoices.length === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
                {roleTab === 'sent' ? <MoneySend size={32} className="text-gray-300" variant="Bold" /> : <MoneyRecive size={32} className="text-gray-300" variant="Bold" />}
              </div>
              <p className="text-gray-400 font-medium">
                {roleTab === 'sent' ? 'No invoices sent yet.' : 'No invoices received yet.'}
              </p>
            </div>
          )}
        </BlurReveal>
      </main>
    </div>
  );
}
