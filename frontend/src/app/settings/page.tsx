'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { getAuthToken, clearAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';
import { useAccount, useSignMessage } from 'wagmi';
import { ConnectKitButton } from 'connectkit';
import { jwtDecode } from "jwt-decode";
import { useRouter } from 'next/navigation';
import {
    User,
    Wallet3,
    Sms,
    ShieldTick,
    Link1,
    Trash,
    Logout,
    Setting2,
    ProfileCircle
} from 'iconsax-reactjs';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { Loader2 } from 'lucide-react';

export default function SettingsPage() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const { address, isConnected } = useAccount();
    const { signMessageAsync } = useSignMessage();
    const [isLinking, setIsLinking] = useState(false);
    const [isClient, setIsClient] = useState(false);
    const router = useRouter();

    useEffect(() => {
        setIsClient(true);
        fetchProfile();
    }, []);

    const handleLogout = () => {
        clearAuthToken();
        router.push('/auth');
    };

    const fetchProfile = async () => {
        const token = getAuthToken();
        if (!token) {
            router.push('/auth');
            return;
        }
        try {
            const res = await fetch(API_ENDPOINTS.AUTH_ME, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUser(data.user);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleLinkWallet = async () => {
        if (!isConnected || !address) return;
        setIsLinking(true);
        try {
            const token = getAuthToken();
            if (!token) return;
            const decoded: any = jwtDecode(token);
            const userId = decoded.userId;

            // Sign
            const message = `Link wallet ${address} to Alto account ${userId}`;
            const signature = await signMessageAsync({ message });

            // Call API
            const res = await fetch(API_ENDPOINTS.USERS_LINK_WALLET, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ walletAddress: address, signature })
            });

            if (res.ok) {
                await fetchProfile(); // Refresh
            } else {
                const err = await res.json();
                alert('Failed: ' + err.error);
            }
        } catch (e) {
            console.error(e);
            alert('Failed to link wallet');
        } finally {
            setIsLinking(false);
        }
    };

    const handleUnlinkWallet = async () => {
        if (!confirm('Are you sure you want to unlink your wallet?')) return;
        try {
            const token = getAuthToken();
            const res = await fetch(API_ENDPOINTS.USERS_UNLINK_WALLET, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                await fetchProfile();
            }
        } catch (e) {
            console.error(e);
        }
    };

    if (!isClient) return null;

    if (loading) return (
        <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
            <Sidebar />
            <main className="flex-1 lg:ml-64 p-8 flex items-center justify-center">
                <div className="flex items-center gap-2 text-[var(--color-primary)] font-bold">
                    <Loader2 className="animate-spin" /> Loading Profile...
                </div>
            </main>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
            <Sidebar />

            <main className="flex-1 lg:ml-64 p-8 lg:p-12">
                <div className="max-w-3xl mx-auto">
                    <BlurReveal>
                        <div className="mb-10">
                            <h1 className="text-3xl lg:text-4xl font-bold text-[var(--color-heading)] tracking-tight">Settings</h1>
                            <p className="text-[var(--color-text)] mt-2 text-lg">Manage your account and wallet keys.</p>
                        </div>
                    </BlurReveal>

                    <ScaleIn delay={0.1} className="space-y-8">
                        {/* Profile Card */}
                        <div className="willow-card p-8 bg-white border border-gray-100 shadow-sm relative overflow-hidden">
                            <div className="flex items-center justify-between mb-8">
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center text-[var(--color-primary)]">
                                        <User size={32} variant="Bold" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900">{user?.name}</h2>
                                        <p className="text-gray-500 text-sm font-medium">Personal Account</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-600 font-bold hover:bg-red-100 transition-colors text-sm"
                                >
                                    <Logout size={18} /> Sign Out
                                </button>
                            </div>

                            <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                                    <div className="flex items-center gap-3 text-gray-700 font-medium">
                                        <Sms size={20} className="text-gray-400" />
                                        {user?.email}
                                    </div>
                                </div>
                                <div className="h-px bg-gray-200/50 w-full" />
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">User ID</label>
                                    <div className="flex items-center gap-3 text-gray-700 font-mono text-sm">
                                        <ProfileCircle size={20} className="text-gray-400" />
                                        {user?.id}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Wallet Management */}
                        <div className="willow-card p-8 bg-white border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                                    <Wallet3 size={20} variant="Bold" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Wallet Connection</h2>
                                    <p className="text-gray-500 text-sm">Manage the Web3 wallet linked to your account.</p>
                                </div>
                            </div>

                            {user?.walletAddress ? (
                                <div className="p-6 bg-green-50/50 border border-green-100 rounded-2xl flex items-center justify-between group transition-all hover:bg-green-50">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 border border-green-200">
                                            <ShieldTick size={24} variant="Bold" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-green-700 mb-1">Active Wallet</p>
                                            <p className="font-mono font-bold text-gray-800 break-all">{user.walletAddress}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleUnlinkWallet}
                                        className="p-3 hover:bg-white rounded-xl text-gray-400 hover:text-red-500 hover:shadow-sm transition-all border border-transparent hover:border-gray-100"
                                        title="Unlink Wallet"
                                    >
                                        <Trash size={20} variant="Bold" />
                                    </button>
                                </div>
                            ) : (
                                <div className="text-center py-8 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-300 mx-auto mb-4">
                                        <Link1 size={32} />
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-900 mb-2">No Wallet Linked</h3>
                                    <p className="text-gray-500 text-sm max-w-sm mx-auto mb-6">
                                        Link your Web3 wallet to enable invoice creation, payments, and blockchain verification.
                                    </p>

                                    {isConnected ? (
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="font-mono text-xs bg-gray-100 px-3 py-1.5 rounded-lg text-gray-500 font-bold border border-gray-200">
                                                Detected: {address}
                                            </div>
                                            <button
                                                onClick={handleLinkWallet}
                                                disabled={isLinking}
                                                className="btn-primary shadow-lg shadow-blue-500/20 px-6 py-3 flex items-center gap-2"
                                            >
                                                {isLinking ? (
                                                    <>
                                                        <Loader2 className="w-4 h-4 animate-spin" /> Signing...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Link1 size={20} variant="Bold" />
                                                        Link This Wallet
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center">
                                            <ConnectKitButton />
                                            <p className="text-xs text-gray-400 mt-3 font-medium">Connect your wallet to enable linking.</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </ScaleIn>
                </div>
            </main>
        </div>
    );
}
