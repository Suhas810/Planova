import {
  Compass,
  Sparkles,
  SlidersHorizontal,
  CheckCircle2,
} from 'lucide-react';

export function WorkflowSection() {
  const steps = [
    {
      num: '01',
      title: 'Define the Scope',
      subtitle: 'Anchor the Foundation',
      desc: 'Set the celebration format, target date, guest ceiling, location aesthetic, and total budget envelope.',
      icon: Compass,
      tag: 'Event Scoping',
    },
    {
      num: '02',
      title: 'Synthesize Starting Plan',
      subtitle: 'AI Blueprint Generation',
      desc: 'AI Planning drafts proportional category allocations, crucial vendor questions, and countdown milestones.',
      icon: Sparkles,
      tag: 'AI Studio',
    },
    {
      num: '03',
      title: 'Refine Tasks & Budget',
      subtitle: 'Granular Customization',
      desc: 'Adjust individual line items and checklist milestones with precision. Never forced into full regenerations.',
      icon: SlidersHorizontal,
      tag: 'Precision Editing',
    },
    {
      num: '04',
      title: 'Coordinate the Celebration',
      subtitle: 'Flawless Execution',
      desc: 'Monitor vendor arrivals, verify contractual invoices, track guest RSVPs, and celebrate with calm assurance.',
      icon: CheckCircle2,
      tag: 'Day-Of Mastery',
    },
  ];

  return (
    <section id="workflow" className="py-24 px-4 sm:px-6 lg:px-8 border-y border-surface-border bg-surface-subtle/50 scroll-mt-20">
      <div className="max-w-7xl mx-auto space-y-16">
        {/* Section Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-card border border-surface-border text-xs font-semibold text-[#7FA88A]">
            <span>Four Stages to Calm Execution</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif">
            How Planova turns chaos into clarity
          </h2>
          <p className="text-base text-navy-700 dark:text-[#A7B2A8] leading-relaxed">
            A structured progression that balances creative inspiration with deterministic financial and timeline control.
          </p>
        </div>

        {/* Steps Grid with progressive visual connector */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="p-6 rounded-2xl bg-surface-card border border-surface-border hover:border-[#7FA88A]/60 transition-all duration-300 shadow-sm flex flex-col justify-between space-y-6 group relative"
              >
                {/* Step Top Row */}
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold font-serif text-[#7FA88A] block">
                    {step.num}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-surface-subtle text-[#7FA88A] flex items-center justify-center border border-surface-border group-hover:bg-[#24392B] group-hover:border-[#7FA88A]/30 transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                {/* Step Content */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-[#D6B887] uppercase tracking-wider block">
                    {step.subtitle}
                  </span>
                  <h3 className="text-lg font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                    {step.title}
                  </h3>
                  <p className="text-xs text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                {/* Tag pill */}
                <div className="pt-2 border-t border-surface-border/60">
                  <span className="text-[10px] font-mono font-medium text-navy-600 dark:text-[#828E83]">
                    {step.tag}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
