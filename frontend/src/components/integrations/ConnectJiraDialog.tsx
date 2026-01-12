'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CloseCircle, ScanBarcode, Sms, Lock1, Danger } from 'iconsax-reactjs';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';

interface ConnectJiraDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ConnectJiraDialog({ isOpen, onClose, onSuccess }: ConnectJiraDialogProps) {
  const [domain, setDomain] = useState('');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const authToken = getAuthToken();
      const res = await fetch(API_ENDPOINTS.JIRA_CONNECT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          domain,
          email,
          apiToken: token
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to connect Jira');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in-95 font-[family-name:var(--font-figtree)] relative overflow-hidden">

        {/* Decorative background element */}
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-blue-50/50 to-transparent pointer-events-none" />

        <div className="relative mb-8">
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 mb-4">
              <ScanBarcode size={24} className="text-white" variant="Bold" />
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <CloseCircle size={24} variant="Bold" />
            </button>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Connect Jira</h2>
          <p className="text-gray-500 mt-1">Link your Jira workspace to automate payment triggers based on issue status.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Jira Domain</label>
            <div className="relative">
              <ScanBarcode className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} variant="Bold" />
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="company.atlassian.net"
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all font-medium"
                required
              />
            </div>
            <p className="text-xs text-gray-400 mt-1.5 ml-1 font-medium">The URL of your Jira project</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Account Email</label>
            <div className="relative">
              <Sms className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} variant="Bold" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all font-medium"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">API Token</label>
            <div className="relative">
              <Lock1 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} variant="Bold" />
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="••••••••••••••••"
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-700 placeholder-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all font-medium"
                required
              />
            </div>
            <p className="text-xs text-blue-500 mt-1.5 ml-1 font-bold">
              <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                Generate API token <ScanBarcode size={10} />
              </a>
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
              <Danger className="w-5 h-5 text-red-500 shrink-0 mt-0.5" variant="Bold" />
              <p className="text-red-600 text-sm font-bold">{error}</p>
            </div>
          )}

          <div className="flex gap-3 mt-8 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-3 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-[2] py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {loading ? 'Verifying...' : 'Connect Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
