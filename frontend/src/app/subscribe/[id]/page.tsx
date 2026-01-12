'use client';

import { use, useEffect, useState } from 'react';
import { formatCurrency, shortenAddress, formatWeiToUsd } from '@/lib/utils';
import {
  Refresh2,
  ArrowLeft,
  TickCircle,
  ShieldTick,
  Calendar,
  MoneyRecive,
  User
} from 'iconsax-reactjs';
import Link from 'next/link';
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { ConnectKitButton } from 'connectkit';
import { CONTRACT_ADDRESSES } from '@/lib/contracts';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { API_ENDPOINTS } from '@/lib/api-config';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SubscriptionApprovalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { address, isConnected } = useAccount();
  const [isClient, setIsClient] = useState(false);

  const [txHash, setTxHash] = useState<`0x${string}` | undefined>(undefined);

  const { writeContractAsync, isPending: isTxPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash
  });

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Fetch Subscription
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(API_ENDPOINTS.SUBSCRIPTIONS_BY_ID(id));
        if (res.ok) {
          const data = await res.json();
          setSubscription(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  // Read Current Allowance
  const { data: allowanceData, refetch: refetchAllowance } = useReadContract({
    address: CONTRACT_ADDRESSES.TEST_TOKEN as `0x${string}`,
    abi: [{
      "inputs": [
        { "internalType": "address", "name": "owner", "type": "address" },
        { "internalType": "address", "name": "spender", "type": "address" }
      ],
      "name": "allowance",
      "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
      "stateMutability": "view",
      "type": "function"
    }],
    functionName: 'allowance',
    args: [address as `0x${string}`, CONTRACT_ADDRESSES.SETTLEMENT as `0x${string}`],
    query: {
      enabled: !!address && !!subscription
    }
  });

  // Mark subscription as approved in DB after blockchain confirmation
  useEffect(() => {
    async function markApproved() {
      if (isConfirmed && subscription && !subscription.isApproved) {
        try {
          await fetch(API_ENDPOINTS.SUBSCRIPTIONS_APPROVE(id), {
            method: 'POST'
          });
          console.log('✅ Subscription marked as approved in DB');
          // Reload subscription to update isApproved state
          const res = await fetch(API_ENDPOINTS.SUBSCRIPTIONS_BY_ID(id));
          if (res.ok) {
            setSubscription(await res.json());
          }
        } catch (e) {
          console.error('Failed to mark subscription as approved:', e);
        }
      }
    }
    markApproved();
    if (isConfirmed) refetchAllowance();
  }, [isConfirmed, refetchAllowance, subscription, id]);

  // Calculate required allowance (12 months worth for safety)
  const perPayment = subscription ? BigInt(subscription.amount) : BigInt(0);
  const recommendedAllowance = perPayment * BigInt(12); // 12 payments worth
  const currentAllowance = allowanceData ? BigInt(allowanceData.toString()) : BigInt(0);
  const isApproved = currentAllowance >= perPayment;

  const handleApprove = async () => {
    try {
      // Approve a large amount (12x the per-payment amount, or unlimited)
      const hash = await writeContractAsync({
        address: CONTRACT_ADDRESSES.TEST_TOKEN as `0x${string}`,
        abi: [{
          "inputs": [
            { "internalType": "address", "name": "spender", "type": "address" },
            { "internalType": "uint256", "name": "amount", "type": "uint256" }
          ],
          "name": "approve",
          "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
          "stateMutability": "nonpayable",
          "type": "function"
        }],
        functionName: 'approve',
        args: [CONTRACT_ADDRESSES.SETTLEMENT as `0x${string}`, recommendedAllowance]
      });
      setTxHash(hash);
    } catch (e: any) {
      console.error(e);
      alert('Approval Failed: ' + (e.shortMessage || e.message));
    }
  };

  const frequencyLabel = (freq: string) => {
    switch (freq) {
      case 'WEEKLY': return 'Weekly';
      case 'MONTHLY': return 'Monthly';
      case 'MINUTELY': return 'Every 2 Minutes (Test)';
      default: return freq;
    }
  };

  if (!isClient) return null;

  if (loading) return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] items-center justify-center text-[var(--color-primary)] font-bold gap-2">
      <Loader2 className="animate-spin" /> Loading Subscription...
    </div>
  );

  if (!subscription) return <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center text-gray-400 font-bold">Subscription not found.</div>;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <BlurReveal>
          <Link href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-[var(--color-primary)] mb-8 transition-colors group font-medium">
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            Back to Alto
          </Link>

          <div className="text-center mb-10">
            <div className="w-20 h-20 rounded-3xl bg-indigo-50 flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Refresh2 size={36} className="text-[var(--color-primary)]" variant="Bold" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2 font-mono">Subscription Request</h1>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-gray-100 shadow-sm mt-2">
              <span className="text-gray-400 text-sm">Review request from</span>
              <span className="text-gray-900 font-bold text-sm">{subscription.payee?.name || 'A freelancer'}</span>
            </div>
          </div>
        </BlurReveal>

        <ScaleIn delay={0.1}>
          <div className="willow-card bg-white border border-gray-100 shadow-xl shadow-indigo-500/5 rounded-3xl overflow-hidden relative">
            {/* Header Background */}
            <div className="h-32 bg-gradient-to-br from-indigo-50 to-white relative">
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">RECURRING AMOUNT</p>
                <h2 className="text-4xl font-bold text-[var(--color-primary)] tracking-tight">
                  ${formatCurrency(formatWeiToUsd(subscription.amount), '')}
                </h2>
                <div className="mt-2 text-xs font-bold bg-white/50 text-indigo-500 px-3 py-1 rounded-full border border-indigo-100/50">
                  Billed {frequencyLabel(subscription.frequency)}
                </div>
              </div>
            </div>

            <div className="p-8">
              <div className="space-y-4 mb-8 bg-gray-50/50 p-6 rounded-2xl border border-gray-100">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-medium flex items-center gap-2"><User size={16} variant="Bold" /> Billed To</span>
                  <span className="font-bold text-gray-700">{subscription.payer ? shortenAddress(subscription.payer) : address ? shortenAddress(address) : '...'}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-medium flex items-center gap-2"><Refresh2 size={16} variant="Bold" /> Period</span>
                  <span className="font-bold text-gray-700">{frequencyLabel(subscription.frequency)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-medium flex items-center gap-2"><Calendar size={16} variant="Bold" /> Next Charge</span>
                  <span className="font-bold text-gray-900 bg-white px-2 py-1 rounded-md border border-gray-200 shadow-sm">
                    {new Date(subscription.nextRunDate).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Approval Status */}
              {isApproved || isConfirmed ? (
                <div className="bg-green-50 border border-green-100 rounded-2xl p-6 text-center animate-in fade-in zoom-in-95">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <TickCircle className="w-6 h-6 text-green-600" variant="Bold" />
                  </div>
                  <h3 className="font-bold text-green-800 text-lg">Subscription Active</h3>
                  <p className="text-sm text-green-600 mt-2 leading-relaxed">
                    Payments will be automatically deducted {frequencyLabel(subscription.frequency).toLowerCase()}.
                  </p>
                  <div className="mt-4 pt-4 border-t border-green-100/50">
                    <p className="text-xs font-bold text-green-700/70 uppercase tracking-wider">
                      Current Limit: ${formatCurrency(formatWeiToUsd(currentAllowance), '')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-5 flex items-start gap-4">
                    <div className="mt-0.5 text-blue-500">
                      <ShieldTick size={24} variant="Bulk" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm mb-1">One-Time Approval Required</h4>
                      <p className="text-xs text-gray-500 leading-relaxed">
                        You are approving a spending limit of <span className="font-bold text-gray-900">${formatCurrency(formatWeiToUsd(recommendedAllowance), '')}</span> (covers ~12 payments).
                        You can cancel or revoke this at any time in your wallet.
                      </p>
                    </div>
                  </div>

                  {!isConnected ? (
                    <div className="flex justify-center p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <ConnectKitButton />
                    </div>
                  ) : (
                    <button
                      className="w-full btn-primary py-4 text-lg shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-2"
                      onClick={handleApprove}
                      disabled={isTxPending || isConfirming}
                    >
                      {isTxPending || isConfirming ? (
                        <><Loader2 className="animate-spin" /> Processing...</>
                      ) : (
                        'Approve Subscription'
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </ScaleIn>

        <BlurReveal delay={0.2}>
          <p className="text-center text-sm text-gray-400 mt-8 font-medium">
            Powered by <span className="text-[var(--color-primary)] font-bold">Alto</span> • Decentralized Recurring Payments
          </p>
        </BlurReveal>
      </div>
    </div>
  );
}
