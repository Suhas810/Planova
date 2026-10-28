import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  CalendarX,
  AlertCircle,
  RefreshCw,
  Loader2,
  X,
  CheckCircle2,
  LayoutGrid,
  List,
  ExternalLink,
  Edit2,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { EmptyState } from '../components/ui/EmptyState';
import { EventCard } from '../features/events/components/EventCard';
import { apiClient, toEventSummary } from '../services/apiClient';
import { EventSummary, EventType, EventStatus } from '../types/event';
import { EVENT_TYPE_LABELS } from '../lib/demoData';
import { formatCurrency } from '../lib/formatters';

const EVENT_TYPE_OPTIONS = Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const EVENT_STATUS_OPTIONS = [
  { value: 'planning', label: 'Planning' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function EventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & view mode
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'planning' | 'confirmed' | 'completed'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modals state
  const [inspectingEvent, setInspectingEvent] = useState<EventSummary | null>(null);
  const [inspectTab, setInspectTab] = useState<'overview' | 'budget' | 'timeline' | 'vendors'>('overview');

  const [editingEvent, setEditingEvent] = useState<EventSummary | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [deletingEvent, setDeletingEvent] = useState<EventSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Quick Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    event_type: 'birthday' as EventType,
    date: new Date(Date.now() + 45 * 24 * 3600 * 1000).toISOString().split('T')[0],
    guest_count: 60,
    budget_total: 15000,
    location: '',
  });
  const [isCreating, setIsCreating] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getEvents();
      const mapped = data.map(toEventSummary);
      setEvents(mapped);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch events from backend';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      const matchesSearch =
        !searchQuery.trim() ||
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.eventType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.location && e.location.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || e.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [events, searchQuery, statusFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.title.trim()) return;

    setIsCreating(true);
    try {
      await apiClient.createEvent({
        title: createForm.title.trim(),
        event_type: createForm.event_type,
        date: createForm.date,
        guest_count: Number(createForm.guest_count),
        budget_total: Number(createForm.budget_total),
        location: createForm.location.trim() || null,
      });
      setIsCreateOpen(false);
      setFeedbackMessage(`Created celebration "${createForm.title}".`);
      setTimeout(() => setFeedbackMessage(null), 4000);
      setCreateForm({
        title: '',
        event_type: 'birthday',
        date: new Date(Date.now() + 45 * 24 * 3600 * 1000).toISOString().split('T')[0],
        guest_count: 60,
        budget_total: 15000,
        location: '',
      });
      await fetchEvents();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create celebration.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;

    setIsUpdating(true);
    setUpdateError(null);

    try {
      await apiClient.updateEvent(editingEvent.id, {
        title: editingEvent.title,
        event_type: editingEvent.eventType,
        date: editingEvent.date,
        guest_count: editingEvent.guestCount,
        budget_total: editingEvent.budgetTotal,
        location: editingEvent.location || null,
        status: editingEvent.status,
      });

      setEditingEvent(null);
      setFeedbackMessage('Event updated successfully.');
      setTimeout(() => setFeedbackMessage(null), 4000);
      await fetchEvents();
    } catch (err: unknown) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to update event');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingEvent) return;

    setIsDeleting(true);
    try {
      await apiClient.deleteEvent(deletingEvent.id);
      setDeletingEvent(null);
      setFeedbackMessage('Event deleted successfully.');
      setTimeout(() => setFeedbackMessage(null), 4000);
      await fetchEvents();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-surface-card border border-surface-border shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#88B394]" />
            <span className="text-[10px] font-bold text-[#88B394] uppercase tracking-wider">
              Event Management
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F3F4EF] font-serif tracking-tight">
            My Events
          </h1>
          <p className="text-xs text-navy-600 dark:text-[#A5B0A6] mt-0.5">
            Manage your live celebrations, financial allocations, and guest counts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => fetchEvents()}
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            onClick={() => setIsCreateOpen(true)}
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Create Event
          </Button>
        </div>
      </div>

      {/* Feedback banner */}
      {feedbackMessage && (
        <div className="p-3 bg-[#202820] border border-[#88B394]/30 text-[#88B394] rounded-xl text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="p-4 bg-rose-50 dark:bg-[#271415] border border-rose-200 dark:border-rose-900 text-[#E47F79] rounded-xl text-xs flex items-start justify-between gap-3 animate-fade-in">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Notice: {error}</p>
            </div>
          </div>
          <Button onClick={() => fetchEvents()} variant="outline" size="sm">
            Retry
          </Button>
        </div>
      )}

      {/* 2. Controls & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="max-w-md w-full">
          <Input
            placeholder="Search celebrations by title, venue, or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        {/* Filter Pills & View Mode Toggle */}
        <div className="flex items-center justify-between sm:justify-end gap-2 overflow-x-auto">
          {/* Status filter pills */}
          <div className="flex items-center gap-1 bg-surface-card p-1 rounded-lg border border-surface-border text-xs">
            {(['all', 'planning', 'confirmed', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-[#202820] text-[#88B394] border border-[#88B394]/30'
                    : 'text-navy-600 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Grid vs Table toggle */}
          <div className="flex items-center gap-1 bg-surface-card p-1 rounded-lg border border-surface-border">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1 rounded transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#202820] text-[#88B394]'
                  : 'text-navy-500 dark:text-[#A5B0A6]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1 rounded transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#202820] text-[#88B394]'
                  : 'text-navy-500 dark:text-[#A5B0A6]'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Event List / Grid Display */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-navy-400">
          <Loader2 className="w-8 h-8 animate-spin text-[#88B394] mb-2" />
          <p className="text-xs">Loading celebrations from database...</p>
        </div>
      ) : filteredEvents.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={(evt) => setInspectingEvent(evt)}
                onEdit={(evt) => setEditingEvent({ ...evt })}
                onDelete={(evt) => setDeletingEvent(evt)}
              />
            ))}
          </div>
        ) : (
          /* Table View */
          <div className="rounded-2xl bg-surface-card border border-surface-border overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-surface-border bg-surface-subtle/50 text-navy-500 dark:text-[#828E83] uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">Celebration Title</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Guests</th>
                  <th className="py-3 px-4 font-semibold">Budget</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filteredEvents.map((evt) => (
                  <tr
                    key={evt.id}
                    className="hover:bg-surface-subtle/60 transition-colors group cursor-pointer"
                    onClick={() => setInspectingEvent(evt)}
                  >
                    <td className="py-3 px-4 font-semibold text-navy-950 dark:text-[#F3F4EF] group-hover:text-[#88B394]">
                      {evt.title}
                    </td>
                    <td className="py-3 px-4 text-navy-600 dark:text-[#A5B0A6] capitalize">
                      {evt.eventType}
                    </td>
                    <td className="py-3 px-4 text-navy-600 dark:text-[#A5B0A6]">
                      {evt.date}
                    </td>
                    <td className="py-3 px-4 font-mono text-navy-950 dark:text-[#F3F4EF]">
                      {evt.guestCount}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-navy-950 dark:text-[#F3F4EF]">
                      {formatCurrency(evt.budgetTotal, evt.currency)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#202820] text-[#88B394] border border-[#88B394]/30 capitalize">
                        {evt.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setEditingEvent({ ...evt })}
                          className="p-1 rounded text-navy-400 hover:text-navy-900 dark:hover:text-[#F3F4EF] hover:bg-surface-subtle"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEvent(evt)}
                          className="p-1 rounded text-navy-400 hover:text-[#E47F79] hover:bg-rose-950/20"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : searchQuery ? (
        <EmptyState
          icon={<CalendarX className="w-10 h-10 text-navy-400 dark:text-[#828E83]" />}
          title="No matching events found"
          description={`No celebrations match "${searchQuery}". Try a different search keyword.`}
          actionLabel="Clear Search"
          onAction={() => setSearchQuery('')}
        />
      ) : (
        <EmptyState
          title="No celebrations yet"
          description="You haven't scheduled any celebrations. Create your first celebration or use the AI Planner."
          actionLabel="Create Event"
          onAction={() => setIsCreateOpen(true)}
        />
      )}

      {/* 4. Quick Create Event Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-xs">
          <div className="bg-surface-card border border-surface-border text-navy-950 dark:text-[#F3F4EF] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border">
              <h3 className="text-base font-bold font-serif text-navy-950 dark:text-[#F3F4EF]">
                Create Celebration
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F3F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">
                  Celebration Title
                </label>
                <Input
                  placeholder="e.g. Liam & Sophia's Garden Wedding"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">
                    Event Type
                  </label>
                  <Select
                    value={createForm.event_type}
                    onChange={(e) => setCreateForm({ ...createForm, event_type: e.target.value as EventType })}
                    options={EVENT_TYPE_OPTIONS}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">
                    Date
                  </label>
                  <Input
                    type="date"
                    value={createForm.date}
                    onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">
                    Guest Count
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={createForm.guest_count}
                    onChange={(e) => setCreateForm({ ...createForm, guest_count: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">
                    Budget Ceiling (USD)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    step="50"
                    value={createForm.budget_total}
                    onChange={(e) => setCreateForm({ ...createForm, budget_total: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">
                  Location / Venue (Optional)
                </label>
                <Input
                  placeholder="e.g. Conservatory Grounds, Napa Valley"
                  value={createForm.location}
                  onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isCreating}
                  isLoading={isCreating}
                >
                  Create Event
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Detailed Event Inspection Modal */}
      {inspectingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-xs">
          <div className="bg-surface-card border border-surface-border text-navy-950 dark:text-[#F3F4EF] rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-surface-border">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#88B394] bg-[#202820] border border-[#88B394]/30 px-2 py-0.5 rounded">
                  {inspectingEvent.eventType}
                </span>
                <h3 className="text-xl font-bold font-serif text-navy-950 dark:text-[#F3F4EF] mt-1">
                  {inspectingEvent.title}
                </h3>
                <p className="text-xs text-navy-600 dark:text-[#A5B0A6]">
                  {inspectingEvent.date} • {inspectingEvent.location || 'Location TBD'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingEvent(null)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F3F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inspect Tabs */}
            <div className="flex items-center gap-1 bg-surface-subtle p-1 rounded-lg border border-surface-border text-xs">
              {(['overview', 'budget', 'timeline', 'vendors'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInspectTab(tab)}
                  className={`px-3 py-1.5 rounded-md font-semibold capitalize transition-colors ${
                    inspectTab === tab
                      ? 'bg-[#202820] text-[#88B394] border border-[#88B394]/30'
                      : 'text-navy-600 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Inspect Tab Content */}
            <div className="space-y-4 text-xs">
              {inspectTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-xl bg-surface-subtle border border-surface-border">
                      <span className="text-[10px] text-navy-500 dark:text-[#828E83] uppercase block font-semibold">
                        Planned Budget
                      </span>
                      <p className="text-base font-bold font-mono text-[#88B394] mt-0.5">
                        {formatCurrency(inspectingEvent.budgetTotal, inspectingEvent.currency)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-subtle border border-surface-border">
                      <span className="text-[10px] text-navy-500 dark:text-[#828E83] uppercase block font-semibold">
                        Expected Guests
                      </span>
                      <p className="text-base font-bold text-navy-950 dark:text-[#F3F4EF] mt-0.5">
                        {inspectingEvent.guestCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-subtle border border-surface-border">
                      <span className="text-[10px] text-navy-500 dark:text-[#828E83] uppercase block font-semibold">
                        Countdown
                      </span>
                      <p className="text-base font-bold text-[#D7B77C] mt-0.5">
                        {inspectingEvent.daysRemaining}d
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-surface-subtle border border-surface-border space-y-1.5">
                    <span className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                      Workspace Synchronization
                    </span>
                    <p className="text-[11px] text-navy-600 dark:text-[#A5B0A6] leading-relaxed">
                      This celebration is connected directly to your PostgreSQL database. All expenses, timeline items, and vendors update in real-time.
                    </p>
                  </div>
                </div>
              )}

              {inspectTab === 'budget' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                      Financial Overview
                    </span>
                    <Button
                      onClick={() => navigate('/budget')}
                      variant="outline"
                      size="sm"
                      rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    >
                      Open Budget Workspace
                    </Button>
                  </div>
                  <p className="text-navy-600 dark:text-[#A5B0A6]">
                    Budget ceiling of {formatCurrency(inspectingEvent.budgetTotal, inspectingEvent.currency)} allocated with deterministic decimal math.
                  </p>
                </div>
              )}

              {inspectTab === 'timeline' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                      Countdown Milestones
                    </span>
                    <Button
                      onClick={() => navigate('/timeline')}
                      variant="outline"
                      size="sm"
                      rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    >
                      Open Timeline Workspace
                    </Button>
                  </div>
                  <p className="text-navy-600 dark:text-[#A5B0A6]">
                    Phased checklist tracking venue deposits, tastings, and day-of cues.
                  </p>
                </div>
              )}

              {inspectTab === 'vendors' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                      Vendors & Guests
                    </span>
                    <Button
                      onClick={() => navigate('/vendors')}
                      variant="outline"
                      size="sm"
                      rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    >
                      Open Vendors Workspace
                    </Button>
                  </div>
                  <p className="text-navy-600 dark:text-[#A5B0A6]">
                    Track caterers, florists, entertainment contracts, and attendee RSVP statuses.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInspectingEvent(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Edit Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-xs">
          <div className="bg-surface-card border border-surface-border text-navy-950 dark:text-[#F3F4EF] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border">
              <h3 className="text-base font-bold font-serif text-navy-950 dark:text-[#F3F4EF]">
                Edit Celebration
              </h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F3F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {updateError && (
              <div className="p-3 bg-rose-50 dark:bg-[#271415] border border-rose-200 dark:border-rose-900 text-[#E47F79] rounded-lg text-xs">
                {updateError}
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">Event Title</label>
                <Input
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">Event Type</label>
                  <Select
                    value={editingEvent.eventType}
                    onChange={(e) => setEditingEvent({ ...editingEvent, eventType: e.target.value as EventType })}
                    options={EVENT_TYPE_OPTIONS}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">Status</label>
                  <Select
                    value={editingEvent.status}
                    onChange={(e) => setEditingEvent({ ...editingEvent, status: e.target.value as EventStatus })}
                    options={EVENT_STATUS_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">Date</label>
                  <Input
                    type="date"
                    value={editingEvent.date}
                    onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">Guest Count</label>
                  <Input
                    type="number"
                    min="1"
                    value={editingEvent.guestCount}
                    onChange={(e) => setEditingEvent({ ...editingEvent, guestCount: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">Budget Total</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingEvent.budgetTotal}
                    onChange={(e) => setEditingEvent({ ...editingEvent, budgetTotal: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A5B0A6] mb-1">Venue / Location</label>
                  <Input
                    value={editingEvent.location || ''}
                    placeholder="e.g. San Francisco, CA"
                    onChange={(e) => setEditingEvent({ ...editingEvent, location: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingEvent(null)}
                  disabled={isUpdating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isUpdating}
                  isLoading={isUpdating}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Delete Confirmation Modal */}
      {deletingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-xs">
          <div className="bg-surface-card border border-surface-border text-navy-950 dark:text-[#F3F4EF] rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-navy-950 dark:text-[#F3F4EF] font-serif">
              Delete Celebration?
            </h3>
            <p className="text-xs text-navy-600 dark:text-[#A5B0A6] leading-relaxed">
              Are you sure you want to delete <strong className="text-navy-950 dark:text-[#F3F4EF]">"{deletingEvent.title}"</strong>? All associated budget items and tasks will be removed.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeletingEvent(null)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                isLoading={isDeleting}
              >
                Delete Celebration
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
