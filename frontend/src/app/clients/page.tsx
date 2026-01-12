'use client';

import { useState, useMemo, useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Badge } from '@/components/ui/Badge';
import {
  User,
  Add,
  Sms,
  Wallet3,
  Buildings,
  SearchNormal1,
  Profile2User,
  DocumentText1,
  MoneyRecive,
  Edit2
} from 'iconsax-reactjs';
import Link from 'next/link';
import { getAuthToken } from '@/lib/auth-api';
import { API_ENDPOINTS } from '@/lib/api-config';
import { BlurReveal, ScaleIn } from '@/components/animations';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export default function ClientsPage() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isClient, setIsClient] = useState(false);

  // Fetch Clients
  useEffect(() => {
    setIsClient(true);
    fetchClients();
  }, []);

  const fetchClients = async () => {
    const token = getAuthToken();
    if (!token) return;
    try {
      const res = await fetch(API_ENDPOINTS.CLIENTS, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        // Transform for UI (add stats placeholders)
        const enhanced = data.map((c: any) => ({
          ...c,
          totalInvoices: 0, // We'd need to aggregate this from invoices later
          totalPaid: 0,
          status: 'active'
        }));
        setClients(enhanced);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const data = {
      name: formData.get('name'),
      company: formData.get('company'),
      email: formData.get('email'),
      walletAddress: formData.get('walletAddress')
    };

    const token = getAuthToken();
    try {
      const res = await fetch(API_ENDPOINTS.CLIENTS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });

      if (res.ok) {
        setShowAddModal(false);
        fetchClients();
      } else {
        alert('Failed to add client');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.walletAddress.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">
      <Sidebar />

      <main className="flex-1 lg:ml-64 p-8 lg:p-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
            <BlurReveal>
              <h1 className="text-3xl lg:text-4xl font-bold text-[var(--color-heading)] tracking-tight">Clients</h1>
              <p className="text-[var(--color-text)] mt-2 text-lg">Manage your client relationships.</p>
            </BlurReveal>

            <ScaleIn delay={0.2}>
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-primary flex items-center gap-2 px-6 py-3 shadow-lg shadow-indigo-500/20"
              >
                Add Client
              </button>
            </ScaleIn>
          </div>

          {/* Search */}
          <BlurReveal delay={0.1} className="mb-8">
            <div className="relative">
              <SearchNormal1 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search clients by name or address..."
                className="w-full pl-12 pr-4 py-4 bg-white border border-gray-100 rounded-xl text-gray-700 placeholder-gray-400 focus:outline-none transition-all font-medium"
              />
            </div>
          </BlurReveal>

          {/* Clients Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <BlurReveal delay={0.2} className="contents">
              {filteredClients.map((client, index) => (
                <div key={client.id} className="willow-card p-6 bg-white border border-gray-100 shadow-sm hover:border-[var(--color-primary)] transition-all group flex flex-col h-full">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-[var(--color-primary)] shrink-0">
                        <Buildings size={28} variant="Bold" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-[var(--color-heading)] leading-tight mb-1">{client.name}</h3>
                        <p className="text-sm font-medium text-gray-400">{client.company || 'Individual'}</p>
                      </div>
                    </div>
                    <Badge status={client.status === 'active' ? 'OPEN' : 'CANCELLED'} />
                  </div>

                  <div className="space-y-3 mb-6 flex-grow">
                    <div className="flex items-center gap-3 text-sm p-2 rounded-lg hover:bg-gray-50 transition-colors -mx-2">
                      <Sms size={18} className="text-gray-400" variant="Bold" />
                      <span className="text-gray-600 font-medium truncate">{client.email || 'No Email'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm p-2 rounded-lg hover:bg-gray-50 transition-colors -mx-2">
                      <Wallet3 size={18} className="text-gray-400" variant="Bold" />
                      <span className="text-gray-500 font-mono text-xs">
                        {(client.walletAddress || '').slice(0, 10)}...{(client.walletAddress || '').slice(-4)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-4 border-t border-dashed border-gray-100 mb-6">
                    <div className="text-center">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1 flex items-center justify-center gap-1">
                        <DocumentText1 size={12} variant="Bold" /> Invoices
                      </p>
                      <p className="font-bold text-lg text-gray-900">{client.totalInvoices}</p>
                    </div>
                    <div className="text-center border-l border-dashed border-gray-100">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1 flex items-center justify-center gap-1">
                        <MoneyRecive size={12} variant="Bold" /> Paid
                      </p>
                      <p className="font-bold text-lg text-[#2D7A78]">${client.totalPaid.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="flex gap-3 mt-auto">
                    <Link href={`/invoices/create?client=${client.walletAddress}`} className="flex-1">
                      <button className="w-full py-2.5 rounded-xl bg-gray-50 text-[var(--color-primary)] font-bold text-sm hover:bg-[var(--color-primary)] hover:text-white transition-all shadow-sm">
                        Create Invoice
                      </button>
                    </Link>
                    <button className="p-2.5 rounded-xl text-gray-400 hover:text-[var(--color-primary)] hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100">
                      <Edit2 size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </BlurReveal>

            {filteredClients.length === 0 && (
              <div className="col-span-full text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-6">
                  <Profile2User size={40} className="text-gray-300" variant="Bold" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">No clients found</h3>
                <p className="text-gray-500 max-w-sm mx-auto mb-8">Get started by adding your first client to manage invoices and payments.</p>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="btn-primary inline-flex items-center gap-2 px-6 py-3 shadow-lg shadow-indigo-500/20"
                >
                  Add First Client
                </button>
              </div>
            )}
          </div>

          {/* Add Client Modal */}
          {showAddModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-md flex items-center justify-center z-50 p-6 animate-in fade-in duration-200">
              <ScaleIn className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-0 overflow-hidden">
                <div className="p-6 md:p-8 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Add New Client</h2>
                    <p className="text-gray-500 text-sm mt-1">Enter client details to get started.</p>
                  </div>
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    <Add size={24} className="rotate-45" />
                  </button>
                </div>

                <form className="p-6 md:p-8 space-y-5" onSubmit={handleAddClient}>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Client Name <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} variant="Bold" />
                      <input
                        type="text"
                        name="name"
                        placeholder="e.g. Acme Corp"
                        required
                        className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Company</label>
                    <div className="relative">
                      <Buildings className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} variant="Bold" />
                      <input
                        type="text"
                        name="company"
                        placeholder="Optional"
                        className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Email <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Sms className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} variant="Bold" />
                      <input
                        type="email"
                        name="email"
                        placeholder="client@company.com"
                        required
                        className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Wallet Address</label>
                    <div className="relative">
                      <Wallet3 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} variant="Bold" />
                      <input
                        type="text"
                        name="walletAddress"
                        placeholder="0x..."
                        className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono text-sm"
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-2 ml-1">Optional. They can add this later.</p>
                  </div>

                  <div className="flex gap-3 pt-6 border-t border-gray-100 mt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 py-3.5 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold hover:bg-gray-50 transition-all"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="flex-1 btn-primary py-3.5 shadow-lg shadow-indigo-500/20">
                      Add Client
                    </button>
                  </div>
                </form>
              </ScaleIn>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
