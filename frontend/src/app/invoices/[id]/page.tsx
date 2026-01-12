'use client';

import { use, useEffect, useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatDate, shortenAddress, cn, formatWeiToUsd } from '@/lib/utils';
import {
  ArrowLeft2,
  ExportSquare,
  Copy,
  Clock,
  ShieldTick,
  ShieldCross,
  Receipt1,
  User,
  Wallet3,
  Calendar,
  MoneyRecive,
  DocumentDownload,
  Send2 as Share,
  TickCircle
} from 'iconsax-reactjs';
import Link from 'next/link';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts';
import escrowVaultAbi from '@/lib/abi/EscrowVault.json';
import settlementAbi from '@/lib/abi/Settlement.json';
import { parseEther } from 'viem';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { Loader2 } from 'lucide-react';

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { address } = useAccount();
  const [isClient, setIsClient] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [payeeCopied, setPayeeCopied] = useState(false);
  const [payerCopied, setPayerCopied] = useState(false);

  // Wagmi
  const { writeContract, data: hash, isPending: isTxPending, error: txError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash
  });

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Determine spender safely
  const isEscrow = invoice?.paymentMode === 'ESCROW';
  const spenderAddress = (isEscrow
    ? CONTRACT_ADDRESSES.ESCROW_VAULT
    : CONTRACT_ADDRESSES.SETTLEMENT) as `0x${string}`;

  // Read Allowance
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
    args: [address as `0x${string}`, spenderAddress],
    query: {
      enabled: !!address && !!invoice
    }
  });

  // Refetch allowance after confirm
  useEffect(() => {
    if (isConfirmed) {
      refetchAllowance();
    }
  }, [isConfirmed, refetchAllowance]);

  useEffect(() => {
    fetchInvoice();
  }, [id, isConfirmed]);

  const fetchInvoice = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch(API_ENDPOINTS.INVOICES_BY_ID(id), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setInvoice(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    try {
      writeContract({
        address: CONTRACT_ADDRESSES.TEST_TOKEN as `0x${string}`, // MNEE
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
        args: [
          spenderAddress,
          BigInt(invoice?.amount || '0')
        ]
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handlePayNow = async () => {
    if (!invoice || !invoice.invoiceId) return;
    try {
      writeContract({
        address: CONTRACT_ADDRESSES.SETTLEMENT as `0x${string}`,
        abi: settlementAbi.abi,
        functionName: 'payInvoice',
        args: [BigInt(invoice.invoiceId)],
        value: BigInt(0)
      });
    } catch (e) { console.error(e); }
  };

  const handleSettleAllowance = async () => {
    if (!invoice || !invoice.invoiceId) return;
    try {
      writeContract({
        address: CONTRACT_ADDRESSES.SETTLEMENT as `0x${string}`,
        abi: settlementAbi.abi,
        functionName: 'settleViaAllowance',
        args: [BigInt(invoice.invoiceId)]
      });
    } catch (e) { console.error(e); }
  };

  const handleFundEscrow = async () => {
    if (!invoice || !invoice.invoiceId) return alert('Invoice ID missing');
    try {
      writeContract({
        address: CONTRACT_ADDRESSES.ESCROW_VAULT as `0x${string}`,
        abi: escrowVaultAbi.abi,
        functionName: 'fundEscrow',
        args: [
          BigInt(invoice.invoiceId),
          CONTRACT_ADDRESSES.TEST_TOKEN,
          BigInt(invoice.amount),
          invoice.payee.walletAddress
        ],
        value: BigInt(0)
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleReleaseEscrow = async () => {
    if (!invoice || !invoice.invoiceId) return alert('Invoice ID missing');
    try {
      writeContract({
        address: CONTRACT_ADDRESSES.SETTLEMENT as `0x${string}`,
        abi: settlementAbi.abi,
        functionName: 'releaseEscrow',
        args: [BigInt(invoice.invoiceId)]
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Determine if current user is the Payee (invoice creator)
  const isPayee = address?.toLowerCase() === invoice?.payee?.walletAddress?.toLowerCase();

  const currentAllowance = allowanceData ? BigInt(allowanceData.toString()) : BigInt(0);
  const requiredAmount = invoice ? BigInt(invoice.amount) : BigInt(0);
  const isApproved = currentAllowance >= requiredAmount;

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

  if (!invoice) {
    return (
      <div className="flex min-h-screen bg-[var(--bg-primary)]">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-8 flex flex-col items-center justify-center">
          <Receipt1 size={64} className="text-gray-200 mb-4" variant="Bulk" />
          <h2 className="text-xl font-bold text-gray-900">Invoice not found</h2>
          <Link href="/dashboard" className="mt-4 text-[var(--color-primary)] hover:underline">Return to Dashboard</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
      <Sidebar />

      <main className="flex-1 lg:ml-64 p-8 lg:p-12">
        <div className="max-w-5xl mx-auto">
          {/* Back button */}
          <BlurReveal>
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-gray-400 hover:text-[var(--color-primary)] mb-8 transition-colors group font-medium">
              <ArrowLeft2 className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              Back to Dashboard
            </Link>
          </BlurReveal>

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-10">
            <BlurReveal delay={0.1}>
              <div className="flex items-center gap-4 mb-2">
                <h1 className="text-4xl font-bold text-[var(--color-heading)] tracking-tight">#{invoice.invoiceId || 'PENDING'}</h1>
                <Badge status={invoice.status} />
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                <Calendar size={18} variant="Bold" />
                <span className="font-medium">Created on {formatDate(invoice.createdAt)}</span>
              </div>
            </BlurReveal>

            <ScaleIn delay={0.2} className="flex flex-wrap gap-3">
              <button
                onClick={() => {
                  const url = `${window.location.origin}/pay/${invoice.id}`;
                  navigator.clipboard.writeText(url);
                  setLinkCopied(true);
                  setTimeout(() => setLinkCopied(false), 2000);
                }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 border rounded-xl font-bold text-sm transition-all",
                  linkCopied
                    ? "bg-green-50 border-green-200 text-green-600"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                )}
              >
                {linkCopied ? (
                  <>
                    <TickCircle size={18} variant="Bold" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Share size={18} variant="Bold" />
                    Share Link
                  </>
                )}
              </button>
              <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-600 font-bold text-sm hover:bg-gray-50 transition-all">
                <DocumentDownload size={18} variant="Bold" />
                Download
              </button>

              {/* Pay / Fund Buttons */}
              {invoice.status === 'UNPAID' && (
                <div className="flex gap-3">
                  {/* Pay Now Mode */}
                  {invoice.paymentMode === 'PAY_NOW' && (
                    <>
                      {!isApproved ? (
                        <button
                          onClick={handleApprove}
                          disabled={isTxPending || isConfirming}
                          className="btn-primary px-6 py-2.5"
                        >
                          {isTxPending ? 'Approving...' : 'Approve MNEE'}
                        </button>
                      ) : (
                        <button
                          onClick={handlePayNow}
                          disabled={isTxPending || isConfirming}
                          className="btn-primary px-6 py-2.5"
                        >
                          {isTxPending ? 'Paying...' : '2. Pay Now'}
                        </button>
                      )}
                    </>
                  )}

                  {/* Escrow Mode */}
                  {isEscrow && !invoice.escrowFunded && (
                    <>
                      {!isApproved ? (
                        <button
                          onClick={handleApprove}
                          disabled={isTxPending || isConfirming}
                          className="btn-primary px-6 py-2.5"
                        >
                          {isTxPending ? 'Approving...' : '1. Approve MNEE'}
                        </button>
                      ) : (
                        <button
                          onClick={handleFundEscrow}
                          disabled={isTxPending || isConfirming}
                          className="btn-primary px-6 py-2.5"
                        >
                          {isTxPending ? 'Funding...' : '2. Fund Escrow'}
                        </button>
                      )}
                    </>
                  )}

                  {/* Allowance Mode */}
                  {invoice.paymentMode === 'ALLOWANCE' && (
                    <>
                      {!isApproved ? (
                        <button
                          onClick={handleApprove}
                          disabled={isTxPending || isConfirming}
                          className="btn-primary px-6 py-2.5"
                        >
                          {isTxPending ? 'Approving...' : '1. Enable Auto-Pay'}
                        </button>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-teal-600 bg-teal-50 px-3 py-1.5 rounded-lg border border-teal-100 flex items-center gap-1">
                            <TickCircle size={14} variant="Bold" /> Auto-Pay Enabled
                          </span>
                          {/* Optional Manual Settle for Verify */}
                          <button
                            onClick={handleSettleAllowance}
                            disabled={isTxPending}
                            className="px-4 py-2.5 bg-gray-100 rounded-xl text-gray-600 font-bold text-sm hover:bg-gray-200 transition-all"
                          >
                            Trigger Settle
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </ScaleIn>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left column - Invoice details */}
            <div className="lg:col-span-2 space-y-6">
              <BlurReveal delay={0.2} className="contents">
                {/* Parties */}
                <div className="willow-card p-8 bg-white border border-gray-100">
                  <div className="flex items-center gap-3 mb-6">
                    <Receipt1 size={24} className="text-[var(--color-primary)]" variant="Bold" />
                    <h2 className="text-xl font-bold text-[var(--color-heading)]">Invoice Details</h2>
                  </div>

                  <div className="grid md:grid-cols-2 gap-8 relative">
                    {/* Vertical Divider */}
                    <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-gray-100 -ml-px"></div>

                    <div className="relative z-10">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <MoneyRecive size={14} variant="Bold" /> FROM (PAYEE)
                      </p>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-[var(--color-primary)]">
                          <User size={20} variant="Bold" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{invoice.payee?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-400">Merchant</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3 bg-gray-50 p-2 rounded-lg w-fit">
                        <Wallet3 size={14} className="text-gray-400" variant="Bold" />
                        <span className="text-xs font-mono text-gray-500 font-medium">{shortenAddress(invoice.payee?.walletAddress)}</span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(invoice.payee?.walletAddress || '');
                            setPayeeCopied(true);
                            setTimeout(() => setPayeeCopied(false), 2000);
                          }}
                          className={cn(
                            "ml-1 transition-colors",
                            payeeCopied ? "text-green-500" : "text-gray-400 hover:text-[var(--color-primary)]"
                          )}
                        >
                          {payeeCopied ? <TickCircle size={14} variant="Bold" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>

                    <div className="relative z-10">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <User size={14} variant="Bold" /> TO (PAYER)
                      </p>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-500">
                          <User size={20} variant="Bold" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{invoice.payer?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-400">Client</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3 bg-gray-50 p-2 rounded-lg w-fit">
                        <Wallet3 size={14} className="text-gray-400" variant="Bold" />
                        <span className="text-xs font-mono text-gray-500 font-medium">{shortenAddress(invoice.payer?.walletAddress)}</span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(invoice.payer?.walletAddress || '');
                            setPayerCopied(true);
                            setTimeout(() => setPayerCopied(false), 2000);
                          }}
                          className={cn(
                            "ml-1 transition-colors",
                            payerCopied ? "text-green-500" : "text-gray-400 hover:text-[var(--color-primary)]"
                          )}
                        >
                          {payerCopied ? <TickCircle size={14} variant="Bold" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-dashed border-gray-100 pt-6 mt-8 grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">DUE DATE</p>
                      <p className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Calendar size={18} className="text-gray-400" variant="Bold" />
                        {formatDate(invoice.dueDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">PAYMENT MODE</p>
                      <p className="text-base font-bold text-[var(--color-primary)] bg-indigo-50 px-3 py-1 rounded-lg inline-block">
                        {invoice.paymentMode.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Amount Breakdown */}
                <div className="willow-card p-8 bg-white border border-gray-100 mt-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="text-lg font-bold text-[var(--color-heading)]">Amount Details</h2>
                      <p className="text-gray-400 text-sm mt-1">Total value of this invoice</p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-gray-900 tracking-tight text-[var(--color-primary)]">
                        ${formatCurrency(formatWeiToUsd(invoice.amount), '')}
                      </p>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mt-1">TOTAL DUE</p>
                    </div>
                  </div>
                </div>

                {/* Trigger Info */}
                {invoice.trigger && (
                  <div className="willow-card p-6 bg-white border-l-4 border-l-[var(--color-primary)]">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center shrink-0 text-[var(--color-primary)]">
                        <Clock size={20} variant="Bold" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900 mb-1">Automated Trigger</h3>
                        <p className="text-sm text-gray-500 mb-4">
                          Payment will be executed when conditions are met.
                        </p>
                        <div className="bg-gray-50 rounded-xl p-4 font-mono text-sm border border-gray-100">
                          <div className="flex gap-2 mb-2">
                            <span className="text-gray-400">Type:</span>
                            <span className="text-[var(--color-primary)] font-bold">"{invoice.trigger.type}"</span>
                          </div>
                          <div className="flex gap-2 mb-2">
                            <span className="text-gray-400">ID:</span>
                            <span className="text-gray-700 font-bold">"{invoice.trigger.itemId}"</span>
                          </div>
                          <div className="flex gap-2">
                            <span className="text-gray-400">Target:</span>
                            <span className="text-orange-500 font-bold">"{invoice.trigger.targetStatus}"</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </BlurReveal>
            </div>

            {/* Right column - Actions and Status */}
            <div className="space-y-6">
              <BlurReveal delay={0.3} className="contents">

                {/* Escrow Status */}
                {invoice.paymentMode === 'ESCROW' && (
                  <div className={cn(
                    "willow-card p-6 border shadow-sm",
                    (invoice.escrowFunded || isConfirmed)
                      ? "bg-teal-50/50 border-teal-100"
                      : "bg-orange-50/50 border-orange-100"
                  )}>
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "mt-0.5",
                        (invoice.escrowFunded || isConfirmed) ? 'text-teal-500' : 'text-orange-500'
                      )}>
                        {(invoice.escrowFunded || isConfirmed)
                          ? <ShieldTick size={24} variant="Bold" />
                          : <ShieldCross size={24} variant="Bold" />
                        }
                      </div>
                      <div className="flex-1">
                        <h3 className={cn(
                          "font-bold mb-1",
                          (invoice.escrowFunded || isConfirmed) ? 'text-teal-700' : 'text-orange-700'
                        )}>
                          Escrow Status
                        </h3>
                        <p className={cn(
                          "text-sm font-medium mb-2",
                          (invoice.escrowFunded || isConfirmed) ? 'text-teal-600' : 'text-orange-600'
                        )}>
                          {(invoice.escrowFunded || isConfirmed) ? '✓ Funds Locked in Vault' : '⚠ Awaiting Funding'}
                        </p>
                        {!(invoice.escrowFunded || isConfirmed) && (
                          <p className="text-xs text-orange-600/80 leading-relaxed">
                            Funds must be locked in the Smart Vault before the trigger can execute.
                          </p>
                        )}

                        {/* Release Button for Payee */}
                        {(invoice.escrowFunded || isConfirmed) && invoice.status === 'UNPAID' && isPayee && !invoice.trigger && (
                          <div className="mt-4 pt-4 border-t border-teal-200/50">
                            <p className="text-xs text-teal-700 mb-2 font-medium">As the invoice creator, you can release the escrowed funds to yourself.</p>
                            <button
                              onClick={handleReleaseEscrow}
                              disabled={isTxPending || isConfirming}
                              className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-bold shadow-sm transition-colors"
                            >
                              {isTxPending ? 'Releasing...' : 'Release Funds to Me'}
                            </button>
                          </div>
                        )}

                        {/* Info for Automated Release */}
                        {(invoice.escrowFunded || isConfirmed) && invoice.status === 'UNPAID' && invoice.trigger && (
                          <p className="text-xs text-teal-600 mt-3 font-medium flex items-center gap-1">
                            <Clock size={12} variant="Bold" /> Funds will release automatically.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Transaction History */}
                <div className="willow-card p-6 bg-white border border-gray-100">
                  <h3 className="font-bold text-gray-900 mb-6 flex items-center gap-2">
                    <Clock size={20} className="text-gray-400" variant="Bold" /> History
                  </h3>
                  <div className="space-y-6 relative">
                    {/* Connector Line */}
                    <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-gray-100"></div>

                    <div className="flex items-start gap-4 relative z-10">
                      <div className="w-5 h-5 rounded-full bg-white border-4 border-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                        <div className="w-2 h-2 rounded-full bg-[var(--color-primary)]"></div>
                      </div>
                      <div className="flex-1">
                        <p className="text-gray-900 font-bold text-sm">Invoice created</p>
                        <p className="text-xs text-gray-400 mt-0.5">{formatDate(invoice.createdAt)}</p>
                      </div>
                    </div>

                    {(invoice.escrowFunded || isConfirmed) && (
                      <div className="flex items-start gap-4 relative z-10">
                        <div className="w-5 h-5 rounded-full bg-white border-4 border-teal-100 flex items-center justify-center shrink-0 mt-0.5">
                          <div className="w-2 h-2 rounded-full bg-teal-500"></div>
                        </div>
                        <div className="flex-1">
                          <p className="text-gray-900 font-bold text-sm">Escrow Funded</p>
                          <p className="text-xs text-gray-400 mt-0.5">Just now</p>
                          {hash && (
                            <Link href={`https://sepolia.etherscan.io/tx/${hash}`} target="_blank" className="text-xs text-[var(--color-primary)] hover:underline flex items-center gap-1 mt-1 font-medium">
                              View on Etherscan <ExportSquare size={12} variant="Bold" />
                            </Link>
                          )}
                        </div>
                      </div>
                    )}

                    {invoice.status === 'PAID' && (
                      <div className="flex items-start gap-4 relative z-10">
                        <div className="w-5 h-5 rounded-full bg-white border-4 border-teal-100 flex items-center justify-center shrink-0 mt-0.5">
                          <div className="w-2 h-2 rounded-full bg-teal-500"></div>
                        </div>
                        <div className="flex-1">
                          <p className="text-gray-900 font-bold text-sm">Paid Successfully</p>
                          <p className="text-xs text-gray-400 mt-0.5">{formatDate(invoice.paidAt)}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </BlurReveal>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
