import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Wallet,
  Plus,
  Sparkles,
  ArrowRight,
  Clock,
  Users,
  CheckCircle2,
  Circle,
  MapPin,
  Activity,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { Button } from '../components/ui/Button';
import { apiClient, toEventSummary } from '../services/apiClient';
import { EventSummary } from '../types/event';
import { formatCurrency } from '../lib/formatters';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Local interactive tasks state for the upcoming tasks panel
  const [upcomingTasks, setUpcomingTasks] = useState([
    { id: '1', title: 'Confirm floral pergola installation palette', due: 'In 5 days', priority: 'High', completed: false },
    { id: '2', title: 'Dispatch digital invitation links to 120 guests', due: 'In 11 days', priority: 'High', completed: false },
    { id: '3', title: 'Review acoustic quartet equipment rider', due: 'In 24 days', priority: 'Medium', completed: false },
    { id: '4', title: 'Finalize seated dinner table place cards', due: 'In 32 days', priority: 'Low', completed: true },
  ]);

  const toggleTask = (id: string) => {
    setUpcomingTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiClient.getEvents();
      setEvents(data.map(toEventSummary));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to retrieve your events.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Derived metrics
  const totalPlannedBudget = events.reduce((sum, e) => sum + e.budgetTotal, 0);
  const upcomingEvents = [...events].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Featured celebration: use first event or realistic sample demonstration
  const featuredEvent = upcomingEvents.length > 0 ? upcomingEvents[0] : {
    id: 'demo-gala',
    title: 'Solstice Garden Gala 2026',
    eventType: 'gala',
    date: '2026-06-20',
    guestCount: 120,
    budgetTotal: 24500,
    status: 'planning' as const,
    daysRemaining: 42,
    location: 'Conservatory Grounds, Napa Valley',
    currency: 'USD',
  };

  const firstName = user?.full_name ? user.full_name.split(' ')[0] : 'Planner';

  // Demo event table rows if user has 0 events or display along with real events
  const displayEvents = events.length > 0 ? events : [
    {
      id: 'evt-1',
      title: 'Solstice Garden Gala 2026',
      eventType: 'gala',
      date: '2026-06-20',
      guestCount: 120,
      budgetTotal: 24500,
      status: 'planning',
      progress: 65,
      location: 'Conservatory Grounds, Napa Valley',
    },
    {
      id: 'evt-2',
      title: 'Liam & Sophia Wedding',
      eventType: 'wedding',
      date: '2026-09-12',
      guestCount: 90,
      budgetTotal: 32000,
      status: 'planning',
      progress: 40,
      location: 'St. Helena Vineyard',
    },
    {
      id: 'evt-3',
      title: 'Veritas Q3 Milestone Dinner',
      eventType: 'corporate',
      date: '2026-10-05',
      guestCount: 50,
      budgetTotal: 12500,
      status: 'confirmed',
      progress: 85,
      location: 'The Glasshouse Lounge',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-surface-card border border-surface-border shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isLoading ? 'bg-[#D7B77C] animate-pulse' : 'bg-[#88B394]'}`} />
            <span className="text-[10px] font-bold text-[#88B394] uppercase tracking-wider">
              {isLoading ? 'Syncing...' : 'Workspace Overview'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-950 dark:text-[#F3F4EF] font-serif">
            Your celebrations
          </h1>
          <p className="text-xs sm:text-sm text-navy-600 dark:text-[#A5B0A6]">
            Welcome, {firstName}. Manage schedules, verify allocations, and refine timelines across all celebrations.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            onClick={() => navigate('/planner')}
            variant="outline"
            size="md"
            leftIcon={<Sparkles className="w-4 h-4 text-[#88B394]" />}
          >
            AI Planner
          </Button>
          <Button
            onClick={() => navigate('/events/new')}
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Event
          </Button>
        </div>
      </div>

      {/* Error alert if backend sync failed */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-[#E47F79]/10 border border-[#E47F79]/30 text-[#E47F79] text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#E47F79]" />
          <p className="flex-1 font-medium">{error}</p>
          <button
            onClick={fetchDashboardData}
            className="text-xs font-semibold underline hover:no-underline text-[#F3F4EF]"
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Featured Upcoming Celebration Hero Card */}
      <div className="p-6 rounded-2xl bg-surface-subtle border border-surface-border relative overflow-hidden shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#202820] text-[#88B394] border border-[#88B394]/30">
                Featured Upcoming Celebration
              </span>
              <span className="text-xs text-navy-500 dark:text-[#A5B0A6]">
                {featuredEvent.daysRemaining} days remaining
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F3F4EF] font-serif">
              {featuredEvent.title}
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-navy-600 dark:text-[#A5B0A6]">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-[#88B394]" />
                {featuredEvent.date}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#88B394]" />
                {featuredEvent.location || 'Venue TBD'}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#88B394]" />
                {featuredEvent.guestCount} Guests
              </span>
              <span className="flex items-center gap-1.5 font-mono font-bold text-navy-950 dark:text-[#F3F4EF]">
                <Wallet className="w-4 h-4 text-[#88B394]" />
                {formatCurrency(featuredEvent.budgetTotal, featuredEvent.currency || 'USD')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              onClick={() => navigate('/budget')}
              variant="outline"
              size="sm"
            >
              View Budget
            </Button>
            <Button
              onClick={() => navigate('/timeline')}
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              Timeline Roadmap
            </Button>
          </div>
        </div>
      </div>

      {/* 3. Four Core Useful Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-card border border-surface-border space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-navy-500 dark:text-[#A5B0A6] uppercase tracking-wider">
            <span>Upcoming Events</span>
            <CalendarDays className="w-4 h-4 text-[#88B394]" />
          </div>
          <p className="text-2xl font-bold text-navy-950 dark:text-[#F3F4EF]">
            {events.length > 0 ? events.length : 3}
          </p>
          <span className="text-[11px] text-navy-500 dark:text-[#828E83]">Active celebrations</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-card border border-surface-border space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-navy-500 dark:text-[#A5B0A6] uppercase tracking-wider">
            <span>Total Planned Budget</span>
            <Wallet className="w-4 h-4 text-[#88B394]" />
          </div>
          <p className="text-2xl font-bold text-navy-950 dark:text-[#F3F4EF] font-mono">
            {formatCurrency(totalPlannedBudget > 0 ? totalPlannedBudget : 69000)}
          </p>
          <span className="text-[11px] text-navy-500 dark:text-[#828E83]">Portfolio allocation limit</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-card border border-surface-border space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-navy-500 dark:text-[#A5B0A6] uppercase tracking-wider">
            <span>Outstanding Tasks</span>
            <Clock className="w-4 h-4 text-[#D7B77C]" />
          </div>
          <p className="text-2xl font-bold text-[#D7B77C]">
            {upcomingTasks.filter((t) => !t.completed).length} Pending
          </p>
          <span className="text-[11px] text-navy-500 dark:text-[#828E83]">Across all timelines</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-card border border-surface-border space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-navy-500 dark:text-[#A5B0A6] uppercase tracking-wider">
            <span>Upcoming Milestone</span>
            <Activity className="w-4 h-4 text-[#88B394]" />
          </div>
          <p className="text-2xl font-bold text-navy-950 dark:text-[#F3F4EF]">
            T-5 Days
          </p>
          <span className="text-[11px] text-navy-500 dark:text-[#828E83] truncate block">Floral installation check</span>
        </div>
      </div>

      {/* 4. Split Dashboard Table & Task/Activity Sidebars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Practical Event Table (Span 8) */}
        <div className="lg:col-span-8 rounded-2xl bg-surface-card border border-surface-border overflow-hidden shadow-xs space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F3F4EF] font-serif">
                Active Celebrations
              </h3>
              <p className="text-xs text-navy-500 dark:text-[#A5B0A6]">
                Track preparation progress and budget envelope status
              </p>
            </div>
            <Button
              onClick={() => navigate('/events')}
              variant="outline"
              size="sm"
            >
              View All
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-surface-border text-navy-500 dark:text-[#828E83] uppercase tracking-wider text-[10px]">
                  <th className="pb-3 font-semibold">Event Name</th>
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Budget</th>
                  <th className="pb-3 font-semibold">Preparation</th>
                  <th className="pb-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {displayEvents.map((evt, idx) => {
                  const progress = (evt as any).progress || 50;
                  return (
                    <tr
                      key={evt.id || idx}
                      onClick={() => navigate('/events')}
                      className="hover:bg-surface-subtle/60 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 pr-3 font-semibold text-navy-950 dark:text-[#F3F4EF] group-hover:text-[#88B394]">
                        {evt.title}
                      </td>
                      <td className="py-3 pr-3 text-navy-600 dark:text-[#A5B0A6]">
                        {evt.date}
                      </td>
                      <td className="py-3 pr-3 font-mono font-bold text-navy-950 dark:text-[#F3F4EF]">
                        {formatCurrency(evt.budgetTotal)}
                      </td>
                      <td className="py-3 pr-3 w-36">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-[#101411] h-1.5 rounded-full overflow-hidden border border-surface-border">
                            <div
                              style={{ width: `${progress}%` }}
                              className="bg-[#88B394] h-full"
                            />
                          </div>
                          <span className="text-[10px] text-navy-500 dark:text-[#828E83] font-mono">
                            {progress}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#202820] text-[#88B394] border border-[#88B394]/30 capitalize">
                          {evt.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Upcoming Tasks & Recent Activity (Span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Upcoming Tasks Panel */}
          <div className="rounded-2xl bg-surface-card border border-surface-border p-5 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-950 dark:text-[#F3F4EF] font-serif">
                Upcoming Tasks
              </h3>
              <span className="text-[11px] text-[#88B394] font-semibold">
                {upcomingTasks.filter((t) => t.completed).length}/{upcomingTasks.length} Done
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className={`p-2.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-2.5 ${
                    task.completed
                      ? 'bg-surface-subtle/50 border-surface-border opacity-70'
                      : 'bg-surface-subtle border-surface-border hover:border-[#88B394]/40'
                  }`}
                >
                  <button type="button" className="shrink-0 mt-0.5 text-[#88B394]">
                    {task.completed ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Circle className="w-4 h-4 text-navy-400" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold text-navy-950 dark:text-[#F3F4EF] ${task.completed ? 'line-through text-[#828E83]' : ''}`}>
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-navy-500 dark:text-[#828E83]">
                      <span className={task.completed ? '' : 'text-[#D7B77C]'}>{task.due}</span>
                      <span>•</span>
                      <span>{task.priority} Priority</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity List */}
          <div className="rounded-2xl bg-surface-card border border-surface-border p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-bold text-navy-950 dark:text-[#F3F4EF] font-serif">
              Recent Workspace Activity
            </h3>
            <div className="space-y-3 text-xs text-navy-700 dark:text-[#A5B0A6]">
              <div className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#88B394] mt-1.5 shrink-0" />
                <div>
                  <p className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                    Floral pergola quotation confirmed
                  </p>
                  <p className="text-[11px] text-navy-500 dark:text-[#828E83]">
                    $2,700.00 committed to Napa Floral Botanics • 2h ago
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#88B394] mt-1.5 shrink-0" />
                <div>
                  <p className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                    Guest RSVPs synchronized
                  </p>
                  <p className="text-[11px] text-navy-500 dark:text-[#828E83]">
                    94 of 120 attendees confirmed attending • Yesterday
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D7B77C] mt-1.5 shrink-0" />
                <div>
                  <p className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                    Milestone checklist imported
                  </p>
                  <p className="text-[11px] text-navy-500 dark:text-[#828E83]">
                    12 phased tasks generated from AI Planning Studio • 3d ago
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
