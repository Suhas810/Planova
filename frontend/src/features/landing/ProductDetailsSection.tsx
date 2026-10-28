import {
  Wallet,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export function ProductDetailsSection() {
  return (
    <section id="product-details" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-24 scroll-mt-20">
      {/* Detail 1: Budget Tracking Deep Dive */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: Text Story */}
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-subtle border border-surface-border text-xs font-semibold text-[#7FA88A]">
            <Wallet className="w-3.5 h-3.5" />
            <span>Financial Precision</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif leading-tight">
            Financial discipline built for real-world commitments
          </h2>
          <p className="text-sm sm:text-base text-navy-700 dark:text-[#A7B2A8] leading-relaxed">
            Celebration costs quickly escalate when scattered across disjointed notes and text threads. Planova brings structured categorization to every invoice, vendor quote, and tip envelope.
          </p>

          <div className="space-y-3.5 text-xs sm:text-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#7FA88A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-navy-950 dark:text-[#F2F4EF] block">
                  Deterministic Decimal Math
                </strong>
                <span className="text-navy-600 dark:text-[#A7B2A8]">
                  Zero floating point rounding approximations. All totals compute in strict decimal currency.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#7FA88A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-navy-950 dark:text-[#F2F4EF] block">
                  Planned Ceiling vs Actual Committed
                </strong>
                <span className="text-navy-600 dark:text-[#A7B2A8]">
                  Distinguish preliminary target envelopes from signed contractual commitments.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#7FA88A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-navy-950 dark:text-[#F2F4EF] block">
                  Dynamic Contingency Buffer
                </strong>
                <span className="text-navy-600 dark:text-[#A7B2A8]">
                  Always maintain an explicit emergency buffer to absorb unexpected supplier surcharges.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: UI Interface Preview */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-surface-border bg-surface-card p-6 sm:p-8 shadow-elevated space-y-6">
            <div className="flex items-center justify-between border-b border-surface-border pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#24392B] text-[#7FA88A] flex items-center justify-center border border-[#7FA88A]/30">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                    Budget Allocation & Variance
                  </h3>
                  <p className="text-[11px] text-[#A7B2A8]">
                    Real-time calculation • Solstice Garden Gala
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-[#7FA88A] px-2.5 py-1 rounded bg-[#1E3325] border border-[#7FA88A]/30">
                In Budget
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-surface-subtle border border-surface-border">
                <span className="text-[10px] font-semibold text-[#828E83] uppercase block">Ceiling</span>
                <p className="text-base sm:text-lg font-bold font-mono text-[#F2F4EF] mt-0.5">$24,500.00</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-surface-border">
                <span className="text-[10px] font-semibold text-[#828E83] uppercase block">Committed</span>
                <p className="text-base sm:text-lg font-bold font-mono text-[#7FA88A] mt-0.5">$18,400.00</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-surface-border">
                <span className="text-[10px] font-semibold text-[#828E83] uppercase block">Cushion</span>
                <p className="text-base sm:text-lg font-bold font-mono text-[#D6B887] mt-0.5">$6,100.00</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#A7B2A8]">Conservatory Venue & Grounds</span>
                  <span className="font-mono font-semibold text-[#F2F4EF]">$9,500.00 / $10,000.00</span>
                </div>
                <div className="w-full bg-[#101411] h-2 rounded-full overflow-hidden border border-surface-border/50">
                  <div className="bg-[#7FA88A] h-full w-[95%]" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#A7B2A8]">Farm-to-Table Plated Dinner</span>
                  <span className="font-mono font-semibold text-[#F2F4EF]">$6,200.00 / $7,000.00</span>
                </div>
                <div className="w-full bg-[#101411] h-2 rounded-full overflow-hidden border border-surface-border/50">
                  <div className="bg-[#7FA88A] h-full w-[88%]" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#A7B2A8]">Botanical Installations & Floral Pergola</span>
                  <span className="font-mono font-semibold text-[#F2F4EF]">$2,700.00 / $3,000.00</span>
                </div>
                <div className="w-full bg-[#101411] h-2 rounded-full overflow-hidden border border-surface-border/50">
                  <div className="bg-[#D6B887] h-full w-[90%]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detail 2: Countdown Tasks & Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: UI Interface Preview */}
        <div className="lg:col-span-7 order-2 lg:order-1">
          <div className="rounded-2xl border border-surface-border bg-surface-card p-6 sm:p-8 shadow-elevated space-y-5">
            <div className="flex items-center justify-between border-b border-surface-border pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#332A1D] text-[#D6B887] flex items-center justify-center border border-[#D6B887]/30">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                    Preparation Milestones
                  </h3>
                  <p className="text-[11px] text-[#A7B2A8]">
                    Countdown Roadmap • T-42 Days Until Solstice Gala
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-[#24392B] text-[#7FA88A] border border-[#7FA88A]/30">
                Phase 3 Active
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-surface-subtle border border-surface-border flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#7FA88A] shrink-0" />
                  <div>
                    <p className="font-semibold text-[#828E83] line-through">
                      Finalize caterer tasting & dietary menu
                    </p>
                    <span className="text-[10px] text-[#828E83]">Completed June 04</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-surface-card text-[#828E83] border border-surface-border">
                  3 Months Out
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-subtle border border-[#7FA88A]/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full border-2 border-[#D6B887] shrink-0" />
                  <div>
                    <p className="font-semibold text-[#F2F4EF]">
                      Confirm floral pergola installation schedule
                    </p>
                    <span className="text-[10px] text-[#D6B887] font-semibold">Due in 4 days • High Priority</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#332A1D] text-[#D6B887] border border-[#D6B887]/30">
                  1 Month Out
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-subtle border border-surface-border flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full border-2 border-surface-border shrink-0" />
                  <div>
                    <p className="font-semibold text-[#F2F4EF]">
                      Dispatch digital RSVP portal link to 120 guests
                    </p>
                    <span className="text-[10px] text-[#A7B2A8]">Due in 11 days • Medium Priority</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-surface-card text-[#A7B2A8] border border-surface-border">
                  1 Month Out
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Text Story */}
        <div className="lg:col-span-5 space-y-6 order-1 lg:order-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-subtle border border-surface-border text-xs font-semibold text-[#D6B887]">
            <Clock className="w-3.5 h-3.5" />
            <span>Milestone Engineering</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif leading-tight">
            Preparation roadmaps that keep everyone aligned
          </h2>
          <p className="text-sm sm:text-base text-navy-700 dark:text-[#A7B2A8] leading-relaxed">
            Planning is not a giant monolithic to-do list. Planova breaks your preparation into distinct countdown phases so you execute the right tasks at the right time.
          </p>

          <div className="space-y-3.5 text-xs sm:text-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#7FA88A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-navy-950 dark:text-[#F2F4EF] block">
                  Phased Countdown Milestones
                </strong>
                <span className="text-navy-600 dark:text-[#A7B2A8]">
                  From 6 months before the date down to run-of-show cues on the day of the event.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#7FA88A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-navy-950 dark:text-[#F2F4EF] block">
                  Batch AI Plan Import
                </strong>
                <span className="text-navy-600 dark:text-[#A7B2A8]">
                  Generated checklists can be imported directly into your workspace with a single click.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#7FA88A] shrink-0 mt-0.5" />
              <div>
                <strong className="text-navy-950 dark:text-[#F2F4EF] block">
                  Granular Task Editing
                </strong>
                <span className="text-navy-600 dark:text-[#A7B2A8]">
                  Edit titles, due dates, and priorities independently without regenerating your whole plan.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
