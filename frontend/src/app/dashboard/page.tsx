'use client';

import { Sidebar } from '@/components/layout/Sidebar';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency, getRelativeTime, formatDate, formatWeiToUsd } from '@/lib/utils';
import {
  MoneyRecive,
  MoneySend,
  Wallet3,
  Timer1,
  ArrowRight2,
  Add,
  Element3
} from 'iconsax-reactjs';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useInvoices } from '@/hooks/useInvoices';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { invoices, loading } = useInvoices();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const token = localStorage.getItem('alto_auth_token');
    if (!token) {
      router.push('/auth');
    }
  }, [router]);

  const stats = useMemo(() => {
    let totalOutstanding = 0;
    let overdueAmount = 0;
    let paidThisMonth = 0;

    // Counts
    let open = 0;
    let overdue = 0;
    let paid = 0;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    invoices.forEach(inv => {
      const amt = formatWeiToUsd(inv.amount || '0');

      if (inv.status === 'UNPAID' || inv.status === 'PENDING') {
        totalOutstanding += amt;
        open++;
      } else if (inv.status === 'OVERDUE') {
        totalOutstanding += amt;
        overdueAmount += amt;
        overdue++;
      } else if (inv.status === 'PAID') {
        paid++;
        const paidDate = inv.paidAt ? new Date(inv.paidAt) : null;
        if (paidDate && paidDate >= startOfMonth) {
          paidThisMonth += amt;
        }
      }
    });

    return {
      totalOutstanding,
      overdueAmount,
      paidThisMonth,
      counts: { open, overdue, paid }
    };
  }, [invoices]);


  const recentInvoices = invoices.slice(0, 5);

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
        <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <BlurReveal>
            <h1 className="text-3xl lg:text-4xl font-bold text-[var(--color-heading)] tracking-tight">Overview</h1>
            <p className="text-[var(--color-text)] mt-2 text-lg">Your invoice activity at a glance.</p>
          </BlurReveal>

          <ScaleIn delay={0.2} className="flex gap-4">
            <Link href="/invoices/create">
              <button className="btn-primary flex items-center gap-2 px-6 py-3">
                <span>Create Invoice</span>
              </button>
            </Link>
          </ScaleIn>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {/* Outstanding */}
          <BlurReveal delay={0.1}>
            <div className="willow-card p-6 border border-indigo-50 hover:border-indigo-200 transition-colors">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-[var(--accent-purple)] flex items-center justify-center text-[#6B4E85]">
                  <Wallet3 size={24} variant="Bold" />
                </div>
                {stats.counts.open > 0 && (
                  <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-1 rounded-full">
                    {stats.counts.open} Open
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-1">Total Outstanding</p>
                <p className="text-3xl font-bold text-[var(--color-heading)]">${formatCurrency(stats.totalOutstanding, '')}</p>
              </div>
            </div>
          </BlurReveal>

          {/* Overdue */}
          <BlurReveal delay={0.2}>
            <div className="willow-card p-6 border border-orange-50 hover:border-orange-200 transition-colors">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-[var(--accent-orange)] flex items-center justify-center text-[#9E6523]">
                  <MoneySend size={24} variant="Bold" />
                </div>
                {stats.counts.overdue > 0 && (
                  <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-1 rounded-full">
                    {stats.counts.overdue} Overdue
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-1">Overdue Amount</p>
                <p className="text-3xl font-bold text-[#9E6523]">${formatCurrency(stats.overdueAmount, '')}</p>
              </div>
            </div>
          </BlurReveal>

          {/* Paid */}
          <BlurReveal delay={0.3}>
            <div className="willow-card p-6 border border-teal-50 hover:border-teal-200 transition-colors">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-[var(--accent-teal)] flex items-center justify-center text-[#2D7A78]">
                  <MoneyRecive size={24} variant="Bold" />
                </div>
                <span className="bg-teal-100 text-teal-700 text-xs font-bold px-2 py-1 rounded-full">
                  This Month
                </span>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-1">Paid Earnings</p>
                <p className="text-3xl font-bold text-[#2D7A78]">${formatCurrency(stats.paidThisMonth, '')}</p>
              </div>
            </div>
          </BlurReveal>

          {/* Avg Time */}
          <BlurReveal delay={0.4}>
            <div className="willow-card p-6 border border-blue-50 hover:border-blue-200 transition-colors">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-[#E0F2FE] flex items-center justify-center text-[#0284C7]">
                  <Timer1 size={24} variant="Bold" />
                </div>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-1">Avg Pay Time</p>
                <p className="text-3xl font-bold text-[var(--color-heading)]">12 <span className="text-base font-medium text-gray-400">days</span></p>
              </div>
            </div>
          </BlurReveal>
        </div>

        {/* Recent Invoices */}
        <BlurReveal delay={0.5}>
          <div className="willow-card !p-0 overflow-hidden border border-gray-100 shadow-sm">
            <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-white/50 backdrop-blur-sm">
              <h2 className="text-xl font-bold text-[var(--color-heading)]">Recent Invoices</h2>
              <Link href="/invoices" className="text-sm font-bold text-[var(--color-primary)] hover:text-indigo-700 flex items-center gap-1 transition-colors group">
                View All <ArrowRight2 size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50/50">
                  <tr className="text-left">
                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Due Date</th>
                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Client</th>
                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Amount</th>
                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentInvoices.map((invoice: any) => (
                    <tr key={invoice.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-8 py-5">
                        <div className="font-medium text-gray-900">{formatDate(invoice.dueDate)}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{getRelativeTime(invoice.dueDate)}</div>
                      </td>
                      <td className="px-8 py-5">
                        {/* Keep your existing Badge component or inline similar styles */}
                        <Badge status={invoice.status} />
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-xs ring-2 ring-white">
                            {(invoice.payer?.name?.[0] || 'U')}
                          </div>
                          <div className="text-sm font-medium text-gray-700">{invoice.payer?.name || 'Unknown Client'}</div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-base font-bold text-gray-900">${formatCurrency(formatWeiToUsd(invoice.amount), '')}</span>
                        <span className="text-xs text-gray-400 ml-1">{invoice.currency || 'USD'}</span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <Link href={`/invoices/${invoice.id}`} className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-gray-200 text-gray-400 hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all shadow-sm">
                          <ArrowRight2 size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {recentInvoices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-8 py-12 text-center text-gray-400">
                        <div className="flex flex-col items-center gap-4">
                          <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center">
                            <Element3 size={32} variant="Bold" className="text-gray-300" />
                          </div>
                          <p>No recent activity found.</p>
                          <Link href="/invoices/create" className="text-[var(--color-primary)] font-bold text-sm hover:underline">
                            Create your first invoice
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </BlurReveal>
      </main>
    </div>
  );
}
