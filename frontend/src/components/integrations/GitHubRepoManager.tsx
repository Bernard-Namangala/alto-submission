'use client';

import { useState, useEffect } from 'react';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';
import {
  CodeCircle,
  TickCircle,
  ExportSquare,
  ProgrammingArrows,
  Refresh,
  Folder2,
  Lock1,
  Unlock
} from 'iconsax-reactjs';
import { Loader2 } from 'lucide-react';

interface Repo {
  id: number;
  name: string;
  fullName: string;
  private: boolean;
  url: string;
  webhookEnabled?: boolean;
}

interface GitHubRepoManagerProps {
  isConnected: boolean;
  onRepoSelect?: (repo: Repo) => void;
}

export function GitHubRepoManager({ isConnected, onRepoSelect }: GitHubRepoManagerProps) {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(false);
  const [enablingWebhook, setEnablingWebhook] = useState<string | null>(null);
  const [enabledRepos, setEnabledRepos] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isConnected) {
      fetchRepos();
    }
  }, [isConnected]);

  const fetchRepos = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      const res = await fetch(API_ENDPOINTS.GITHUB_REPOS, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) {
        throw new Error('Failed to fetch repos');
      }

      const data = await res.json();
      setRepos(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const enableWebhook = async (repo: Repo) => {
    setEnablingWebhook(repo.fullName);
    try {
      const token = getAuthToken();
      const [owner, repoName] = repo.fullName.split('/');

      const res = await fetch(
        API_ENDPOINTS.GITHUB_REPO_WEBHOOK(owner, repoName),
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to enable webhook');
      }

      setEnabledRepos(prev => new Set([...prev, repo.fullName]));

    } catch (err: any) {
      alert('Error enabling webhook: ' + err.message);
    } finally {
      setEnablingWebhook(null);
    }
  };

  if (!isConnected) {
    return (
      <div className="text-sm text-gray-400 italic font-medium">
        Connect GitHub to manage repositories
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[var(--color-primary)] font-bold">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading repositories...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-sm text-red-500 bg-red-50 p-4 rounded-xl border border-red-100 flex items-center justify-between">
        <span>Error: {error}</span>
        <button onClick={fetchRepos} className="text-red-700 underline font-bold">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-mono text-xs uppercase tracking-wider font-bold text-gray-400">Your Repositories</h4>
        <button onClick={fetchRepos} className="flex items-center gap-1.5 text-gray-500 hover:text-[var(--color-primary)] transition-colors text-sm font-bold">
          <Refresh size={16} />
          Refresh
        </button>
      </div>

      <div className="grid gap-3 max-h-[22rem] overflow-y-auto pr-2 custom-scrollbar">
        {repos.length === 0 ? (
          <div className="text-sm text-gray-500 italic p-4 bg-gray-50 rounded-xl text-center">No repositories found</div>
        ) : (
          repos.map((repo) => {
            const isEnabled = enabledRepos.has(repo.fullName);
            const isEnabling = enablingWebhook === repo.fullName;

            return (
              <div
                key={repo.id}
                className={`flex items-center justify-between p-4 rounded-xl border transition-all group ${isEnabled
                    ? 'border-green-200 bg-green-50/50'
                    : 'border-gray-100 bg-white hover:border-indigo-100 hover:shadow-sm'
                  }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isEnabled ? 'bg-white text-green-500' : 'bg-gray-50 text-gray-400 group-hover:bg-indigo-50 group-hover:text-[var(--color-primary)]'
                    }`}>
                    <Folder2 size={20} variant="Bold" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900 group-hover:text-[var(--color-primary)] transition-colors">{repo.name}</div>
                    <div className="text-xs text-gray-400 font-medium flex items-center gap-1">
                      {repo.fullName}
                      {repo.private && <Lock1 size={10} className="ml-1 text-gray-300" />}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-300 hover:text-[var(--color-primary)] hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    <ExportSquare size={18} />
                  </a>

                  {isEnabled ? (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-green-600 bg-green-100 px-3 py-1.5 rounded-lg">
                      <TickCircle size={14} variant="Bold" />
                      Active
                    </span>
                  ) : (
                    <button
                      onClick={() => enableWebhook(repo)}
                      disabled={isEnabling}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                    >
                      {isEnabling ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ProgrammingArrows size={14} variant="Bold" />
                      )}
                      Enable Trigger
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="text-xs font-medium text-gray-500 bg-blue-50/50 border border-blue-100 p-4 rounded-xl flex gap-3 items-start">
        <div className="mt-0.5 text-blue-500">
          <ProgrammingArrows size={16} variant="Bold" />
        </div>
        <div>
          <strong className="text-gray-900 block mb-1">How Automated Invoices Work</strong>
          Enable triggers on repositories. When you create an invoice, you can link it to a PR in that repo. The invoice will automatically be paid when the PR is merged.
        </div>
      </div>
    </div>
  );
}
