'use client';

import { useEffect, useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatWeiToUsd } from '@/lib/utils';
import {
  Repeat,
  TickCircle,
  Clock,
  CloseCircle,
  Copy,
  ExportSquare,
  Calendar,
  Wallet3,
  Add
} from 'iconsax-reactjs';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';
import Link from 'next/link';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface Subscription {
  id: string;
  payerAddr: string;
  amount: string;
  frequency: string;
  nextRunDate: string;
  isActive: boolean;
  isApproved: boolean;
  createdAt: string;
  payee?: { name: string; walletAddress: string };
}

export default function SubscriptionsPage() {
  const [mySubscriptions, setMySubscriptions] = useState<Subscription[]>([]);
  const [payingSubscriptions, setPayingSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'created' | 'paying'>('created');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    fetchSubscriptions();
  }, []);

  const fetchSubscriptions = async () => {
    try {
      const token = getAuthToken();

      // Fetch subscriptions I created (as payee/freelancer)
      const payeeRes = await fetch(API_ENDPOINTS.SUBSCRIPTIONS_BY_ROLE('payee'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (payeeRes.ok) {
        setMySubscriptions(await payeeRes.json());
      }

      // Fetch subscriptions I'm paying (as payer/client)
      const payerRes = await fetch(API_ENDPOINTS.SUBSCRIPTIONS_BY_ROLE('payer'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (payerRes.ok) {
        setPayingSubscriptions(await payerRes.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this subscription?')) return;
    try {
      const token = getAuthToken();
      const res = await fetch(API_ENDPOINTS.SUBSCRIPTIONS_CANCEL(id), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchSubscriptions();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const copyLink = (id: string) => {
    const url = `${window.location.origin}/subscribe/${id}`;
    navigator.clipboard.writeText(url);
    alert('Approval link copied!');
  };

  const frequencyLabel = (freq: string) => {
    switch (freq) {
      case 'WEEKLY': return 'Weekly';
      case 'MONTHLY': return 'Monthly';
      case 'MINUTELY': return 'Every 2 Min';
      default: return freq;
    }
  };

  const shortenAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const currentSubs = activeTab === 'created' ? mySubscriptions : payingSubscriptions;
  const pendingPayingCount = payingSubscriptions.filter(s => !s.isApproved && s.isActive).length;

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
            <h1 className="text-3xl lg:text-4xl font-bold text-[var(--color-heading)] tracking-tight">Subscriptions</h1>
            <p className="text-[var(--color-text)] mt-2 text-lg">Automate your recurring billing.</p>
          </BlurReveal>

          <ScaleIn delay={0.2}>
            <Button onClick={() => window.location.href = '/invoices/create'} className="btn-primary flex items-center gap-2 px-6 py-3 shadow-lg shadow-indigo-500/20">
              <span>New Subscription</span>
            </Button>
          </ScaleIn>
        </div>

        {/* Tabs */}
        <BlurReveal delay={0.1} className="flex gap-3 mb-8">
          <button
            onClick={() => setActiveTab('created')}
            className={cn(
              "flex items-center gap-3 px-6 py-4 rounded-2xl font-bold text-sm transition-all border",
              activeTab === 'created'
                ? "bg-white text-gray-900 border-gray-200 shadow-sm"
                : "bg-transparent text-gray-400 border-transparent hover:bg-white/50 hover:text-gray-600"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
              activeTab === 'created' ? "bg-blue-50 text-blue-600" : "bg-gray-100 text-gray-400"
            )}>
              <Repeat size={20} variant="Bold" />
            </div>
            <div className="text-left">
              <p className="font-bold text-sm">I Created</p>
              <p className="text-xs text-gray-400 font-medium">{mySubscriptions.length} subscriptions</p>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('paying')}
            className={cn(
              "flex items-center gap-3 px-6 py-4 rounded-2xl font-bold text-sm transition-all border",
              activeTab === 'paying'
                ? "bg-white text-gray-900 border-gray-200 shadow-sm"
                : "bg-transparent text-gray-400 border-transparent hover:bg-white/50 hover:text-gray-600"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all relative",
              activeTab === 'paying' ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-400"
            )}>
              <Wallet3 size={20} variant="Bold" />
              {pendingPayingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
                  {pendingPayingCount}
                </span>
              )}
            </div>
            <div className="text-left">
              <p className="font-bold text-sm">I'm Paying</p>
              <p className="text-xs text-gray-400 font-medium">{payingSubscriptions.length} subscriptions</p>
            </div>
          </button>
        </BlurReveal>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <BlurReveal delay={0.1}>
            <div className="willow-card p-6 border border-gray-100 bg-white">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-2">Total</p>
              <p className="text-3xl font-bold text-[var(--color-primary)]">{currentSubs.length}</p>
            </div>
          </BlurReveal>
          <BlurReveal delay={0.2}>
            <div className="willow-card p-6 border border-teal-50 bg-white hover:border-teal-200 transition-colors">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-2">Active</p>
              <p className="text-3xl font-bold text-[#2D7A78]">{currentSubs.filter(s => s.isApproved && s.isActive).length}</p>
            </div>
          </BlurReveal>
          <BlurReveal delay={0.3}>
            <div className="willow-card p-6 border border-orange-50 bg-white hover:border-orange-200 transition-colors">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-2">
                {activeTab === 'paying' ? 'Needs Approval' : 'Pending'}
              </p>
              <p className="text-3xl font-bold text-[#9E6523]">{currentSubs.filter(s => !s.isApproved && s.isActive).length}</p>
            </div>
          </BlurReveal>
        </div>

        {/* Subscriptions List */}
        <BlurReveal delay={0.4}>
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)] mx-auto" />
            </div>
          ) : currentSubs.length === 0 ? (
            <div className="willow-card text-center py-16 border border-gray-100 bg-white">
              <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
                <Repeat size={32} className="text-gray-300" variant="Bold" />
              </div>
              <h3 className="text-lg font-bold text-[var(--color-heading)] mb-2">
                {activeTab === 'created' ? 'No Subscriptions Yet' : 'No Active Subscriptions'}
              </h3>
              <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">
                {activeTab === 'created'
                  ? 'Start converting clients to recurring revenue by creating your first subscription.'
                  : "You are not subcribed to any services yet."}
              </p>
              {activeTab === 'created' && (
                <Button onClick={() => window.location.href = '/invoices/create'} className="btn-primary">
                  Create Subscription
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {currentSubs.map((sub) => (
                <div key={sub.id} className={cn(
                  "willow-card p-6 bg-white border flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all",
                  !sub.isActive ? "border-gray-200 opacity-60 grayscale" :
                    sub.isApproved ? "border-l-4 border-l-teal-500 border-y-gray-100 border-r-gray-100" : "border-l-4 border-l-orange-400 border-y-gray-100 border-r-gray-100"
                )}>
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0",
                      sub.isApproved ? "bg-teal-50 text-teal-600" : "bg-orange-50 text-orange-500"
                    )}>
                      {sub.isApproved ? (
                        <TickCircle size={24} variant="Bold" />
                      ) : (
                        <Clock size={24} variant="Bold" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-[var(--color-heading)]">
                          ${formatCurrency(formatWeiToUsd(sub.amount), '')}
                        </h3>
                        <span className="text-xs font-bold text-gray-400 uppercase bg-gray-100 px-2 py-0.5 rounded-md">
                          {frequencyLabel(sub.frequency)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1">
                        <Wallet3 size={14} variant="Bold" className="text-gray-300" />
                        {activeTab === 'created'
                          ? `Client: ${shortenAddress(sub.payerAddr)}`
                          : `From: ${sub.payee?.name || shortenAddress(sub.payee?.walletAddress || '')}`
                        }
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col md:items-end gap-1 w-full md:w-auto pl-16 md:pl-0">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={cn(
                        "text-xs font-bold px-2 py-1 rounded-full",
                        !sub.isActive ? "bg-gray-100 text-gray-500" :
                          sub.isApproved ? "bg-teal-100 text-teal-700" : "bg-orange-100 text-orange-700"
                      )}>
                        {!sub.isActive ? 'CANCELLED' : sub.isApproved ? 'ACTIVE' :
                          activeTab === 'paying' ? 'ACTION REQUIRED' : 'PENDING'}
                      </div>
                      {sub.isActive && sub.isApproved && (
                        <div className="flex items-center gap-1 text-xs text-gray-400 font-medium bg-gray-50 px-2 py-1 rounded-full">
                          <Calendar size={12} variant="Bold" />
                          Next: {new Date(sub.nextRunDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* For PAYING tab - show Approve button if not approved */}
                      {activeTab === 'paying' && !sub.isApproved && sub.isActive && (
                        <Link href={`/subscribe/${sub.id}`}>
                          <Button size="sm" className="bg-[var(--color-primary)] hover:bg-indigo-700 shadow-md shadow-indigo-500/20 text-xs h-8">
                            Approve
                          </Button>
                        </Link>
                      )}

                      {/* For CREATED tab - copy link if not approved */}
                      {activeTab === 'created' && !sub.isApproved && sub.isActive && (
                        <button
                          onClick={() => copyLink(sub.id)}
                          title="Copy Approval Link"
                          className="p-2 rounded-lg text-gray-400 hover:text-[var(--color-primary)] hover:bg-indigo-50 transition-colors"
                        >
                          <Copy size={18} />
                        </button>
                      )}

                      <button
                        onClick={() => window.open(`/subscribe/${sub.id}`, '_blank')}
                        title="View Details"
                        className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors"
                      >
                        <ExportSquare size={18} />
                      </button>

                      {sub.isActive && (
                        <button
                          onClick={() => handleCancel(sub.id)}
                          title="Cancel Subscription"
                          className="p-2 rounded-lg text-red-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <CloseCircle size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </BlurReveal>
      </main>
    </div>
  );
}
