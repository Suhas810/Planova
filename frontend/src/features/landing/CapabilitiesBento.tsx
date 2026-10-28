import {
  Wallet,
  Sparkles,
  Clock,
  Users2,
  ShieldCheck,
  Layers,
  Database,
} from 'lucide-react';

export function CapabilitiesBento() {
  return (
    <section id="capabilities" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      {/* Section Header */}
      <div className="text-center space-y-3 max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-subtle border border-surface-border text-xs font-semibold text-[#7FA88A]">
          <Layers className="w-3.5 h-3.5" />
          <span>Product Capabilities</span>
        </div>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif">
          Engineered for celebration excellence
        </h2>
        <p className="text-base text-navy-700 dark:text-[#A7B2A8] leading-relaxed">
          From early napkin sketches to day-of execution, Planova unites deterministic mathematics with grounded AI assistance.
        </p>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 gap-6">
        {/* Bento 1: Large Featured Card - Decimal Financials (Span 7) */}
        <div className="lg:col-span-7 p-7 sm:p-8 rounded-2xl border border-surface-border bg-surface-card hover:border-[#7FA88A]/50 transition-all duration-300 shadow-sm flex flex-col justify-between group">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-[#24392B] text-brand-700 dark:text-[#7FA88A] flex items-center justify-center border border-brand-200 dark:border-[#7FA88A]/30">
                <Wallet className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-surface-subtle text-[#7FA88A] border border-surface-border">
                0.00 Decimal Precision
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                Exact Decimal Budgeting & Real-Time Cushion
              </h3>
              <p className="text-sm text-navy-600 dark:text-[#A7B2A8] leading-relaxed max-w-xl">
                Unlike consumer spreadsheets that suffer from floating-point drift, Planova calculates all expenses using arbitrary-precision backend decimals. Monitor planned envelopes against actual vendor invoices with zero discrepancies.
              </p>
            </div>
          </div>

          {/* Mini Interactive Preview Graphic */}
          <div className="mt-8 p-4 rounded-xl bg-surface-subtle border border-surface-border space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-navy-950 dark:text-[#F2F4EF]">
                Budget Envelope Breakdown
              </span>
              <span className="font-mono text-[#7FA88A] font-bold">100% Balanced</span>
            </div>

            <div className="w-full bg-[#101411] h-3 rounded-full overflow-hidden flex border border-surface-border/50">
              <div style={{ width: '45%' }} className="bg-[#7FA88A] h-full" title="Venue (45%)" />
              <div style={{ width: '30%' }} className="bg-[#96B9A0] h-full" title="Catering (30%)" />
              <div style={{ width: '15%' }} className="bg-[#D6B887] h-full" title="Decor & Music (15%)" />
              <div style={{ width: '10%' }} className="bg-[#3E4E41] h-full" title="Contingency Cushion (10%)" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-navy-600 dark:text-[#A7B2A8] pt-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#7FA88A]" />
                Committed: <strong className="text-[#F2F4EF] font-mono">$18,400.00</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#D6B887]" />
                Remaining Cushion: <strong className="text-[#D6B887] font-mono">$6,100.00</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Bento 2: AI Planning Studio (Span 5) */}
        <div className="lg:col-span-5 p-7 sm:p-8 rounded-2xl border border-surface-border bg-surface-card hover:border-[#7FA88A]/50 transition-all duration-300 shadow-sm flex flex-col justify-between group">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-[#24392B] text-brand-700 dark:text-[#7FA88A] flex items-center justify-center border border-brand-200 dark:border-[#7FA88A]/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#1E3325] text-[#7FA88A] border border-[#7FA88A]/30">
                AI Planning
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                AI Planning Studio
              </h3>
              <p className="text-sm text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
                Describe your celebration vision, location archetype, and guest count. Planova synthesizes realistic starting allocations, critical milestone checklists, and curated vendor questions in seconds.
              </p>
            </div>
          </div>

          {/* AI Terminal Graphic */}
          <div className="mt-6 p-4 rounded-xl bg-[#101411] border border-surface-border font-mono text-xs space-y-2">
            <div className="flex items-center gap-2 text-[#7FA88A] text-[11px]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Synthesis Output Ready</span>
            </div>
            <p className="text-[#A7B2A8] text-[11px]">
              "Generated 6 budget envelopes & 12 timed milestone checklists tailored for 120 guests."
            </p>
          </div>
        </div>

        {/* Bento 3: Milestone Countdown Tasks (Span 4) */}
        <div className="lg:col-span-4 p-7 sm:p-8 rounded-2xl border border-surface-border bg-surface-card hover:border-[#7FA88A]/50 transition-all duration-300 shadow-sm flex flex-col justify-between group">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-[#332A1D] text-amber-700 dark:text-[#D6B887] flex items-center justify-center border border-amber-200 dark:border-[#D6B887]/30">
              <Clock className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                Countdown Roadmaps
              </h3>
              <p className="text-xs text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
                Organize tasks into structured preparation phases: 6 Months Out, 3 Months, 1 Month, and Day Of. Never wonder what needs your focus this week.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-subtle border border-surface-border">
              <span className="text-[#A7B2A8]">6 Months Out</span>
              <span className="text-[#7FA88A] font-semibold text-[11px]">Venue & Leases</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-subtle border border-surface-border">
              <span className="text-[#A7B2A8]">1 Month Out</span>
              <span className="text-[#D6B887] font-semibold text-[11px]">RSVPs & Tastings</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-subtle border border-surface-border">
              <span className="text-[#A7B2A8]">Day Of Event</span>
              <span className="text-[#F2F4EF] font-semibold text-[11px]">Run-of-Show Cues</span>
            </div>
          </div>
        </div>

        {/* Bento 4: Curated Vendor Directory (Span 4) */}
        <div className="lg:col-span-4 p-7 sm:p-8 rounded-2xl border border-surface-border bg-surface-card hover:border-[#7FA88A]/50 transition-all duration-300 shadow-sm flex flex-col justify-between group">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-[#24392B] text-brand-700 dark:text-[#7FA88A] flex items-center justify-center border border-brand-200 dark:border-[#7FA88A]/30">
              <Users2 className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                Vendor & Partner Directory
              </h3>
              <p className="text-xs text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
                Centralize agreements, invoices, contacts, and communication notes. Keep track of which contracts are signed and which are pending review.
              </p>
            </div>
          </div>

          <div className="mt-6 p-3 rounded-lg bg-surface-subtle border border-surface-border flex items-center justify-between text-xs">
            <div>
              <p className="font-semibold text-[#F2F4EF]">Napa Floral Botanics</p>
              <p className="text-[11px] text-[#A7B2A8]">Confirmed • $2,700.00</p>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#1E3325] text-[#7FA88A] border border-[#7FA88A]/30">
              Confirmed
            </span>
          </div>
        </div>

        {/* Bento 5: PostgreSQL Multi-Tenant Security (Span 4) */}
        <div className="lg:col-span-4 p-7 sm:p-8 rounded-2xl border border-surface-border bg-surface-card hover:border-[#7FA88A]/50 transition-all duration-300 shadow-sm flex flex-col justify-between group">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-surface-subtle text-[#7FA88A] flex items-center justify-center border border-surface-border">
              <ShieldCheck className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                Isolated Owner Storage
              </h3>
              <p className="text-xs text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
                Every event, expense line, checklist item, and guest RSVP is cryptographically partitioned by user ID in PostgreSQL. Zero public indexing.
              </p>
            </div>
          </div>

          <div className="mt-6 p-3 rounded-lg bg-[#101411] border border-surface-border font-mono text-[11px] text-[#7FA88A] flex items-center gap-2">
            <Database className="w-4 h-4 shrink-0" />
            <span>Row-Level Ownership Enforced</span>
          </div>
        </div>
      </div>
    </section>
  );
}
