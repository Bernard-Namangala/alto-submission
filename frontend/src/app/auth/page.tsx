'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Wallet3, Sms, ArrowRight2, DocumentText1, User, Lock, Heart } from 'iconsax-reactjs';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAccount, useSignMessage, useDisconnect } from 'wagmi';
import { ConnectKitButton } from 'connectkit';
import { SiweMessage } from 'siwe';
import { getNonce, loginWithSignature, loginWithEmail, register, saveAuthToken } from '@/lib/auth-api';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { Loader2 } from 'lucide-react'; // Keep Loader2 for now or find Iconsax equivalent

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'wallet' | 'email'>('wallet');
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login');

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Wallet State
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { disconnect } = useDisconnect();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleWalletLogin = async () => {
    if (!address || !isConnected) {
      setError('Please connect your wallet first');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // 1. Get nonce
      const nonce = await getNonce();

      // 2. Create SIWE message
      const message = new SiweMessage({
        domain: window.location.host,
        address,
        statement: 'Sign in to Alto',
        uri: window.location.origin,
        version: '1',
        chainId: await (window as any).ethereum?.request({ method: 'eth_chainId' }).then((id: string) => parseInt(id, 16)) || 1,
        nonce,
      });

      const preparedMessage = message.prepareMessage();

      // 3. Sign message
      const signature = await signMessageAsync({
        message: preparedMessage,
      });

      // 4. Verify and login
      const { token } = await loginWithSignature(preparedMessage, signature);

      // Save token
      saveAuthToken(token);

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Failed to sign in');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      let result;
      if (emailMode === 'register') {
        result = await register(email, password, name);
      } else {
        result = await loginWithEmail(email, password);
      }

      saveAuthToken(result.token);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isClient) return null;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)] relative overflow-hidden flex items-center justify-center p-6">
      {/* Radial Glow Background */}
      <div className="hero-glow" />

      {/* Decorative Elements */}
      <div className="absolute top-20 left-20 w-64 h-64 bg-purple-200/30 rounded-full blur-3xl opacity-50 pointer-events-none animate-pulse" />
      <div className="absolute bottom-20 right-20 w-64 h-64 bg-blue-200/30 rounded-full blur-3xl opacity-50 pointer-events-none" />

      {/* Logo */}
      <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 z-10 hover:scale-105 transition-transform">
        <div className="w-8 h-8 rounded-full bg-[var(--color-primary)] flex items-center justify-center shadow-xs shadow-indigo-500/20">
          <DocumentText1 size={18} color="#fff" variant="Bold" />
        </div>
        <span className="font-bold text-lg text-[var(--color-heading)] tracking-tight">Alto</span>
      </Link>

      {/* Auth Card */}
      <ScaleIn className="relative z-10 w-full max-w-md">
        <div className="willow-card bg-white/60 backdrop-blur-xl border border-white/60 p-8 shadow-xl shadow-indigo-500/5">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2 text-[var(--color-heading)] tracking-tight">Welcome back</h1>
            <p className="text-[var(--color-text)] opacity-80">Sign in to manage your automated payments</p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 mb-8 p-1.5 bg-gray-100/50 rounded-xl border border-gray-200/50">
            <button
              onClick={() => setMode('wallet')}
              className={`py-2.5 rounded-lg font-bold text-sm transition-all text-center flex items-center justify-center gap-2 ${mode === 'wallet'
                ? 'bg-white text-[var(--color-primary)] shadow-sm'
                : 'text-gray-400 hover:text-gray-600 hover:bg-white/50'
                }`}
            >
              <Wallet3 size={18} variant={mode === 'wallet' ? "Bold" : "Linear"} />
              Wallet
            </button>
            <button
              onClick={() => setMode('email')}
              className={`py-2.5 rounded-lg font-bold text-sm transition-all text-center flex items-center justify-center gap-2 ${mode === 'email'
                ? 'bg-white text-[var(--color-primary)] shadow-sm'
                : 'text-gray-400 hover:text-gray-600 hover:bg-white/50'
                }`}
            >
              <Sms size={18} variant={mode === 'email' ? "Bold" : "Linear"} />
              Email
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
              {error}
            </div>
          )}

          {mode === 'wallet' ? (
            <div className="space-y-6">
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-8 text-center">
                <div className="mb-6 flex justify-center w-full">
                  <div className="mx-auto scale-110">
                    <ConnectKitButton />
                  </div>
                </div>

                <p className="text-xs text-indigo-400 font-medium">
                  Supports MetaMask, WalletConnect, Coinbase
                </p>
              </div>

              {isConnected && (
                <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4">
                  <button
                    onClick={handleWalletLogin}
                    disabled={isLoading}
                    className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base shadow-lg shadow-indigo-500/20"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Signing Message...
                      </>
                    ) : (
                      <>
                        Sign In with Wallet
                        <ArrowRight2 size={20} />
                      </>
                    )}
                  </button>

                  <p className="text-xs text-center text-gray-400">
                    You will be asked to sign a message to verify ownership.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Login/Register Toggle */}
              <div className="flex justify-center gap-8 mb-2 text-sm font-medium">
                <button
                  onClick={() => setEmailMode('login')}
                  className={`pb-1 transition-all ${emailMode === 'login' ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] font-bold' : 'text-gray-400 border-transparent hover:text-gray-600'}`}
                >
                  Login
                </button>
                <button
                  onClick={() => setEmailMode('register')}
                  className={`pb-1 transition-all ${emailMode === 'register' ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] font-bold' : 'text-gray-400 border-transparent hover:text-gray-600'}`}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-4 animate-in fade-in">
                {emailMode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 uppercase tracking-wide">Full Name</label>
                    <div className="relative group">
                      <User size={18} className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[var(--color-primary)] transition-colors" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-gray-800 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 uppercase tracking-wide">Email Address</label>
                  <div className="relative group">
                    <Sms size={18} className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[var(--color-primary)] transition-colors" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-gray-800 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 uppercase tracking-wide">Password</label>
                  <div className="relative group">
                    <Lock size={18} className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[var(--color-primary)] transition-colors" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-gray-800 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                    />
                  </div>
                </div>

                {emailMode === 'login' && (
                  <div className="flex justify-end">
                    <Link href="/forgot-password" className="text-xs font-bold text-[var(--color-primary)] hover:text-indigo-700 transition-colors">
                      Forgot password?
                    </Link>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base shadow-lg shadow-indigo-500/20 mt-4"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <>
                      {emailMode === 'login' ? 'Sign In' : 'Create Account'}
                      <ArrowRight2 size={20} />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-xs text-gray-400 font-medium">
          <p>By using Alto, you agree to our <Link href="/terms" className="hover:text-[var(--color-primary)] transition-colors">Terms</Link> and <Link href="/privacy" className="hover:text-[var(--color-primary)] transition-colors">Privacy Policy</Link></p>
          <div className="mt-4 flex items-center justify-center gap-1 opacity-60">
            Made with <Heart size={12} variant="Bold" color="#ef4444" /> by the Alto Team
          </div>
        </div>
      </ScaleIn>
    </div>
  );
}

