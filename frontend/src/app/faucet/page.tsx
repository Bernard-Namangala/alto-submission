'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts';
import { parseEther } from 'viem';
import { BlurReveal, ScaleIn } from '@/components/animations';
import {
    Drop,
    Wallet3,
    TickCircle,
    InfoCircle,
    DirectboxReceive,
    ArrowRight
} from 'iconsax-reactjs';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function FaucetPage() {
    const { address, isConnected } = useAccount();
    const [isClient, setIsClient] = useState(false);
    const { writeContract, data: hash, isPending, error: mintError } = useWriteContract();
    const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

    useEffect(() => {
        setIsClient(true);
    }, []);

    const handleMint = async () => {
        try {
            writeContract({
                address: CONTRACT_ADDRESSES.TEST_TOKEN as `0x${string}`,
                abi: [{
                    "inputs": [
                        { "internalType": "address", "name": "to", "type": "address" },
                        { "internalType": "uint256", "name": "amount", "type": "uint256" }
                    ],
                    "name": "mint",
                    "outputs": [],
                    "stateMutability": "nonpayable",
                    "type": "function"
                }],
                functionName: 'mint',
                args: [
                    address as `0x${string}`,
                    parseEther('1000')
                ]
            });
        } catch (e) {
            console.error(e);
        }
    };

    if (!isClient) return null;

    return (
        <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
            <Sidebar />
            <main className="flex-1 lg:ml-64 p-8 lg:p-12 flex items-center justify-center min-h-[calc(100vh-64px)] md:min-h-screen">
                <div className="max-w-xl w-full">
                    <BlurReveal>
                        <div className="text-center mb-8">
                            <div className="mx-auto w-16 h-16 bg-blue-500/10 rounded-3xl flex items-center justify-center text-blue-600 mb-6 shadow-lg shadow-blue-500/5">
                                <Drop size={32} variant="Bold" />
                            </div>
                            <h1 className="text-3xl font-bold text-[var(--color-heading)] tracking-tight mb-2">MNEE Faucet</h1>
                            <p className="text-[var(--color-text)] text-lg">Get test tokens to explore the Alto Payment Protocol.</p>
                        </div>
                    </BlurReveal>

                    <ScaleIn delay={0.1}>
                        <div className="willow-card p-8 bg-white border border-gray-100 shadow-sm relative overflow-hidden">
                            {/* Background blob */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

                            {!isConnected ? (
                                <div className="text-center py-8">
                                    <Wallet3 size={48} className="text-gray-300 mx-auto mb-4" variant="Bulk" />
                                    <h3 className="text-lg font-bold text-gray-900 mb-2">Wallet Not Connected</h3>
                                    <p className="text-gray-500 mb-6">Please connect your wallet to receive test tokens.</p>
                                </div>
                            ) : (
                                <div className="space-y-6 relative z-10">
                                    <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 flex items-start gap-4">
                                        <div className="mt-1 text-gray-400">
                                            <DirectboxReceive size={24} variant="Bold" />
                                        </div>
                                        <div className="flex-1 overflow-hidden">
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">RECIPIENT ADDRESS</p>
                                            <p className="text-sm font-mono font-medium text-gray-700 break-all">{address}</p>
                                        </div>
                                    </div>

                                    <div className="bg-indigo-50/50 rounded-2xl p-5 border border-indigo-100">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm font-bold text-indigo-900">Amount to Mint</span>
                                            <span className="text-xs font-bold text-indigo-500 bg-indigo-100 px-2 py-1 rounded-lg">TESTNET ONLY</span>
                                        </div>
                                        <p className="text-3xl font-bold text-[var(--color-primary)] tracking-tight">1,000 MNEE</p>
                                    </div>

                                    {isConfirmed ? (
                                        <div className="bg-green-50 border border-green-100 rounded-2xl p-6 text-center animate-in fade-in zoom-in-95">
                                            <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-3">
                                                <TickCircle size={24} variant="Bold" />
                                            </div>
                                            <h3 className="text-green-800 font-bold text-lg mb-1">Tokens Minted Successfully!</h3>
                                            <p className="text-green-700 text-sm mb-4">The MNEE tokens have been sent to your wallet.</p>

                                            <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-green-700 hover:text-green-800 hover:underline">
                                                Go to Dashboard <ArrowRight size={16} />
                                            </Link>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={handleMint}
                                            disabled={isPending || isConfirming}
                                            className="w-full btn-primary py-4 text-lg shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2"
                                        >
                                            {isPending || isConfirming ? (
                                                <>
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                    {isPending ? 'Confirm in Wallet...' : 'Minting Tokens...'}
                                                </>
                                            ) : (
                                                <>
                                                    <Drop size={22} variant="Bold" />
                                                    Mint 1,000 MNEE
                                                </>
                                            )}
                                        </button>
                                    )}

                                    {mintError && (
                                        <p className="text-center text-sm text-red-500 bg-red-50 p-3 rounded-xl border border-red-100 font-medium">
                                            {mintError.message.includes('User rejected') ? 'Transaction rejected by user.' : 'Minting failed. Please try again.'}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </ScaleIn>

                    <BlurReveal delay={0.2}>
                        <div className="mt-6 flex items-start gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100 text-gray-500 text-sm">
                            <InfoCircle size={20} className="shrink-0 text-gray-400 mt-0.5" variant="Bold" />
                            <p>
                                <strong>Note:</strong> MNEE is a test token with no real value. You can use it to test invoicing, escrow, and payments within the Alto application on Sepolia or Local networks.
                            </p>
                        </div>
                    </BlurReveal>
                </div>
            </main>
        </div>
    );
}
