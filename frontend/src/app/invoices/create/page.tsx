'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import {
  MagicStar,
  ArrowLeft2,
  Calendar,
  User,
  Flash,
  Add,
  Trash,
  MoneyRecive,
  Wallet3,
  Sms,
  Building,
  Code,
  TickCircle
} from 'iconsax-reactjs';
import Link from 'next/link';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';
import { CONTRACT_ADDRESSES } from '@/lib/contracts';
import invoiceNftAbi from '@/lib/abi/InvoiceNFT.json';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS, apiUrl } from '@/lib/api-config';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { Loader2 } from 'lucide-react';

// Helper to clean address input
const cleanAddress = (addr: string) => addr.trim();

export default function CreateInvoicePage() {
  const router = useRouter();
  const { address } = useAccount();

  // AI State
  const [aiPrompt, setAiPrompt] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isClient, setIsClient] = useState(false);

  // Form State
  const [clientAddress, setClientAddress] = useState('');
  const [payerEmail, setPayerEmail] = useState('');
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [paymentMode, setPaymentMode] = useState('0'); // 0=PayNow, 1=Allowance, 2=Escrow
  const [triggerType, setTriggerType] = useState('none');
  const [jiraIssue, setJiraIssue] = useState('');
  // GitHub Trigger State
  const [githubRepos, setGithubRepos] = useState<any[]>([]);
  const [githubPRs, setGithubPRs] = useState<any[]>([]);
  const [selectedRepo, setSelectedRepo] = useState('');
  const [selectedPR, setSelectedPR] = useState('');
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [loadingPRs, setLoadingPRs] = useState(false);

  // Multi-Item State
  const [items, setItems] = useState([{ description: '', quantity: 1, rate: '' }]);
  const totalAmount = items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.rate || 0)), 0);

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items];
    // @ts-ignore
    newItems[index][field] = value;
    setItems(newItems);
  };

  const addItem = () => setItems([...items, { description: '', quantity: 1, rate: '' }]);
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));

  // Recurring State
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState('MONTHLY');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]); // Default Today

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Wagmi
  const { writeContract, data: hash, isPending: isMinting, error: mintError } = useWriteContract();
  const { data: receipt, isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash
  });

  // Client Check State
  const [clientIntegrations, setClientIntegrations] = useState<string[]>([]);
  const [isClientRegistered, setIsClientRegistered] = useState(false);
  const [checkingPayer, setCheckingPayer] = useState(false);

  // Debounce Payer Check
  useEffect(() => {
    const checkPayer = async () => {
      if (!clientAddress || clientAddress.length < 40) return;
      setCheckingPayer(true);
      try {
        const token = getAuthToken();

        // 1. Check User Existence
        const userRes = await fetch(API_ENDPOINTS.USERS_CHECK(clientAddress));
        if (userRes.ok) {
          const userData = await userRes.json();
          setIsClientRegistered(userData.exists);
        }

        // 2. Check Integrations (If Regstered)
        const intRes = await fetch(API_ENDPOINTS.INTEGRATIONS_PUBLIC(clientAddress), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (intRes.ok) {
          const data = await intRes.json();
          setClientIntegrations(data.map((i: any) => i.platform));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setCheckingPayer(false);
      }
    };

    const timeout = setTimeout(checkPayer, 800);
    return () => clearTimeout(timeout);
  }, [clientAddress]);

  useEffect(() => {
    const fetchIntegrations = async () => {
      const token = getAuthToken();
      try {
        const res = await fetch(API_ENDPOINTS.INTEGRATIONS, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIntegrations(data);
        }
      } catch (e) {
        console.error(e);
      }
    };

    const fetchClients = async () => {
      const token = getAuthToken();
      try {
        const res = await fetch(API_ENDPOINTS.CLIENTS, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) setClients(await res.json());
      } catch (e) {
        console.error(e);
      }
    };
    fetchIntegrations();
    fetchClients();
  }, []);

  // Fetch client's GitHub repos when GitHub trigger is selected
  useEffect(() => {
    const fetchClientRepos = async () => {
      if (triggerType !== 'github' || !clientAddress || clientAddress.length < 40) {
        setGithubRepos([]);
        return;
      }

      setLoadingRepos(true);
      try {
        const token = getAuthToken();
        const res = await fetch(API_ENDPOINTS.GITHUB_REPOS_PUBLIC(clientAddress), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setGithubRepos(await res.json());
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingRepos(false);
      }
    };

    fetchClientRepos();
  }, [triggerType, clientAddress]);

  const handleClientSelect = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setSelectedClient(clientId);
      setPayerEmail(client.email || '');
      setClientAddress(client.walletAddress || ''); // Also update clientAddress for checks
    } else {
      setSelectedClient('');
      setPayerEmail('');
      setClientAddress('');
    }
  };

  const [isSaving, setIsSaving] = useState(false);

  // Mint & Save
  const handleCreate = async () => {
    if (!address) return alert('Please connect wallet');
    if (!clientAddress || !totalAmount) return alert('Fill all fields'); // Changed amount to totalAmount
    if (!isRecurring && !dueDate) return alert('Due Date required');

    // Validation Rules
    if (isRecurring && !isClientRegistered) return alert("Client must be signed up for Recurring Billing.");
    if (triggerType !== 'none' && !isClientRegistered) return alert("Client must be signed up for Automated Events.");

    // Handle Recurring Subscription (Skip Minting)
    if (isRecurring && paymentMode === '1') {
      try {
        const token = getAuthToken();

        const res = await fetch(API_ENDPOINTS.INVOICES_SUBSCRIPTIONS, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            payer: clientAddress,
            amount: parseEther(totalAmount.toString()).toString(),
            token: CONTRACT_ADDRESSES.TEST_TOKEN,
            frequency,
            startDate: new Date(startDate).toISOString()
          })
        });

        if (res.ok) {
          router.push('/dashboard');
        } else {
          const err = await res.json();
          alert('Failed to create subscription: ' + err.error);
        }
      } catch (e: any) {
        alert('Error: ' + e.message);
      }
      return;
    }

    try {
      const dueTimestamp = Math.floor(new Date(dueDate).getTime() / 1000);

      // NOTE: Using MNEE Token for all invoices now
      const tokenAddress = CONTRACT_ADDRESSES.TEST_TOKEN;

      // Mint Invoice
      writeContract({
        address: CONTRACT_ADDRESSES.INVOICE_NFT as `0x${string}`,
        abi: invoiceNftAbi.abi,
        functionName: 'mintInvoice',
        args: [
          cleanAddress(clientAddress), // 1. Payer
          address,                     // 2. Payee
          tokenAddress,                // 3. Token
          parseEther(totalAmount.toString()), // 4. Amount (Total)
          BigInt(dueTimestamp),        // 5. DueDate
          BigInt(100),                 // 6. lateFeeRate (Default 1%)
          parseInt(paymentMode),       // 7. Mode
          ""                           // 8. metadataURI (Empty)
        ],
      });

    } catch (err: any) {
      console.error(err);
      alert('Minting failed: ' + err.message);
    }
  };

  // Sync to Backend after Mint
  if (isConfirmed && !isSaving && receipt) {
    setIsSaving(true);

    // Parse Invoice ID from Logs
    let onChainInvoiceId = null;
    try {
      for (const log of receipt.logs) {
        if (log.address.toLowerCase() === CONTRACT_ADDRESSES.INVOICE_NFT.toLowerCase()) {
          const topics = log.topics;
          if (topics.length === 4) {
            const t1 = parseInt(topics[1], 16);
            if (t1 > 0) {
              onChainInvoiceId = t1;
              break;
            }
            const t3 = parseInt(topics[3], 16);
            if (t1 === 0 && t3 > 0) {
              onChainInvoiceId = t3;
              break;
            }
          }
        }
      }
      console.log('Parsed Invoice ID:', onChainInvoiceId);

    } catch (e) {
      console.error('Error parsing logs', e);
    }

    // Determine Trigger
    let triggerData = null;
    if (triggerType === 'jira' && jiraIssue) {
      triggerData = {
        type: 'JIRA_ISSUE_RESOLVED',
        platform: 'jira',
        itemId: jiraIssue,
        targetStatus: 'Done'
      };
    } else if (triggerType === 'github' && selectedRepo && selectedPR) {
      triggerData = {
        type: 'GITHUB_PR_MERGED',
        platform: 'github',
        repo: selectedRepo,
        prNumber: parseInt(selectedPR)
      };
    }

    // Call Backend
    const token = getAuthToken();
    fetch(API_ENDPOINTS.INVOICES, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        txHash: hash,
        invoiceId: onChainInvoiceId, // The On-Chain ID
        amount: parseEther(totalAmount.toString()).toString(), // Send WEI to backend
        payer: clientAddress,
        dueDate,
        token: 'MNEE',
        paymentMode: paymentMode === '2' ? 'ESCROW' : (paymentMode === '1' ? 'ALLOWANCE' : 'PAY_NOW'),
        trigger: triggerData,
        description: items.map(i => i.description).join(', '), // Summary description
        items: items.map(i => ({
          description: i.description,
          quantity: i.quantity,
          rate: i.rate,
          amount: (Number(i.quantity) * Number(i.rate)).toString()
        }))
      })
    }).then(async res => {
      if (res.ok) {
        router.push('/dashboard');
      } else {
        const err = await res.json();
        alert('Failed to save to backend: ' + JSON.stringify(err));
        setIsSaving(false);
      }
    });
  };

  // AI Handler
  const handleAIParse = async () => {
    if (!aiPrompt) return;
    setIsParsing(true);
    try {
      const token = getAuthToken();
      const res = await fetch(API_ENDPOINTS.AI_PARSE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ prompt: aiPrompt })
      });

      if (res.ok) {
        const data = await res.json();
        // Auto-populate form
        if (data.amount) {
          // Set Items
          setItems(data.items || [{ description: data.description || 'Service', quantity: 1, rate: data.amount }]);
        }
        if (data.payer) setClientAddress(data.payer);
        if (data.mode === 'ESCROW') setPaymentMode('2');
        if (data.mode === 'ALLOWANCE') {
          setPaymentMode('1');
          setIsRecurring(true);
        }
        if (data.mode === 'PAY_NOW') setPaymentMode('0');

        if (data.trigger?.type === 'jira') {
          setTriggerType('jira');
          setJiraIssue(data.trigger.id);
        }
      } else {
        console.error("AI Parse failed");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsParsing(false);
    }
  };

  const isLoading = isMinting || isConfirming || isSaving;

  if (!isClient) return null;

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
      <Sidebar />

      <main className="flex-1 lg:ml-64 p-8 lg:p-12">
        <div className="max-w-4xl mx-auto">
          <BlurReveal>
            <Link href="/invoices" className="inline-flex items-center gap-2 text-gray-400 hover:text-[var(--color-primary)] mb-8 transition-colors group font-medium">
              <ArrowLeft2 className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              Back to Invoices
            </Link>

            <div className="mb-10">
              <h1 className="text-3xl lg:text-4xl font-bold text-[var(--color-heading)] tracking-tight">Create Invoice</h1>
              <p className="text-[var(--color-text)] mt-2 text-lg">Generate new invoices or subscriptions.</p>
            </div>
          </BlurReveal>

          <ScaleIn delay={0.1}>
            <div className="willow-card p-8 bg-white border border-gray-100 shadow-sm relative overflow-hidden">
              {/* AI Magic Bar
              <div className="mb-8">
                <div className="relative">
                  <MagicStar className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--color-primary)]" variant="Bold" />
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAIParse()}
                    placeholder="Try: 'Invoice 500 MNEE to 0x123... due next Friday'"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3.5 pl-12 pr-4 text-gray-800 placeholder-gray-400 focus:border-[var(--color-primary)] outline-none transition-all font-medium"
                  />
                  {isParsing && (
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                      <Loader2 className="h-5 w-5 text-[var(--color-primary)] animate-spin" />
                    </div>
                  )}
                </div>
              </div> */}

              <div className="space-y-8">

                {/* Client Info */}
                <div className="space-y-4">
                  <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Client</h2>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5">Saved Client</label>
                      <select
                        className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-gray-700 focus:border-[var(--color-primary)] outline-none transition-all font-medium text-sm"
                        onChange={(e) => handleClientSelect(e.target.value)}
                        value={selectedClient}
                      >
                        <option value="">Select...</option>
                        {clients.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5">Email</label>
                      <input
                        type="email"
                        value={payerEmail}
                        onChange={e => setPayerEmail(e.target.value)}
                        placeholder="client@example.com"
                        className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:border-[var(--color-primary)] outline-none transition-all font-medium text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5">Wallet Address</label>
                      <input
                        value={clientAddress}
                        onChange={e => setClientAddress(e.target.value)}
                        placeholder="0x..."
                        className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl font-mono text-gray-700 focus:border-[var(--color-primary)] outline-none transition-all text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Items Table */}
                <div className="space-y-3">
                  <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Line Items</h2>
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-gray-500 text-xs font-bold uppercase">
                        <tr>
                          <th className="p-3 text-left">Description</th>
                          <th className="p-3 text-left w-20">Qty</th>
                          <th className="p-3 text-left">Rate</th>
                          <th className="p-3 text-right">Total</th>
                          <th className="p-3 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {items.map((item, i) => (
                          <tr key={i} className="hover:bg-gray-50/50">
                            <td className="p-3">
                              <input
                                value={item.description}
                                onChange={e => updateItem(i, 'description', e.target.value)}
                                placeholder="Service name"
                                className="w-full bg-transparent outline-none text-gray-900 font-medium"
                              />
                            </td>
                            <td className="p-3">
                              <input
                                type="number"
                                value={item.quantity}
                                onChange={e => updateItem(i, 'quantity', parseInt(e.target.value))}
                                className="w-full bg-transparent outline-none text-gray-900"
                              />
                            </td>
                            <td className="p-3">
                              <input
                                type="number"
                                value={item.rate}
                                onChange={e => updateItem(i, 'rate', e.target.value)}
                                placeholder="0"
                                className="w-full bg-transparent outline-none text-gray-900"
                              />
                            </td>
                            <td className="p-3 text-right font-mono font-bold text-[var(--color-primary)]">
                              {(item.quantity * Number(item.rate || 0)).toFixed(2)}
                            </td>
                            <td className="p-3">
                              {items.length > 1 && (
                                <button onClick={() => removeItem(i)} className="text-gray-300 hover:text-red-500">
                                  <Trash size={16} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="p-3 border-t border-gray-100 flex justify-between items-center">
                      <button onClick={addItem} className="text-sm font-bold text-[var(--color-primary)] hover:text-indigo-700 flex items-center gap-1">
                        <Add size={14} /> Add Item
                      </button>
                      <p className="font-bold text-gray-900">Total: <span className="font-mono text-[var(--color-primary)]">{totalAmount.toFixed(2)} MNEE</span></p>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {!isRecurring && (
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Due Date</label>
                      <div className="relative">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} variant="Bold" />
                        <input
                          type="date"
                          value={dueDate}
                          onChange={e => setDueDate(e.target.value)}
                          className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-700 focus:border-[var(--color-primary)] outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                        />
                      </div>
                    </div>
                  )}
                  {isRecurring && (
                    <>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Frequency</label>
                        <select
                          value={frequency}
                          onChange={e => setFrequency(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-700 focus:border-[var(--color-primary)] outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium appearance-none"
                        >
                          <option value="WEEKLY">Weekly</option>
                          <option value="MONTHLY">Monthly</option>
                          <option value="MINUTELY">Every 2 Minutes (Test)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Start Date</label>
                        <div className="relative">
                          <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} variant="Bold" />
                          <input
                            type="date"
                            value={startDate}
                            onChange={e => setStartDate(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-700 focus:border-[var(--color-primary)] outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3">Payment Mode</label>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    {[
                      { id: '0', label: 'Pay Now', icon: MoneyRecive },
                      { id: '1', label: 'Allowance', icon: Wallet3 },
                      { id: '2', label: 'Escrow', icon: Building },
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setPaymentMode(m.id);
                          if (m.id !== '1') setIsRecurring(false);
                        }}
                        className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all ${paymentMode === m.id
                          ? 'border-[var(--color-primary)] bg-indigo-50/50 text-[var(--color-primary)] shadow-sm'
                          : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200 hover:bg-gray-50'
                          }`}
                      >
                        <m.icon size={24} variant={paymentMode === m.id ? "Bold" : "Linear"} />
                        <span className="font-bold text-sm">{m.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Recurring Toggle (Only for Allowance) */}
                  {paymentMode === '1' && (
                    <div className="flex items-center gap-4 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                      <input
                        type="checkbox"
                        checked={isRecurring}
                        onChange={(e) => setIsRecurring(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                      />
                      <div>
                        <p className="text-sm font-bold text-gray-900">Recurring Subscription</p>
                        <p className="text-xs text-gray-500">Automatically charge client allowance.</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Triggers (For Escrow AND Allowance) */}
                {(paymentMode === '2' || (paymentMode === '1' && !isRecurring)) && (
                  <div className="animate-in fade-in slide-in-from-top-2 bg-gray-50/50 border border-gray-100 rounded-2xl p-6">
                    <label className="block text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                      {paymentMode === '2' ? 'Release Condition' : 'Auto-Pay Condition'}
                    </label>

                    {/* Integration Feedback */}
                    <div className="mb-4">
                      {checkingPayer ? (
                        <p className="text-xs text-gray-500 font-medium flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Verifying client...</p>
                      ) : clientIntegrations.length > 0 ? (
                        <p className="text-xs text-green-600 font-bold flex items-center gap-1"><TickCircle size={14} variant="Bold" /> Build Connected: {clientIntegrations.join(', ')} detected.</p>
                      ) : (
                        isClientRegistered ?
                          <p className="text-xs text-blue-600 font-medium">Client is registered (No integrations found).</p> :
                          <p className="text-xs text-gray-400 font-medium">Guest User (Manual Release Only).</p>
                      )}
                    </div>

                    <select
                      value={triggerType}
                      onChange={e => setTriggerType(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-700 focus:border-[var(--color-primary)] outline-none mb-4 font-medium"
                    >
                      <option value="none">Manual Release</option>
                      <option value="jira" disabled={!clientIntegrations.includes('jira')}>Jira Issue Resolved (Client)</option>
                      <option value="github" disabled={!clientIntegrations.includes('github')}>GitHub PR Merged (Client)</option>
                    </select>

                    {triggerType === 'jira' && (
                      <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 p-3 rounded-xl">
                        <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center shrink-0 shadow-sm">
                          <span className="font-bold text-white text-xs">JIRA</span>
                        </div>
                        <input
                          value={jiraIssue}
                          onChange={e => setJiraIssue(e.target.value)}
                          placeholder="Issue ID (e.g. SCRUM-5)"
                          className="flex-1 bg-transparent border-none text-gray-900 placeholder-blue-300 outline-none text-sm font-bold"
                        />
                      </div>
                    )}

                    {triggerType === 'github' && (
                      <div className="space-y-3 bg-gray-900 border border-gray-800 p-4 rounded-xl text-white">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center shrink-0">
                            <Code size={14} variant="Bold" className="text-white" />
                          </div>
                          <span className="text-sm font-bold">Select Repository & PR</span>
                        </div>

                        {/* Repo Select */}
                        <select
                          value={selectedRepo}
                          onChange={async (e) => {
                            setSelectedRepo(e.target.value);
                            setSelectedPR('');
                            if (e.target.value) {
                              setLoadingPRs(true);
                              try {
                                const [owner, repo] = e.target.value.split('/');
                                const token = getAuthToken();
                                const res = await fetch(API_ENDPOINTS.GITHUB_REPO_PULLS_PUBLIC(owner, repo, clientAddress), {
                                  headers: { Authorization: `Bearer ${token}` }
                                });
                                if (res.ok) setGithubPRs(await res.json());
                              } catch (err) {
                                console.error(err);
                              } finally {
                                setLoadingPRs(false);
                              }
                            }
                          }}
                          className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm focus:bg-white/20 outline-none transition-colors"
                        >
                          <option value="">Select Repository...</option>
                          {githubRepos.map((r: any) => (
                            <option key={r.id} value={r.fullName}>{r.fullName}</option>
                          ))}
                        </select>

                        {/* PR Select */}
                        {selectedRepo && (
                          <>
                            {loadingPRs ? (
                              <div className="text-xs text-gray-400 flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> Loading PRs...</div>
                            ) : (
                              <select
                                value={selectedPR}
                                onChange={e => setSelectedPR(e.target.value)}
                                className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm focus:bg-white/20 outline-none transition-colors"
                              >
                                <option value="">Select Pull Request...</option>
                                {githubPRs.map((pr: any) => (
                                  <option key={pr.number} value={pr.number}>#{pr.number} - {pr.title}</option>
                                ))}
                              </select>
                            )}

                            {/* Manual PR input if not in list */}
                            <input
                              type="number"
                              placeholder="Or enter PR # manually"
                              value={selectedPR}
                              onChange={e => setSelectedPR(e.target.value)}
                              className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm font-mono focus:bg-white/20 outline-none transition-colors mt-2"
                            />
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={handleCreate}
                  disabled={isLoading}
                  className="w-full btn-primary py-4 text-lg"
                >
                  {isLoading && <Loader2 className="w-5 h-5 animate-spin mr-2 inline" />}
                  {isMinting ? 'Confirm in Wallet...' :
                    isConfirming ? 'Minting Invoice...' :
                      isSaving ? 'Syncing to Backend...' :
                        'Mint Invoice NFT'}
                </button>

                {mintError && (
                  <p className="text-center text-sm text-red-500 mt-2 bg-red-50 p-2 rounded-lg border border-red-100">{mintError.message}</p>
                )}
              </div>
            </div>
          </ScaleIn>
        </div>
      </main>
    </div>
  );
}
