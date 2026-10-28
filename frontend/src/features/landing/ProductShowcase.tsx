import { useState } from 'react';
import {
  Wallet,
  Clock,
  Sparkles,
  CheckCircle2,
  Circle,
  Shield,
} from 'lucide-react';

interface ShowcaseTask {
  id: string;
  title: string;
  phase: string;
  dueText: string;
  priority: 'High' | 'Medium' | 'Low';
  completed: boolean;
}

export function ProductShowcase() {
  const [activeTab, setActiveTab] = useState<'overview' | 'budget' | 'timeline' | 'vendors' | 'ai'>('overview');

  // Interactive task state within showcase so users can click and see live updates
  const [tasks, setTasks] = useState<ShowcaseTask[]>([
    {
      id: 'task-1',
      title: 'Secure conservatory venue lease & deposit',
      phase: '6 Months Out',
      dueText: 'Completed May 12',
      priority: 'High',
      completed: true,
    },
    {
      id: 'task-2',
      title: 'Confirm seasonal plated catering tasting',
      phase: '3 Months Out',
      dueText: 'Completed Jun 04',
      priority: 'High',
      completed: true,
    },
    {
      id: 'task-3',
      title: 'Finalize floral installation color palette',
      phase: '1 Month Out',
      dueText: 'Due in 4 days',
      priority: 'High',
      completed: false,
    },
    {
      id: 'task-4',
      title: 'Dispatch digital invitations & RSVP portal',
      phase: '1 Month Out',
      dueText: 'Due in 11 days',
      priority: 'Medium',
      completed: false,
    },
    {
      id: 'task-5',
      title: 'Review acoustic quartet equipment rider',
      phase: '1 Week Out',
      dueText: 'Due in 24 days',
      priority: 'Low',
      completed: false,
    },
  ]);

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const taskProgress = Math.round((completedCount / tasks.length) * 100);

  // Budget category items
  const budgetCategories = [
    { name: 'Venue & Conservatory Grounds', allocated: 9500, percent: 38.8, color: 'bg-[#7FA88A]' },
    { name: 'Artisan Seasonal Catering', allocated: 6200, percent: 25.3, color: 'bg-[#96B9A0]' },
    { name: 'Floral Architecture & Lighting', allocated: 2700, percent: 11.0, color: 'bg-[#D6B887]' },
    { name: 'Photography & Documentary', allocated: 2400, percent: 9.8, color: 'bg-[#828E83]' },
    { name: 'Acoustic Quartet & Audio', allocated: 1800, percent: 7.3, color: 'bg-[#52946D]' },
    { name: 'Contingency Reserve Cushion', allocated: 1900, percent: 7.8, color: 'bg-[#3E4E41]' },
  ];

  const totalCeiling = 24500;
  const totalCommitted = 18400;
  const remainingCushion = totalCeiling - totalCommitted;

  return (
    <div className="w-full rounded-2xl border border-surface-border bg-surface-card shadow-2xl overflow-hidden transition-all duration-300">
      {/* Top Application Header Bar */}
      <div className="px-4 sm:px-6 py-3.5 bg-surface-subtle border-b border-surface-border flex flex-wrap items-center justify-between gap-3">
        {/* Window dots & Active Event title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <div className="w-2.5 h-2.5 rounded-full bg-[#303A32] border border-[#7FA88A]/30" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#303A32] border border-[#7FA88A]/30" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#303A32] border border-[#7FA88A]/30" />
          </div>
          <div className="h-4 w-px bg-surface-border hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-navy-950 dark:text-[#F2F4EF] font-serif tracking-wide">
              Solstice Garden Gala 2026
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#1E3325] text-[#7FA88A] border border-[#7FA88A]/30">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7FA88A] animate-pulse" />
              Active Workspace
            </span>
          </div>
        </div>

        {/* Event Scope Metadata */}
        <div className="hidden lg:flex items-center gap-3 text-xs text-navy-600 dark:text-[#A7B2A8]">
          <span>Saturday, June 20, 2026</span>
          <span>•</span>
          <span>Napa Valley Conservatory</span>
          <span>•</span>
          <span className="font-semibold text-navy-950 dark:text-[#F2F4EF]">120 Guests</span>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex items-center gap-1 bg-surface-card p-1 rounded-lg border border-surface-border w-full sm:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-brand-600 text-white dark:bg-[#24392B] dark:text-[#7FA88A] dark:border dark:border-[#7FA88A]/40 shadow-xs'
                : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF]'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('budget')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'budget'
                ? 'bg-brand-600 text-white dark:bg-[#24392B] dark:text-[#7FA88A] dark:border dark:border-[#7FA88A]/40 shadow-xs'
                : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF]'
            }`}
          >
            Budget Studio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'timeline'
                ? 'bg-brand-600 text-white dark:bg-[#24392B] dark:text-[#7FA88A] dark:border dark:border-[#7FA88A]/40 shadow-xs'
                : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF]'
            }`}
          >
            Countdown Tasks
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('vendors')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'vendors'
                ? 'bg-brand-600 text-white dark:bg-[#24392B] dark:text-[#7FA88A] dark:border dark:border-[#7FA88A]/40 shadow-xs'
                : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF]'
            }`}
          >
            Vendors
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'ai'
                ? 'bg-brand-600 text-white dark:bg-[#24392B] dark:text-[#7FA88A] dark:border dark:border-[#7FA88A]/40 shadow-xs'
                : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Blueprint
          </button>
        </div>
      </div>

      {/* Main Tab Content Area */}
      <div className="p-5 sm:p-7 space-y-6">
        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            {/* Top Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-1">
                <span className="text-[11px] font-semibold text-navy-600 dark:text-[#828E83] uppercase tracking-wider block">
                  Budget Ceiling
                </span>
                <p className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] font-mono">
                  ${totalCeiling.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
                <span className="text-[11px] text-navy-600 dark:text-[#A7B2A8]">Exact decimal envelope</span>
              </div>

              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-1">
                <span className="text-[11px] font-semibold text-navy-600 dark:text-[#828E83] uppercase tracking-wider block">
                  Committed Funds
                </span>
                <p className="text-xl sm:text-2xl font-bold text-[#7FA88A] font-mono">
                  ${totalCommitted.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
                <span className="text-[11px] text-navy-600 dark:text-[#A7B2A8]">75.1% allocated</span>
              </div>

              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-1">
                <span className="text-[11px] font-semibold text-navy-600 dark:text-[#828E83] uppercase tracking-wider block">
                  Remaining Cushion
                </span>
                <p className="text-xl sm:text-2xl font-bold text-[#D6B887] font-mono">
                  ${remainingCushion.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
                <span className="text-[11px] text-navy-600 dark:text-[#A7B2A8]">Available buffer</span>
              </div>

              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-1">
                <span className="text-[11px] font-semibold text-navy-600 dark:text-[#828E83] uppercase tracking-wider block">
                  Checklist Progress
                </span>
                <p className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF]">
                  {completedCount} of {tasks.length} ({taskProgress}%)
                </p>
                <span className="text-[11px] text-navy-600 dark:text-[#A7B2A8]">Interactive items</span>
              </div>
            </div>

            {/* Split Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Left Column: Category Progress Bars */}
              <div className="lg:col-span-2 p-5 rounded-xl border border-surface-border bg-surface-subtle space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#7FA88A]" />
                    <h3 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                      Budget Allocation Breakdown
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-[#7FA88A]">Decimal Exact</span>
                </div>

                {/* Progress bar stack */}
                <div className="w-full bg-[#101411] h-3.5 rounded-full overflow-hidden flex border border-surface-border/60">
                  {budgetCategories.map((cat, idx) => (
                    <div
                      key={idx}
                      style={{ width: `${cat.percent}%` }}
                      className={`${cat.color} h-full transition-all duration-500`}
                      title={`${cat.name}: $${cat.allocated}`}
                    />
                  ))}
                </div>

                {/* Category details list */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {budgetCategories.slice(0, 4).map((cat, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-surface-card border border-surface-border text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${cat.color}`} />
                        <span className="font-medium text-navy-800 dark:text-[#A7B2A8] truncate max-w-[130px] sm:max-w-[150px]">
                          {cat.name}
                        </span>
                      </div>
                      <span className="font-bold text-navy-950 dark:text-[#F2F4EF] font-mono">
                        ${cat.allocated.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Upcoming Countdown Alerts */}
              <div className="p-5 rounded-xl border border-surface-border bg-surface-subtle space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#D6B887]" />
                    <h3 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                      Next Milestones
                    </h3>
                  </div>
                  <span className="text-xs text-navy-600 dark:text-[#828E83]">T-42 days</span>
                </div>

                <div className="space-y-2.5 text-xs">
                  {tasks.slice(2, 5).map((t) => (
                    <div
                      key={t.id}
                      onClick={() => toggleTask(t.id)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer flex items-start gap-2.5 ${
                        t.completed
                          ? 'bg-surface-card/60 border-surface-border opacity-70'
                          : 'bg-surface-card border-surface-border hover:border-[#7FA88A]/50'
                      }`}
                    >
                      {t.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#7FA88A] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#D6B887] shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold text-navy-950 dark:text-[#F2F4EF] ${t.completed ? 'line-through text-[#828E83]' : ''}`}>
                          {t.title}
                        </p>
                        <p className="text-[11px] text-[#D6B887] mt-0.5">{t.dueText}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. BUDGET STUDIO TAB */}
        {activeTab === 'budget' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
              <div>
                <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                  Deterministic Decimal Budgeting
                </h3>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  Zero floating point rounding errors. Track estimated ceilings, actual committed vendor invoices, and contingency.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#24392B] text-[#7FA88A] border border-[#7FA88A]/30">
                  PostgreSQL Numeric(12,2)
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {budgetCategories.map((cat, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-navy-950 dark:text-[#F2F4EF]">
                      {cat.name}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-navy-600 dark:text-[#828E83]">
                        {cat.percent}% allocation
                      </span>
                      <span className="font-mono font-bold text-navy-950 dark:text-[#F2F4EF]">
                        ${cat.allocated.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-[#101411] h-2.5 rounded-full overflow-hidden border border-surface-border/60">
                    <div
                      style={{ width: `${cat.percent * 2}%` }}
                      className={`${cat.color} h-full transition-all duration-700`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-surface-card border border-surface-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#7FA88A]">
                <Shield className="w-4 h-4" />
                <span className="font-semibold">Precision Check Passed</span>
                <span className="text-navy-600 dark:text-[#828E83]">— $18,400.00 allocated + $6,100.00 buffer = $24,500.00</span>
              </div>
              <span className="text-[11px] font-mono text-[#D6B887]">Exact Variance: $0.00</span>
            </div>
          </div>
        )}

        {/* 3. COUNTDOWN TASKS TAB */}
        {activeTab === 'timeline' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
              <div>
                <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                  Countdown Milestone Roadmaps
                </h3>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  Click any checkbox below to simulate marking tasks complete. Real workspaces sync directly with PostgreSQL.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#24392B] text-[#7FA88A] border border-[#7FA88A]/30">
                  {completedCount} Completed
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                    task.completed
                      ? 'bg-surface-subtle/50 border-surface-border opacity-70'
                      : 'bg-surface-subtle border-surface-border hover:border-[#7FA88A]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      aria-label={`Toggle ${task.title}`}
                      className="shrink-0 focus:outline-none"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-[#7FA88A]" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#828E83] hover:text-[#7FA88A] transition-colors" />
                      )}
                    </button>
                    <div>
                      <p className={`text-xs sm:text-sm font-semibold text-navy-950 dark:text-[#F2F4EF] ${task.completed ? 'line-through text-[#828E83]' : ''}`}>
                        {task.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-navy-600 dark:text-[#828E83]">
                        <span>{task.phase}</span>
                        <span>•</span>
                        <span className={task.completed ? 'text-[#7FA88A]' : 'text-[#D6B887]'}>{task.dueText}</span>
                      </div>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider shrink-0 ${
                    task.priority === 'High'
                      ? 'bg-amber-100 dark:bg-[#332A1D] text-amber-800 dark:text-[#D6B887] border border-[#D6B887]/30'
                      : 'bg-surface-card text-[#828E83] border border-surface-border'
                  }`}>
                    {task.priority} Priority
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. VENDORS TAB */}
        {activeTab === 'vendors' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
              <div>
                <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                  Curated Vendor Directory
                </h3>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  Track contract statuses, payment installments, and direct points of contact.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#24392B] text-[#7FA88A] border border-[#7FA88A]/30">
                4 Engaged Partners
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                    Napa Floral Botanics
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1E3325] text-[#7FA88A] border border-[#7FA88A]/30">
                    Confirmed
                  </span>
                </div>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  Pergola installation, custom botanical centerpieces, and bridal bouquet.
                </p>
                <div className="pt-2 flex items-center justify-between text-xs border-t border-surface-border/70 font-mono">
                  <span className="text-[#828E83]">Agreed Contract:</span>
                  <span className="font-bold text-[#F2F4EF]">$2,700.00</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                    Artisan Seasonal Catering
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#332A1D] text-[#D6B887] border border-[#D6B887]/30">
                    Contract Review
                  </span>
                </div>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  Plated 3-course organic dinner with wine pairing and vegan alternatives.
                </p>
                <div className="pt-2 flex items-center justify-between text-xs border-t border-surface-border/70 font-mono">
                  <span className="text-[#828E83]">Estimated Total:</span>
                  <span className="font-bold text-[#F2F4EF]">$6,200.00</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                    Aura Acoustic Quartet
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#202821] text-[#A7B2A8] border border-[#303A32]">
                    Proposal Sent
                  </span>
                </div>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  3-hour live performance for arrival reception and dinner service.
                </p>
                <div className="pt-2 flex items-center justify-between text-xs border-t border-surface-border/70 font-mono">
                  <span className="text-[#828E83]">Quotation:</span>
                  <span className="font-bold text-[#F2F4EF]">$1,800.00</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-surface-border bg-surface-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-navy-950 dark:text-[#F2F4EF]">
                    Silver Oak Photography
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1E3325] text-[#7FA88A] border border-[#7FA88A]/30">
                    Confirmed
                  </span>
                </div>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  8 hours on-site, aerial drone footage, and digital gallery delivery in 14 days.
                </p>
                <div className="pt-2 flex items-center justify-between text-xs border-t border-surface-border/70 font-mono">
                  <span className="text-[#828E83]">Agreed Contract:</span>
                  <span className="font-bold text-[#F2F4EF]">$2,400.00</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. AI SYNTHESIS TAB */}
        {activeTab === 'ai' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
              <div>
                <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF] font-serif">
                  Grounded AI Planning Blueprint
                </h3>
                <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
                  Sample structured prompt and response generated by our AI Planning Service.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#24392B] text-[#7FA88A] border border-[#7FA88A]/30">
                Schema Validated
              </span>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#101411] border border-surface-border space-y-1.5 font-mono text-xs">
                <span className="text-[#828E83] text-[11px] block">// Synthesis Prompt Input</span>
                <p className="text-[#F2F4EF]">
                  "120 guests, Solstice Garden Gala in Napa Valley, $25,000 budget ceiling. Focus on farm-to-table dining, lush botanicals, and live acoustic quartet."
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#7FA88A]">
                  <Sparkles className="w-4 h-4" />
                  <span>Synthesized Recommendations & Structure</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-surface-card border border-surface-border space-y-1">
                    <span className="font-bold text-[#F2F4EF]">Balanced Allocations</span>
                    <p className="text-[11px] text-[#A7B2A8]">
                      Prioritized 38% venue & 25% catering to match guest expectations.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-surface-card border border-surface-border space-y-1">
                    <span className="font-bold text-[#F2F4EF]">T-Minus Milestones</span>
                    <p className="text-[11px] text-[#A7B2A8]">
                      Generated 12 staged checklist items from contract lease down to day-of run.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-surface-card border border-surface-border space-y-1">
                    <span className="font-bold text-[#F2F4EF]">Vendor Inquiries</span>
                    <p className="text-[11px] text-[#A7B2A8]">
                      Suggested custom dietary questionnaire & acoustic sound level questions.
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-[#828E83] italic pt-1">
                  Notice: AI planner recommendations are starting points. All numbers, contracts, and dates are checked and verified in your application database.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Banner */}
      <div className="px-5 py-3 bg-surface-subtle/70 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-navy-600 dark:text-[#828E83]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#7FA88A]" />
          <span>Interactive Product Preview • Sample Data • Zero Registration Required</span>
        </div>
        <span className="font-mono text-[11px] text-[#7FA88A]">
          Active Mode: {activeTab.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
