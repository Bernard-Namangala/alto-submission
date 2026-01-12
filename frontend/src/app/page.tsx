'use client';

import Link from 'next/link';
import {
  ArrowRight2,
  DocumentText1,
  MoneyRecive,
  SecuritySafe,
  Code1,
  TickCircle,
  Wallet3,
  Heart,
  Flash,
  Star1,
  Global
} from 'iconsax-reactjs';
import { BlurReveal, CrazyScrollCard, Parallax, ScaleIn, VelocityScroll } from '@/components/animations';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] font-[family-name:var(--font-figtree)]">

      {/* Radial Glow Background */}
      <div className="hero-glow" />

      {/* Floating Pill Navbar */}
      <nav className="nav-pill backdrop-blur-3xl border-white/40 shadow-xl" style={{ position: 'sticky', top: '32px', zIndex: 100 }}>
        <Link href="/" className="flex items-center gap-2 px-1">
          <div className="w-8 h-8 rounded-full bg-[var(--color-primary)] flex items-center justify-center shadow-xs shadow-indigo-500/20">
            <DocumentText1 size={18} color="#fff" variant="Bold" />
          </div>
          <span className="font-bold text-lg text-[var(--color-heading)] tracking-tight">Alto</span>
        </Link>

        <div className="hidden md:flex items-center gap-2">
          <Link href="#features" className="nav-item hover:scale-105 transition-transform">Features</Link>
          <Link href="#how-it-works" className="nav-item hover:scale-105 transition-transform">How it Works</Link>
          <Link href="/docs" className="nav-item hover:scale-105 transition-transform">Docs</Link>
        </div>

        <div className="flex items-center gap-3 pr-1">
          <Link href="/auth" className="btn-primary !py-2.5 !px-6 !text-sm">
            Login
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-24 pb-16">
        <div className="container-custom text-center relative z-10">

          <ScaleIn delay={0.2}>
            <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm border border-[var(--accent-purple)] px-5 py-2.5 rounded-full mb-10 animate-fade-in-up">
              <span className="text-sm font-bold text-[var(--color-heading)] tracking-wide uppercase text-[11px]">
                Automated Invoice Payments
              </span>
            </div>
          </ScaleIn>

          <BlurReveal delay={0.3}>
            <h1 className="text-6xl md:text-8xl font-bold leading-[1.05] tracking-tight mb-8 text-balance max-w-5xl mx-auto drop-shadow-sm">
              Invoices that <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-primary)] to-[#8b5cf6] relative inline-block pb-2">
                pay themselves
              </span>
            </h1>
          </BlurReveal>

          <BlurReveal delay={0.5}>
            <p className="text-xl md:text-2xl text-[var(--color-text)] leading-relaxed mb-12 max-w-2xl mx-auto text-balance font-medium">
              Create invoices, connect to GitHub or Jira, and get paid automatically
              when work is complete. No more chasing payments.
            </p>
          </BlurReveal>

          <BlurReveal delay={0.7} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-24">
            <Link href="/auth" className="btn-primary transform hover:scale-105 transition-transform duration-300 shadow-xl shadow-indigo-500/20">
              Start for free
              <ArrowRight2 size={20} />
            </Link>
            <Link href="#how-it-works" className="btn-secondary transform hover:scale-105 transition-transform duration-300">
              See how it works
            </Link>
          </BlurReveal>
        </div>
      </section>


      {/* Features Grid */}
      <section id="features" className="section-spacing relative">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <ScaleIn><span className="badge-pill badge-purple mb-6 inline-block">Superpowers</span></ScaleIn>
            <BlurReveal>
              <h2 className="text-5xl md:text-6xl mb-8 font-bold tracking-tight">
                Everything you need for <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-primary)] to-purple-600">automated payments</span>
              </h2>
            </BlurReveal>
            <BlurReveal delay={0.2}>
              <p className="text-xl text-[var(--color-text)] leading-relaxed">
                Connect your tools, set your conditions, and let Alto handle the rest.
                Built for the future of work.
              </p>
            </BlurReveal>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <BlurReveal delay={0.1}>
              <div className="willow-card group hover:bg-gradient-to-b hover:from-white hover:to-indigo-50/50">
                <div className="w-16 h-16 rounded-[20px] bg-[var(--accent-teal)] flex items-center justify-center mb-8 text-[#2D7A78] group-hover:scale-110 transition-transform duration-300">
                  <Code1 size={32} variant="Bold" />
                </div>
                <h3 className="text-2xl font-bold mb-4">GitHub Integration</h3>
                <p className="text-[var(--color-text)] mb-8 leading-relaxed text-lg">
                  Connect to GitHub and auto-release payments when PRs are merged.
                  No more waiting for manual approvals.
                </p>
                <div className="mt-auto pt-8 border-t border-[rgba(0,0,0,0.04)]">
                  <button className="text-[var(--color-primary)] font-bold flex items-center gap-2 group-hover:gap-3 transition-all text-sm uppercase tracking-wide">
                    Learn more <ArrowRight2 size={16} />
                  </button>
                </div>
              </div>
            </BlurReveal>

            {/* Feature 2 */}
            <BlurReveal delay={0.3}>
              <div className="willow-card group hover:bg-gradient-to-b hover:from-white hover:to-orange-50/50">
                <div className="w-16 h-16 rounded-[20px] bg-[var(--accent-orange)] flex items-center justify-center mb-8 text-[#9E6523] group-hover:scale-110 transition-transform duration-300">
                  <SecuritySafe size={32} variant="Bold" />
                </div>
                <h3 className="text-2xl font-bold mb-4">Secure Escrow</h3>
                <p className="text-[var(--color-text)] mb-8 leading-relaxed text-lg">
                  Funds are locked in smart contract escrow. Guaranteed payment
                  for contractors, security for clients.
                </p>
                <div className="mt-auto pt-8 border-t border-[rgba(0,0,0,0.04)]">
                  <button className="text-[var(--color-primary)] font-bold flex items-center gap-2 group-hover:gap-3 transition-all text-sm uppercase tracking-wide">
                    Learn more <ArrowRight2 size={16} />
                  </button>
                </div>
              </div>
            </BlurReveal>

            {/* Feature 3 */}
            <BlurReveal delay={0.5}>
              <div className="willow-card group hover:bg-gradient-to-b hover:from-white hover:to-purple-50/50">
                <div className="w-16 h-16 rounded-[20px] bg-[var(--accent-purple)] flex items-center justify-center mb-8 text-[#6B4E85] group-hover:scale-110 transition-transform duration-300">
                  <Wallet3 size={32} variant="Bold" />
                </div>
                <h3 className="text-2xl font-bold mb-4">NFT Receipts</h3>
                <p className="text-[var(--color-text)] mb-8 leading-relaxed text-lg">
                  Every invoice becomes an NFT. Build on-chain proof of your
                  work history and reputation.
                </p>
                <div className="mt-auto pt-8 border-t border-[rgba(0,0,0,0.04)]">
                  <button className="text-[var(--color-primary)] font-bold flex items-center gap-2 group-hover:gap-3 transition-all text-sm uppercase tracking-wide">
                    Learn more <ArrowRight2 size={16} />
                  </button>
                </div>
              </div>
            </BlurReveal>
          </div>
        </div>
      </section>

      {/* How It Works - Split Layout */}
      <section id="how-it-works" className="section-spacing bg-[var(--bg-secondary)] relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[radial-gradient(circle,rgba(235,210,255,0.4)_0%,rgba(255,255,255,0)_70%)] pointer-events-none" />

        <div className="container-custom relative z-10">
          <div className="grid lg:grid-cols-2 gap-20 items-center">

            <BlurReveal className="space-y-10">
              <span className="badge-pill badge-teal mb-8 inline-block">Workflow</span>
              <h2 className="text-5xl md:text-6xl mb-8 font-bold">
                Three simple steps <br /> to automation
              </h2>
              <p className="text-xl text-[var(--color-text)] mb-14">
                Set it up once, and never chase a payment again.
              </p>

              <div className="space-y-10">
                {/* Step 1 */}
                <div className="flex gap-8 group">
                  <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-white border border-indigo-100 flex items-center justify-center font-bold text-[var(--color-primary)] text-xl group-hover:scale-110 transition-transform duration-300">
                    1
                  </div>
                  <div>
                    <h4 className="text-2xl font-bold mb-2 text-[#373667]">Create Invoice</h4>
                    <p className="text-[var(--color-text)] text-lg">Set amount, due date, and payment conditions. Your invoice becomes an NFT on the blockchain.</p>
                  </div>
                </div>
                {/* Step 2 */}
                <div className="flex gap-8 group">
                  <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-white border border-indigo-100 flex items-center justify-center font-bold text-[var(--color-primary)] text-xl group-hover:scale-110 transition-transform duration-300">
                    2
                  </div>
                  <div>
                    <h4 className="text-2xl font-bold mb-2 text-[#373667]">Client Funds Escrow</h4>
                    <p className="text-[var(--color-text)] text-lg">Your client deposits funds into a secure smart contract. Both parties see the locked funds.</p>
                  </div>
                </div>
                {/* Step 3 */}
                <div className="flex gap-8 group">
                  <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-white border border-indigo-100 flex items-center justify-center font-bold text-[var(--color-primary)] text-xl group-hover:scale-110 transition-transform duration-300">
                    3
                  </div>
                  <div>
                    <h4 className="text-2xl font-bold mb-2 text-[#373667]">Work Complete → Get Paid</h4>
                    <p className="text-[var(--color-text)] text-lg">When your PR merges or task completes, payment is automatically released to your wallet.</p>
                  </div>
                </div>
              </div>
            </BlurReveal>

            <Parallax offset={40} className="relative">
              <div className="bg-white p-8 rounded-[48px] transform rotate-2 hover:rotate-0 transition-transform duration-700 border border-white/50 backdrop-blur-sm relative overflow-hidden min-h-[600px] flex items-center justify-center">

                {/* Abstract Representation of Flow */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(240,240,255,1),rgba(255,255,255,0))]" />

                <div className="relative z-10 grid gap-8 w-full max-w-sm">
                  {/* Card 1: GitHub */}
                  <div className="bg-gray-900 text-white p-6 rounded-3xl transform -translate-x-4">
                    <div className="flex items-center gap-3 mb-4">
                      <Code1 size={24} variant="Bold" className="text-white" />
                      <div className="font-mono text-sm">github.com/alto/repo</div>
                    </div>
                    <div className="h-2 w-20 bg-gray-700 rounded mb-2"></div>
                    <div className="h-2 w-32 bg-gray-700 rounded mb-4"></div>
                    <div className="flex items-center gap-2 text-green-400 text-xs font-bold bg-green-400/10 px-3 py-1 rounded-full w-fit">
                      <TickCircle size={14} variant="Bold" /> Merged
                    </div>
                  </div>

                  {/* Connector */}
                  <div className="h-12 w-1 bg-gray-200 mx-auto -my-4 relative z-0"></div>

                  {/* Card 2: Alto Logic */}
                  <div className="bg-white border border-indigo-100 p-6 rounded-3xl transform translate-x-4 relative z-10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] flex items-center justify-center">
                          <DocumentText1 size={16} color="#fff" />
                        </div>
                        <div className="font-bold text-gray-800">Trigger Detected</div>
                      </div>
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    </div>
                    <div className="text-sm text-gray-500">Releasing <strong>5,000 MNEE</strong> from Escrow...</div>
                  </div>

                  {/* Connector */}
                  <div className="h-12 w-1 bg-gray-200 mx-auto -my-4 relative z-0"></div>

                  {/* Card 3: Wallet */}
                  <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-3xl transform -translate-x-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white shadow-md">
                        <Wallet3 size={24} variant="Bold" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-500">Payment Received</div>
                        <div className="text-xl font-bold text-gray-900 flex items-center gap-1">
                          + 5,000.00 <span className="text-sm text-gray-400">MNEE</span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
              {/* Decorative elements */}
              <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-[var(--accent-orange)] rounded-full blur-3xl opacity-40 -z-10" />
              <div className="absolute top-10 -right-10 w-40 h-40 bg-[var(--accent-purple)] rounded-full blur-3xl opacity-40 -z-10" />
            </Parallax>

          </div>
        </div>
      </section>

      {/* Feature Highlight Cards */}
      <section className="section-spacing">
        <div className="container-custom">
          <div className="grid md:grid-cols-2 gap-12">

            {/* Card 1 */}
            <BlurReveal delay={0.2}>
              <div className="willow-card !p-14 flex flex-col items-start relative overflow-hidden group min-h-[400px]">
                <div className="relative z-10">
                  <div className="w-16 h-16 rounded-[24px] bg-[var(--accent-teal)] flex items-center justify-center mb-8 text-[#2D7A78]">
                    <TickCircle size={32} variant="Bold" />
                  </div>
                  <h3 className="text-4xl font-bold mb-4">100% Guaranteed</h3>
                  <p className="text-[var(--color-text)] mb-8 max-w-sm text-lg leading-relaxed">
                    Funds are locked in audited smart contracts. Release is automatic when conditions are met.
                  </p>
                </div>
                <div className="absolute -right-10 -bottom-10 opacity-5 group-hover:scale-110 transition-transform duration-700 rotate-12">
                  <SecuritySafe size={300} />
                </div>
              </div>
            </BlurReveal>

            {/* Card 2 */}
            <BlurReveal delay={0.4}>
              <div className="willow-card !p-14 flex flex-col items-start relative overflow-hidden group min-h-[400px]">
                <div className="relative z-10">
                  <div className="w-16 h-16 rounded-[24px] bg-[var(--accent-purple)] flex items-center justify-center mb-8 text-[#6B4E85]">
                    <MoneyRecive size={32} variant="Bold" />
                  </div>
                  <h3 className="text-4xl font-bold mb-4">Portable Reputation</h3>
                  <p className="text-[var(--color-text)] mb-8 max-w-sm text-lg leading-relaxed">
                    Paid invoices transfer to your wallet as NFTs. Build verifiable proof of your work history.
                  </p>
                </div>
                <div className="absolute -right-10 -bottom-10 opacity-5 group-hover:scale-110 transition-transform duration-700 rotate-12">
                  <Wallet3 size={300} />
                </div>
              </div>
            </BlurReveal>

          </div>
        </div>
      </section>

      {/* CTA Section - IMPROVED */}
      <section className="py-32 relative overflow-hidden">
        {/* Background Mesh */}
        <div className="absolute inset-0 bg-[var(--color-heading)]" />
        <div className="absolute top-0 left-0 w-full h-full bg-[url('/grid-pattern.svg')] opacity-10" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-[radial-gradient(circle,rgba(99,102,241,0.3)_0%,rgba(0,0,0,0)_70%)] pointer-events-none" />

        <div className="container-custom relative z-10 text-center">
          <BlurReveal>
            <h2 className="text-5xl md:text-7xl font-bold text-white mb-8 tracking-tight">
              <span className="text-white">Ready to get paid <br /></span>
              <span className="text-white">automatically?</span>
            </h2>
          </BlurReveal>

          <BlurReveal delay={0.2}>
            <p className="text-xl text-[rgba(255,255,255,0.8)] mb-12 max-w-2xl mx-auto leading-relaxed">
              Join thousands of freelancers and agencies using Alto to automate
              their invoice payments.
            </p>
          </BlurReveal>

          <ScaleIn delay={0.3} className="flex flex-col sm:flex-row justify-center gap-6">
            <Link href="/auth" className="bg-white text-[var(--color-heading)] px-10 py-5 rounded-full font-bold text-lg hover:bg-gray-100 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 flex items-center justify-center gap-3">
              Create Free Account
              <ArrowRight2 size={20} />
            </Link>
            <Link href="/demo" className="bg-white/10 border border-white/20 backdrop-blur-md text-white px-10 py-5 rounded-full font-bold text-lg hover:bg-white/20 transition-all flex items-center justify-center">
              Schedule Demo
            </Link>
          </ScaleIn>
        </div>
      </section>

      {/* Footer - FUN & MINIMAL */}
      <footer className="footer-fun bg-white">
        <div className="container-custom">
          <div className="flex flex-col items-center gap-8">

            {/* Logo */}
            <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary)] flex items-center justify-center transform hover:rotate-12 transition-transform duration-300">
              <DocumentText1 size={24} color="#fff" variant="Bold" />
            </div>

            {/* Fun Message */}
            <div className="text-center">
              <h3 className="text-lg font-bold text-[var(--color-heading)] mb-2">Alto | Made with <Heart size={16} variant="Bold" color="#ef4444" className="inline align-middle mx-1 animate-pulse" /></h3>
              <p className="text-[var(--color-text)] opacity-70 mb-6">Building the future of work during coffee breaks.</p>

              <div className="flex items-center justify-center gap-6">
                <Link href="#" className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                  <Global size={20} />
                </Link>
                <Link href="#" className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                  <Code1 size={20} />
                </Link>
              </div>
            </div>

            <div className="text-xs text-gray-300 font-mono mt-4">
              © 2026 ALTO PROTOCOL
            </div>

          </div>
        </div>
      </footer>

    </div>
  );
}
