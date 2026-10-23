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
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { EmptyState } from '../components/ui/EmptyState';
import { EventCard } from '../features/events/components/EventCard';
import { apiClient, toEventSummary } from '../services/apiClient';
import { EventSummary, EventType, EventStatus } from '../types/event';
import { EVENT_TYPE_LABELS } from '../lib/demoData';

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
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [editingEvent, setEditingEvent] = useState<EventSummary | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [deletingEvent, setDeletingEvent] = useState<EventSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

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
    if (!searchQuery.trim()) return events;
    const q = searchQuery.toLowerCase();
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.eventType.toLowerCase().includes(q) ||
        (e.location && e.location.toLowerCase().includes(q))
    );
  }, [events, searchQuery]);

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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 tracking-tight">
            My Events
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 mt-0.5">
            Manage your live celebrations, budget envelopes, and attendee counts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => fetchEvents()}
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            onClick={() => navigate('/events/new')}
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create an Event
          </Button>
        </div>
      </div>

      {/* Feedback banner */}
      {feedbackMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start justify-between gap-3 animate-fadeIn">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-900">Database / API Connection Notice</p>
              <p className="mt-0.5 text-rose-700">{error}</p>
              <p className="mt-1 text-[11px] text-rose-600">
                Ensure PostgreSQL is running and FastAPI is active at <code className="font-mono bg-rose-100 px-1 py-0.5 rounded">{apiClient.baseUrl}</code>.
              </p>
            </div>
          </div>
          <Button
            onClick={() => fetchEvents()}
            variant="outline"
            size="sm"
            className="shrink-0 text-rose-700 border-rose-300 hover:bg-rose-100"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex items-center gap-3 max-w-md">
        <Input
          placeholder="Search by event title, type, or venue..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
        />
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-navy-500">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600 mb-2" />
          <p className="text-xs">Loading celebrations from backend...</p>
        </div>
      ) : filteredEvents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onEdit={(evt) => setEditingEvent({ ...evt })}
              onDelete={(evt) => setDeletingEvent(evt)}
            />
          ))}
        </div>
      ) : searchQuery ? (
        <EmptyState
          icon={<CalendarX className="w-10 h-10 text-navy-400" />}
          title="No matching events found"
          description={`No celebrations match "${searchQuery}". Try a different keyword.`}
          actionLabel="Clear Search"
          onAction={() => setSearchQuery('')}
        />
      ) : (
        <EmptyState
          title="No events yet"
          description="You haven't scheduled any celebrations. Create your first celebration to get started."
          actionLabel="Create an Event"
          onAction={() => navigate('/events/new')}
        />
      )}

      {/* Edit Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-navy-100">
              <h3 className="text-base font-bold text-navy-900">Edit Celebration</h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="text-navy-400 hover:text-navy-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {updateError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
                {updateError}
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 mb-1">Event Title</label>
                <Input
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Event Type</label>
                  <Select
                    value={editingEvent.eventType}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, eventType: e.target.value as EventType })
                    }
                    options={EVENT_TYPE_OPTIONS}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Status</label>
                  <Select
                    value={editingEvent.status}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, status: e.target.value as EventStatus })
                    }
                    options={EVENT_STATUS_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Date</label>
                  <Input
                    type="date"
                    value={editingEvent.date}
                    onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Guest Count</label>
                  <Input
                    type="number"
                    min="1"
                    value={editingEvent.guestCount}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, guestCount: Number(e.target.value) })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Budget Total</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingEvent.budgetTotal}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, budgetTotal: Number(e.target.value) })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Venue / Location</label>
                  <Input
                    value={editingEvent.location || ''}
                    placeholder="e.g. San Francisco, CA"
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, location: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-navy-100">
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
                  leftIcon={isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-navy-900">Delete Celebration?</h3>
            </div>
            <p className="text-xs text-navy-600 leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <strong className="text-navy-900">"{deletingEvent.title}"</strong>?
              This will automatically remove all associated budget items, tasks, vendors, and guests in accordance with database cascade rules.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDeletingEvent(null)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="bg-rose-600 hover:bg-rose-700 text-white"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                leftIcon={isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
              >
                {isDeleting ? 'Deleting...' : 'Delete Event'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
