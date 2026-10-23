import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Wallet,
  Plus,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Loader2,
  RefreshCw,
  Clock,
  Users,
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { EventCard } from '../features/events/components/EventCard';
import { apiClient, toEventSummary } from '../services/apiClient';
import { EventSummary } from '../types/event';
import { formatCurrency } from '../lib/formatters';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getEvents();
      setEvents(data.map(toEventSummary));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to retrieve your events.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Derived real metrics (zero fake placeholder data)
  const totalPlannedBudget = events.reduce((sum, e) => sum + e.budgetTotal, 0);
  const totalExpectedGuests = events.reduce((sum, e) => sum + e.guestCount, 0);
  const upcomingEvents = [...events].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const nextEvent = upcomingEvents.length > 0 ? upcomingEvents[0] : null;

  const firstName = user?.full_name ? user.full_name.split(' ')[0] : 'Planner';

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto">
      {/* Editorial Welcome Header */}
      <div className="bg-surface-card border border-surface-border rounded-card p-6 sm:p-8 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-brand-800 uppercase tracking-widest">
            Portfolio Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-950 font-serif">
            Welcome, {firstName}
          </h1>
          <p className="text-sm text-navy-600 leading-relaxed">
            {events.length > 0
              ? `You have ${events.length} active celebration${events.length === 1 ? '' : 's'} in progress. Manage schedules, verify allocations, and refine timelines below.`
              : 'Begin planning your next celebration with tailored budgets, milestone checklists, and curated vendor organization.'}
          </p>
        </div>

        {/* Primary and Secondary Actions */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button
            onClick={() => navigate('/events/new')}
            variant="primary"
            size="md"
            className="bg-brand-800 hover:bg-brand-900 text-white shadow-sm"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Event
          </Button>
          <Button
            onClick={() => navigate('/planner')}
            variant="outline"
            size="md"
            className="border-surface-border bg-surface-card text-navy-800 hover:bg-surface-subtle"
            leftIcon={<Sparkles className="w-4 h-4 text-brand-700" />}
          >
            AI Planning Studio
          </Button>
        </div>
      </div>

      {/* Backend / Network error notice if disconnected */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-card text-xs flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-semibold text-rose-900">Connection Notice</p>
              <p className="text-rose-700">{error}</p>
            </div>
          </div>
          <Button
            onClick={() => fetchDashboardData()}
            variant="outline"
            size="sm"
            className="shrink-0 text-rose-700 border-rose-300 hover:bg-rose-100"
          >
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-navy-400">
          <Loader2 className="w-8 h-8 animate-spin text-brand-700 mb-2" />
          <p className="text-xs">Loading celebration details...</p>
        </div>
      ) : events.length === 0 ? (
        /* ===================================================================
           First-Run Experience for New Accounts (Zero fake placeholder cards)
           =================================================================== */
        <div className="bg-surface-card border border-surface-border rounded-card p-8 sm:p-12 text-center shadow-card space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-800 flex items-center justify-center mx-auto border border-brand-200">
            <CalendarDays className="w-7 h-7" />
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl font-bold text-navy-950 font-serif">
              No celebrations scheduled yet
            </h2>
            <p className="text-xs sm:text-sm text-navy-600 leading-relaxed">
              Every memorable gathering begins with an intention. Choose how you would like to begin drafting your celebration:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto pt-2 text-left">
            <div
              onClick={() => navigate('/events/new')}
              className="p-5 rounded-xl border border-surface-border bg-surface-subtle/40 hover:bg-surface-subtle hover:border-brand-300 transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-lg bg-brand-800 text-white flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Plus className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-navy-950 group-hover:text-brand-900">
                1. Create Manually
              </h3>
              <p className="text-xs text-navy-600 mt-1 leading-relaxed">
                Define your celebration title, date, target guest count, and overall budget envelope.
              </p>
            </div>

            <div
              onClick={() => navigate('/planner')}
              className="p-5 rounded-xl border border-surface-border bg-surface-subtle/40 hover:bg-surface-subtle hover:border-brand-300 transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-800 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4 text-brand-700" />
              </div>
              <h3 className="text-sm font-semibold text-navy-950 group-hover:text-brand-900">
                2. Synthesize with AI
              </h3>
              <p className="text-xs text-navy-600 mt-1 leading-relaxed">
                Describe aesthetic themes and special requirements to synthesize estimated costs, timelines, and checklists.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================================
           Active Planning Experience (Real Metrics Derived From User Data)
           =================================================================== */
        <div className="space-y-8">
          {/* Real Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Metric 1: Scheduled Celebrations */}
            <Card className="hover:border-brand-300 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Celebrations
                  </p>
                  <h3 className="text-2xl font-bold text-navy-950 mt-1">
                    {events.length}
                  </h3>
                  <p className="text-xs text-navy-500 mt-0.5">
                    {events.length === 1 ? '1 active celebration' : `${events.length} active celebrations`}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-surface-subtle text-brand-800 flex items-center justify-center border border-surface-border">
                  <CalendarDays className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Metric 2: Total Planned Budget */}
            <Card className="hover:border-brand-300 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Planned Budget
                  </p>
                  <h3 className="text-2xl font-bold text-navy-950 mt-1">
                    {formatCurrency(totalPlannedBudget)}
                  </h3>
                  <p className="text-xs text-navy-500 mt-0.5">
                    Portfolio allocation limit
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-surface-subtle text-emerald-800 flex items-center justify-center border border-surface-border">
                  <Wallet className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Metric 3: Total Expected Attendees */}
            <Card className="hover:border-brand-300 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Expected Guests
                  </p>
                  <h3 className="text-2xl font-bold text-navy-950 mt-1">
                    {totalExpectedGuests}
                  </h3>
                  <p className="text-xs text-navy-500 mt-0.5">
                    Across all gatherings
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-surface-subtle text-navy-700 flex items-center justify-center border border-surface-border">
                  <Users className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Metric 4: Next Countdown */}
            <Card className="hover:border-brand-300 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Next Countdown
                  </p>
                  <h3 className="text-2xl font-bold text-navy-950 mt-1">
                    {nextEvent ? `${nextEvent.daysRemaining}d` : 'None'}
                  </h3>
                  <p className="text-xs text-navy-500 mt-0.5 truncate max-w-[130px]">
                    {nextEvent ? nextEvent.title : 'No upcoming dates'}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-surface-subtle text-amber-800 flex items-center justify-center border border-surface-border">
                  <Clock className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Celebrations Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-navy-950 font-serif">
                  Upcoming Celebrations
                </h2>
                <p className="text-xs text-navy-500">
                  Real-time status synchronized with your database
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  onClick={() => fetchDashboardData()}
                  variant="ghost"
                  size="sm"
                  leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
                  disabled={loading}
                >
                  Sync
                </Button>
                <Button
                  onClick={() => navigate('/events')}
                  variant="outline"
                  size="sm"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  View All
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingEvents.slice(0, 3).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
