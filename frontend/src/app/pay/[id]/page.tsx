'use client';

import { use, useEffect, useState } from 'react';
import { formatCurrency, formatDate, shortenAddress, formatWeiToUsd } from '@/lib/utils';
import {
    ShieldTick,
    Wallet3,
    ArrowLeft,
    TickCircle,
    MoneyRecive,
    Calendar,
    User,
    Lock1,
    Receipt1
} from 'iconsax-reactjs';
import Link from 'next/link';
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { ConnectKitButton } from 'connectkit';
import { CONTRACT_ADDRESSES } from '@/lib/contracts';
import escrowVaultAbi from '@/lib/abi/EscrowVault.json';
import settlementAbi from '@/lib/abi/Settlement.json';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { API_ENDPOINTS } from '@/lib/api-config';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function PublicPaymentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [invoice, setInvoice] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const { address, isConnected } = useAccount();

    const [txHash, setTxHash] = useState<`0x${string}` | undefined>(undefined);

    // Wagmi
    const { writeContractAsync, isPending: isTxPending } = useWriteContract();
    const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
        hash: txHash
    });

    // Fetch Public Invoice
    useEffect(() => {
        async function load() {
            try {
                const res = await fetch(API_ENDPOINTS.PUBLIC_INVOICES(id));
                if (res.ok) {
                    const data = await res.json();
                    setInvoice(data);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [id, isConfirmed]);

    // Read Allowance
    const isEscrow = invoice?.paymentMode === 'ESCROW';
    const spenderAddress = (isEscrow
        ? CONTRACT_ADDRESSES.ESCROW_VAULT
        : CONTRACT_ADDRESSES.SETTLEMENT) as `0x${string}`;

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

    useEffect(() => {
        if (isConfirmed) refetchAllowance();
    }, [isConfirmed, refetchAllowance]);

    const currentAllowance = allowanceData ? BigInt(allowanceData.toString()) : BigInt(0);
    const requiredAmount = invoice ? BigInt(invoice.amount) : BigInt(0);
    const isApproved = currentAllowance >= requiredAmount;

    // Handlers
    const handleApprove = async () => {
        try {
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
                args: [spenderAddress, requiredAmount]
            });
            setTxHash(hash);
        } catch (e: any) {
            console.error(e);
            alert('Approval Failed: ' + (e.shortMessage || e.message));
        }
    };

    const handlePayment = async () => {
        if (!invoice) return;
        if (!invoice.invoiceId && invoice.invoiceId !== 0) {
            console.error('Missing Invoice ID on invoice object:', invoice);
            alert('Error: Invoice ID not found. The transaction might still be confirming. Please reload in a moment.');
            return;
        }

        console.log('Initiating Payment...', {
            invoiceId: invoice.invoiceId,
            amount: requiredAmount.toString(),
            spender: spenderAddress,
            payee: invoice.payee?.walletAddress
        });

        if (isEscrow && !invoice.payee?.walletAddress) {
            alert('Error: The Invoice Creator (Payee) has not connected a wallet address to receive funds. Please contact them.');
            return;
        }

        try {
            let hash;
            if (isEscrow) {
                hash = await writeContractAsync({
                    address: CONTRACT_ADDRESSES.ESCROW_VAULT as `0x${string}`,
                    abi: escrowVaultAbi.abi,
                    functionName: 'fundEscrow',
                    args: [
                        BigInt(invoice.invoiceId),
                        CONTRACT_ADDRESSES.TEST_TOKEN,
                        requiredAmount,
                        invoice.payee.walletAddress
                    ],
                    value: BigInt(0)
                });
            } else {
                // Pay Now or Allowance (Manual Trigger)
                hash = await writeContractAsync({
                    address: CONTRACT_ADDRESSES.SETTLEMENT as `0x${string}`,
                    abi: settlementAbi.abi,
                    functionName: 'payInvoice',
                    args: [BigInt(invoice.invoiceId)],
                    value: BigInt(0)
                });
            }
            console.log('Tx Sent:', hash);
            setTxHash(hash);
        } catch (e: any) {
            console.error('Payment Failed:', e);
            alert(`Payment Error: ${e.shortMessage || e.message}`);
        }
    };

    const handleReleaseEscrow = async () => {
        if (!invoice || !invoice.invoiceId) return;
        console.log('Releasing Escrow for Invoice:', invoice.invoiceId);
        try {
            const hash = await writeContractAsync({
                address: CONTRACT_ADDRESSES.SETTLEMENT as `0x${string}`,
                abi: settlementAbi.abi,
                functionName: 'releaseEscrow',
                args: [BigInt(invoice.invoiceId)]
            });
            console.log('Release Tx Sent:', hash);
            setTxHash(hash);
        } catch (e: any) {
            console.error('Release Failed:', e);
            alert(`Release Error: ${e.shortMessage || e.message}`);
        }
    };


    if (loading) return <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center text-[var(--color-primary)] font-bold gap-2"><Loader2 className="animate-spin" /> Loading Invoice...</div>;
    if (!invoice) return <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center text-gray-400 font-bold">Invoice not found or invalid link.</div>;

    return (
        <div className="min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)] flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-lg">
                <BlurReveal>
                    <Link href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-[var(--color-primary)] mb-8 transition-colors font-medium group">
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        Back to Alto
                    </Link>

                    <div className="text-center mb-10">
                        <div className="mx-auto w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center text-[var(--color-primary)] mb-6 shadow-sm">
                            <Receipt1 size={32} variant="Bold" />
                        </div>
                        <h1 className="text-2xl font-bold font-mono text-gray-900 mb-2">Payment Request</h1>
                        <p className="text-gray-500">You have been sent an invoice by <span className="text-gray-900 font-bold">{invoice.payee?.name}</span></p>
                    </div>
                </BlurReveal>

                <ScaleIn delay={0.1}>
                    <div className="willow-card bg-white border border-gray-100 shadow-xl shadow-indigo-500/5 rounded-3xl overflow-hidden relative">
                        {/* Status Banner */}
                        <div className={cn(
                            "w-full py-2 text-center text-xs font-bold tracking-wider uppercase",
                            invoice.status === 'PAID' ? "bg-green-100/50 text-green-600" :
                                invoice.status === 'OVERDUE' ? "bg-red-100/50 text-red-500" :
                                    "bg-blue-50/50 text-blue-500"
                        )}>
                            STATUS: {invoice.status}
                        </div>

                        <div className="p-8">
                            <div className="flex justify-between items-start mb-8">
                                <div>
                                    <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-1">Total Amount Due</p>
                                    <h2 className="text-4xl font-bold text-[var(--color-primary)] tracking-tight">${formatCurrency(formatWeiToUsd(invoice.amount), '')}</h2>
                                </div>
                            </div>

                            <div className="space-y-6 mb-8 bg-gray-50/50 p-6 rounded-2xl border border-gray-100">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-400 font-medium flex items-center gap-2"><User size={16} /> Billed To</span>
                                    <span className="font-bold text-gray-700">{invoice.payer?.name || 'Client'}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-400 font-medium flex items-center gap-2"><Calendar size={16} /> Due Date</span>
                                    <span className="font-bold text-gray-700">{formatDate(invoice.dueDate)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-400 font-medium flex items-center gap-2">
                                        {invoice.paymentMode === 'ESCROW' ? <Lock1 size={16} /> : <MoneyRecive size={16} />}
                                        Mode
                                    </span>
                                    <span className="font-bold text-gray-900 bg-white px-2 py-1 rounded-md border border-gray-200">
                                        {invoice.paymentMode === 'ESCROW' ? 'Escrow Vault' : 'Direct Transfer'}
                                    </span>
                                </div>
                            </div>

                            {/* Actions */}
                            {invoice.status === 'PAID' ? (
                                <div className="bg-green-50 border border-green-100 rounded-2xl p-6 text-center">
                                    <TickCircle className="w-10 h-10 text-green-500 mx-auto mb-3" variant="Bold" />
                                    <h3 className="font-bold text-green-800 text-lg">Payment Complete</h3>
                                    <p className="text-sm text-green-600 mt-1">This invoice has been successfully settled.</p>
                                </div>
                            ) : isEscrow && invoice.escrowFunded ? (
                                <div className="space-y-4">
                                    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 text-center">
                                        <ShieldTick className="w-10 h-10 text-blue-500 mx-auto mb-3" variant="Bold" />
                                        <h3 className="font-bold text-blue-800 text-lg">Funds Secured in Escrow</h3>
                                        <p className="text-sm text-blue-600 mt-2">
                                            {invoice.trigger
                                                ? 'Funds automatically released when conditions are met.'
                                                : 'Awaiting manual release approval.'}
                                        </p>
                                    </div>

                                    {/* Manual Release Button (only if no automated trigger) */}
                                    {!invoice.trigger && isConnected && (
                                        <button
                                            className="w-full btn-primary bg-green-500 hover:bg-green-600 shadow-green-500/20 py-4 font-bold text-lg"
                                            onClick={handleReleaseEscrow}
                                            disabled={isTxPending || isConfirming}
                                        >
                                            {isTxPending || isConfirming ? (
                                                <div className="flex items-center justify-center gap-2">
                                                    <Loader2 className="animate-spin" /> Processing...
                                                </div>
                                            ) : (
                                                'Release Funds to Payee'
                                            )}
                                        </button>
                                    )}

                                    {!isConnected && !invoice.trigger && (
                                        <div className="flex justify-center p-4 bg-gray-50 rounded-xl">
                                            <ConnectKitButton />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {!isConnected ? (
                                        <div className="text-center p-6 bg-gray-50 rounded-2xl border border-gray-100">
                                            <Wallet3 className="w-8 h-8 text-gray-400 mx-auto mb-3" variant="Bold" />
                                            <p className="text-gray-500 font-medium mb-4">Connect wallet to pay this invoice</p>
                                            <div className="inline-block">
                                                <ConnectKitButton />
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            {!isApproved ? (
                                                <button
                                                    className="w-full py-4 rounded-xl bg-gray-900 text-white font-bold text-lg hover:bg-gray-800 transition-all flex items-center justify-center gap-2"
                                                    onClick={handleApprove}
                                                    disabled={isTxPending || isConfirming}
                                                >
                                                    {isTxPending ? (
                                                        <><Loader2 className="animate-spin" /> Approving...</>
                                                    ) : (
                                                        '1. Approve MNEE Spending'
                                                    )}
                                                </button>
                                            ) : (
                                                <button
                                                    className="w-full btn-primary py-4 text-lg shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-2"
                                                    onClick={handlePayment}
                                                    disabled={isTxPending || isConfirming}
                                                >
                                                    {isTxPending ? (
                                                        <><Loader2 className="animate-spin" /> Processing...</>
                                                    ) : (
                                                        <>
                                                            <MoneyRecive variant="Bold" />
                                                            2. {isEscrow ? 'Fund Escrow' : 'Pay Invoice'}
                                                        </>
                                                    )}
                                                </button>
                                            )}
                                        </>
                                    )}

                                    {isConnected && (
                                        <p className="text-xs text-center text-gray-400 font-mono">
                                            Connected: {shortenAddress(address!)}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </ScaleIn>

                <BlurReveal delay={0.2}>
                    <p className="text-center text-sm text-gray-400 mt-8 font-medium">
                        Powered by <span className="text-[var(--color-primary)] font-bold">Alto</span> • Decentralized Invoicing Protocol
                    </p>
                </BlurReveal>
            </div>
        </div>
    );
}
