'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { BlurReveal, ScaleIn } from '@/components/animations';
import {
  Add,
  Setting2,
  Slash,
  Global
} from 'iconsax-reactjs';
import { Icon } from '@iconify/react';
import { ConnectJiraDialog } from '@/components/integrations/ConnectJiraDialog';
import { GitHubRepoManager } from '@/components/integrations/GitHubRepoManager';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react'; // Fallbacks/Extras

interface ConnectedIntegration {
  platform: string;
  metadata: any;
}

function IntegrationsContent() {
  const searchParams = useSearchParams();
  const [connecting, setConnecting] = useState<string | null>(null);
  const [isJiraOpen, setIsJiraOpen] = useState(false);
  const [activeIntegrations, setActiveIntegrations] = useState<ConnectedIntegration[]>([]);
  const [githubUsername, setGithubUsername] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    fetchIntegrations();

    // Handle GitHub OAuth callback
    const githubStatus = searchParams.get('github');
    const token = searchParams.get('token');
    const login = searchParams.get('login');

    if (githubStatus === 'success' && token) {
      // Save the token to backend
      saveGitHubConnection(token, login || undefined);
    } else if (githubStatus === 'error') {
      alert('GitHub connection failed: ' + (searchParams.get('message') || 'Unknown error'));
    }
  }, [searchParams]);

  const fetchIntegrations = async () => {
    try {
      const token = getAuthToken();
      if (!token) return;
      const res = await fetch(API_ENDPOINTS.INTEGRATIONS, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveIntegrations(data);
        // Check for GitHub
        const github = data.find((i: any) => i.platform === 'github');
        if (github?.metadata?.username) {
          setGithubUsername(github.metadata.username);
        }
      }
    } catch (err) {
      console.error('Failed to fetch integrations', err);
    }
  };

  const saveGitHubConnection = async (accessToken: string, username?: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch(API_ENDPOINTS.GITHUB_CONNECT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ accessToken, githubUsername: username })
      });

      if (res.ok) {
        const data = await res.json();
        setGithubUsername(data.username);
        fetchIntegrations();
        // Clean URL
        window.history.replaceState({}, '', '/integrations');
      }
    } catch (err) {
      console.error('Failed to save GitHub connection', err);
    }
  };

  const handleConnectGitHub = async () => {
    setConnecting('github');
    try {
      const token = getAuthToken();
      const res = await fetch(API_ENDPOINTS.GITHUB_AUTH, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.authUrl) {
        window.location.href = data.authUrl;
      }
    } catch (err) {
      console.error('Failed to start GitHub OAuth', err);
      setConnecting(null);
    }
  };

  const handleConnect = (id: string) => {
    if (id === 'jira') {
      setIsJiraOpen(true);
    } else if (id === 'github') {
      handleConnectGitHub();
    } else {
      setConnecting(id);
      setTimeout(() => {
        setConnecting(null);
      }, 2000);
    }
  };

  const isConnected = (id: string) => {
    return activeIntegrations.some(i => i.platform === id);
  };

  const getMetadata = (id: string) => {
    const integration = activeIntegrations.find(i => i.platform === id);
    return integration?.metadata;
  };

  const integrations = [
    {
      id: 'github',
      name: 'GitHub',
      icon: (props: any) => <Icon icon="mdi:github" width={32} height={32} className={props.className} />,
      description: 'Trigger payments when PRs merge or issues close',
      connected: isConnected('github'),
      username: githubUsername ? `@${githubUsername}` : undefined,
      invoiceCount: 0,
      color: 'text-gray-900',
      bgColor: 'bg-gray-100',
    },
    {
      id: 'jira',
      name: 'Jira',
      icon: (props: any) => <Icon icon="logos:jira" width={32} height={32} />, // Jira logo usually has its own colors
      description: 'Link invoices to issue resolution status',
      connected: isConnected('jira'),
      username: getMetadata('jira')?.email,
      color: 'text-blue-500', // Unused for logos:jira but kept for structure
      bgColor: 'bg-blue-50',
    },
  ];

  if (!isClient) return null;

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
      <Sidebar />
      <ConnectJiraDialog isOpen={isJiraOpen} onClose={() => setIsJiraOpen(false)} onSuccess={fetchIntegrations} />

      <main className="flex-1 lg:ml-64 p-8 lg:p-12">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <BlurReveal>
            <div className="mb-10">
              <h1 className="text-3xl lg:text-4xl font-bold text-[var(--color-heading)] tracking-tight">Integrations</h1>
              <p className="text-[var(--color-text)] mt-2 text-lg">Connect your tools to automate invoice payments and workflows.</p>
            </div>
          </BlurReveal>

          {/* Connected Services */}
          <ScaleIn delay={0.1} className="space-y-6">
            {integrations.map((integration) => {
              const IconComponent = integration.icon;
              const connected = integration.connected;
              const isConnecting = connecting === integration.id;

              return (
                <div key={integration.id} className={cn(
                  "willow-card p-6 md:p-8 bg-white border shadow-sm transition-all relative overflow-hidden",
                  connected ? "border-green-100 ring-4 ring-green-500/5" : "border-gray-100 hover:border-gray-200 hover:shadow-md"
                )}>
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="flex items-start gap-5 flex-1">
                      <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center shrink-0", integration.bgColor)}>
                        {/* Render Icon Component */}
                        <IconComponent className={integration.color} />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-bold text-xl text-gray-900">{integration.name}</h3>
                        </div>
                        <p className="text-gray-500 mb-4 text-base leading-relaxed">{integration.description}</p>

                        {connected && integration.username && (
                          <div className="flex items-center gap-4 text-sm bg-gray-50 px-3 py-1.5 rounded-lg w-fit">
                            <span className="text-gray-500 font-medium">Account: <span className="text-gray-900 font-bold">{integration.username}</span></span>
                            {integration.invoiceCount ? <span className="text-gray-400">| {integration.invoiceCount} invoices linked</span> : null}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-3 md:pt-2">
                      {connected ? (
                        <>
                          <button className="flex items-center gap-2 px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-sm transition-colors">
                            <Setting2 size={18} variant="Bold" />
                            Manage
                          </button>
                          <button className="flex items-center gap-2 px-5 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-bold text-sm transition-colors">
                            <Slash size={18} variant="Bold" />
                            Disconnect
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleConnect(integration.id)}
                          disabled={isConnecting}
                          className="btn-primary px-6 py-3 shadow-lg shadow-indigo-500/10 flex items-center gap-2"
                        >
                          {isConnecting ? (
                            <>
                              <Loader2 className="w-5 h-5 animate-spin" />
                              Connecting...
                            </>
                          ) : (
                            <>
                              Connect {integration.name}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* GitHub Repo Manager */}
                  {connected && integration.id === 'github' && (
                    <div className="mt-8 pt-8 border-t border-gray-100">
                      <div className="flex items-center gap-2 mb-4 text-gray-700">
                        {/* Use Iconify icon for header as well */}
                        <Icon icon="mdi:github" width={24} height={24} />
                        <h4 className="font-bold">Repository Configuration</h4>
                      </div>
                      <GitHubRepoManager isConnected={true} />
                    </div>
                  )}

                  {/* Jira Test Watcher */}
                  {connected && integration.id === 'jira' && (
                    <div className="mt-8 pt-8 border-t border-gray-100">
                      <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                        {/* Use Iconify icon for header as well */}
                        <Icon icon="logos:jira" width={18} height={18} />
                        Test Trigger Monitoring
                      </h4>
                      <div className="flex gap-3">
                        <input
                          type="text"
                          placeholder="JIRA-123"
                          className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm w-48 font-mono font-medium text-gray-700 placeholder-gray-400 focus:border-[var(--color-primary)] focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                          id="jira-test-issue"
                        />
                        <button
                          className="px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-bold hover:bg-gray-800 transition-colors shadow-sm"
                          onClick={async () => {
                            const issueId = (document.getElementById('jira-test-issue') as HTMLInputElement).value;
                            if (!issueId) return;
                            const token = getAuthToken();
                            await fetch(API_ENDPOINTS.JIRA_TEST, {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                              },
                              body: JSON.stringify({ issueId, targetStatus: 'Done' })
                            });
                            alert('Started monitoring ' + issueId + '. Check backend console!');
                          }}
                        >
                          Start Watcher
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </ScaleIn>

          {/* Coming Soon */}
          <BlurReveal delay={0.3}>
            <div className="mt-8 p-8 border border-dashed border-gray-200 rounded-3xl bg-gray-50/50">
              <h3 className="font-bold text-gray-500 mb-6 flex items-center gap-2 uppercase tracking-widest text-xs">
                <Global size={16} variant="Bold" /> Coming Soon
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {[
                  { name: 'Monday', icon: "logos:monday-icon" },
                  { name: 'Slack', icon: "logos:slack-icon" },
                  { name: 'Notion', icon: "logos:notion-icon" },
                  { name: 'Asana', icon: "logos:asana-icon" },
                  { name: 'Linear', icon: "logos:linear-icon" }
                ].map((item) => (
                  <div key={item.name} className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-white border border-gray-100 transition-all hover:shadow-md hover:border-gray-200 group">
                    <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center transition-all">
                      <Icon icon={item.icon} width={24} height={24} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider group-hover:text-gray-900 transition-colors">{item.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </BlurReveal>
        </div>
      </main>
    </div>
  );
}

export default function IntegrationsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>}>
      <IntegrationsContent />
    </Suspense>
  );
}
