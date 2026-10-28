import {
  ShieldCheck,
  FileCheck2,
  Lock,
  Cpu,
  Info,
} from 'lucide-react';

export function ResponsibleAiSection() {
  return (
    <section id="responsible-ai" className="py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto scroll-mt-20">
      <div className="rounded-2xl border border-surface-border bg-surface-card p-8 sm:p-12 shadow-elevated space-y-8 relative overflow-hidden">
        {/* Subtle accent border glow */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#7FA88A] to-transparent" />

        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-subtle border border-surface-border text-xs font-semibold text-[#7FA88A]">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Honest Technical Standards</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif">
            Estimates, not guarantees. <br className="hidden sm:inline" />
            Clear boundaries for AI in event planning.
          </h2>

          <p className="text-sm text-navy-700 dark:text-[#A7B2A8] leading-relaxed">
            We believe artificial intelligence should empower planners with structure and creative inspiration—not make false promises about vendor pricing or live availability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 text-xs">
          <div className="p-5 rounded-xl bg-surface-subtle border border-surface-border space-y-3">
            <div className="w-9 h-9 rounded-lg bg-[#24392B] text-[#7FA88A] flex items-center justify-center border border-[#7FA88A]/30">
              <Cpu className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
              Estimates vs Verified Invoices
            </h3>
            <p className="text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
              AI-generated figures are baseline estimates for scoping. Actual contracts, catering minimums, and venue fees must be confirmed directly with vendors.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-surface-subtle border border-surface-border space-y-3">
            <div className="w-9 h-9 rounded-lg bg-[#24392B] text-[#7FA88A] flex items-center justify-center border border-[#7FA88A]/30">
              <Lock className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
              Zero Fabricated Claims
            </h3>
            <p className="text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
              Planova never fabricates vendor availability, synthetic customer reviews, or automated bookings. You remain in complete control of all agreements.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-surface-subtle border border-surface-border space-y-3">
            <div className="w-9 h-9 rounded-lg bg-[#24392B] text-[#7FA88A] flex items-center justify-center border border-[#7FA88A]/30">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
              Hosted Intelligence Service
            </h3>
            <p className="text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
              Inference is powered by our hosted <strong className="text-[#F2F4EF]">AI Planning Service</strong>. Private user data and credentials remain strictly on the backend.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#101411] border border-surface-border/80 flex items-center justify-between gap-4 text-[11px] text-[#A7B2A8]">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#7FA88A] shrink-0" />
            <span>
              All monetary calculations are performed deterministically in backend application code using PostgreSQL decimal arithmetic.
            </span>
          </div>
          <span className="font-mono text-[#7FA88A] shrink-0 font-semibold">Strict Decimals</span>
        </div>
      </div>
    </section>
  );
}
