import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home2,
  Receipt1,
  Repeat,
  Profile2User,
  Element3,
  Setting2,
  HamburgerMenu,
  CloseCircle,
  DocumentText1,
  Wallet3
} from 'iconsax-reactjs';
import { ConnectKitButton } from 'connectkit';
import { useAccount } from 'wagmi';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home2 },
  { name: 'Invoices', href: '/invoices', icon: Receipt1 },
  { name: 'Subscriptions', href: '/subscriptions', icon: Repeat },
  { name: 'Clients', href: '/clients', icon: Profile2User },
  { name: 'Integrations', href: '/integrations', icon: Element3 },
  { name: 'Settings', href: '/settings', icon: Setting2 },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { isConnected } = useAccount();

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-white border border-gray-200 shadow-sm text-gray-500 hover:text-[var(--color-primary)] transition-colors"
      >
        {collapsed ? <CloseCircle size={24} /> : <HamburgerMenu size={24} />}
      </button>

      {/* Sidebar Overlay for Mobile */}
      <div
        className={cn(
          "fixed inset-0 bg-black/20 backdrop-blur-sm z-30 lg:hidden transition-opacity duration-300",
          collapsed ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setCollapsed(false)}
      />

      {/* Sidebar */}
      <div
        className={cn(
          'fixed top-0 left-0 h-screen bg-white border-r border-[#EBEBEF] z-40 transition-all duration-300 ease-in-out flex flex-col',
          collapsed ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0 lg:w-64'
        )}
      >
        {/* Logo */}
        <div className="p-8 border-b border-[#EBEBEF]">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] flex items-center justify-center group-hover:scale-110 transition-transform">
              <DocumentText1 size={20} color="#fff" variant="Bold" />
            </div>
            <span className="text-xl font-bold text-[var(--color-heading)] tracking-tight">Alto</span>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-6 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-4 py-3.5 rounded-xl font-medium text-sm transition-all duration-200 group',
                  isActive
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text)] hover:bg-gray-50 hover:text-[var(--color-heading)]'
                )}
              >
                <Icon
                  size={20}
                  variant={isActive ? "Bold" : "Linear"}
                  className={cn(
                    "transition-transform group-hover:scale-110",
                    !isActive && "text-gray-400 group-hover:text-[var(--color-heading)]"
                  )}
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User / Wallet Section */}
        <div className="p-6 border-t border-[#EBEBEF] bg-gray-50/50">
          {isConnected ? (
            <div className="w-full">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 ml-1">Wallet</p>
              <div className="willow-connect-btn-wrapper">
                {/* We style the wrapper to override some default ConnectKit styles if needed, 
                             or rely on custom theme passed to it */}
                <ConnectKitButton theme="soft" />
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100">
              <div className="flex items-center gap-2 text-[var(--color-heading)] font-bold mb-1">
                <Wallet3 size={20} className="text-[var(--color-primary)]" variant="Bold" />
                <span>Connect</span>
              </div>
              <p className="text-xs text-[var(--color-text)] mb-3">Sync your wallet to manage invoices.</p>
              <ConnectKitButton />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
