import { useState, FormEvent, ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Users,
  Wallet,
  Sparkles,
  Info,
  CheckCircle2,
  FileText,
  MapPin,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { CreateEventFormData, EventType, EventResponse } from '../types/event';
import { apiClient } from '../services/apiClient';
import { EVENT_TYPE_LABELS } from '../lib/demoData';

const EVENT_TYPE_OPTIONS = Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

interface FormErrors {
  title?: string;
  eventType?: string;
  date?: string;
  guestCount?: string;
  budgetTotal?: string;
}

export function CreateEventPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<CreateEventFormData>({
    title: '',
    eventType: 'birthday' as EventType,
    date: '',
    guestCount: 50,
    budgetTotal: 2500,
    currency: 'USD',
    location: '',
    notes: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdEvent, setCreatedEvent] = useState<EventResponse | null>(null);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Event title is required.';
    } else if (formData.title.trim().length < 3) {
      newErrors.title = 'Event title must be at least 3 characters.';
    }

    if (!formData.eventType) {
      newErrors.eventType = 'Please select an event type.';
    }

    if (!formData.date) {
      newErrors.date = 'Event date is required.';
    } else {
      const selected = new Date(formData.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selected < today) {
        newErrors.date = 'Event date cannot be in the past.';
      }
    }

    if (!formData.guestCount || formData.guestCount < 1) {
      newErrors.guestCount = 'Guest count must be at least 1.';
    }

    if (formData.budgetTotal === undefined || formData.budgetTotal < 0) {
      newErrors.budgetTotal = 'Budget must be 0 or greater.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === 'guestCount' || name === 'budgetTotal'
          ? value === ''
            ? ''
            : Number(value)
          : value,
    }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await apiClient.createEvent({
        title: formData.title.trim(),
        event_type: formData.eventType,
        date: formData.date,
        guest_count: Number(formData.guestCount),
        budget_total: Number(formData.budgetTotal),
        currency: formData.currency || 'USD',
        location: formData.location?.trim() || null,
        notes: formData.notes?.trim() || null,
      });

      setCreatedEvent(result);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create celebration on server';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      title: '',
      eventType: 'birthday' as EventType,
      date: '',
      guestCount: 50,
      budgetTotal: 2500,
      currency: 'USD',
      location: '',
      notes: '',
    });
    setErrors({});
    setSubmitError(null);
    setCreatedEvent(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top back navigation button */}
      <div>
        <Button
          onClick={() => navigate('/events')}
          variant="ghost"
          size="sm"
          leftIcon={<ArrowLeft className="w-4 h-4" />}
          className="text-navy-600 dark:text-[#A7B2A8] hover:text-navy-900 dark:hover:text-[#F2F4EF]"
        >
          Back to Events
        </Button>
      </div>

      {/* Success View */}
      {createdEvent ? (
        <Card className="border-emerald-200 dark:border-[#7FA88A]/40 bg-emerald-50/30 dark:bg-[#1E3325]/50 p-6 sm:p-8 text-center space-y-5 animate-fadeIn">
          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-[#1E3325] text-emerald-600 dark:text-[#7FA88A] flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-navy-900 dark:text-[#F2F4EF]">
              Celebration Successfully Created!
            </h2>
            <p className="text-sm text-navy-600 dark:text-[#A7B2A8] mt-1 max-w-md mx-auto">
              "{createdEvent.title}" is persisted in the database with an authoritative budget of{' '}
              <strong className="text-navy-900 dark:text-[#F2F4EF]">
                {createdEvent.currency} {Number(createdEvent.budget_total).toLocaleString()}
              </strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              onClick={() => navigate('/events')}
              variant="outline"
              size="sm"
            >
              View in Events List
            </Button>
            <Button
              onClick={() => navigate('/planner')}
              variant="primary"
              size="sm"
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Generate AI Plan
            </Button>
            <Button
              onClick={handleReset}
              variant="ghost"
              size="sm"
            >
              Create Another Event
            </Button>
          </div>
        </Card>
      ) : (
        /* Event Creation Form */
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-brand-50 dark:bg-[#24392B] dark:border dark:border-[#7FA88A]/30 text-brand-600 dark:text-[#7FA88A]">
                <Sparkles className="w-5 h-5" />
              </span>
              <CardTitle>Create a New Event</CardTitle>
            </div>
            <CardDescription>
              Set up your event foundations. All details are saved directly to your PostgreSQL database.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {submitError && (
              <div className="p-4 mb-5 bg-rose-50 dark:bg-[#271415] border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 rounded-xl text-xs flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-rose-900 dark:text-rose-200">Unable to save celebration</p>
                  <p className="mt-0.5">{submitError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Event Title */}
              <div>
                <Input
                  label="Event Title"
                  name="title"
                  placeholder="e.g. Maya's 30th Rooftop Birthday"
                  value={formData.title}
                  onChange={handleChange}
                  error={errors.title}
                  required
                />
              </div>

              {/* Event Type & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Event Category"
                  name="eventType"
                  value={formData.eventType}
                  onChange={handleChange}
                  options={EVENT_TYPE_OPTIONS}
                  error={errors.eventType}
                  required
                />

                <Input
                  label="Event Date"
                  name="date"
                  type="date"
                  value={formData.date}
                  onChange={handleChange}
                  error={errors.date}
                  leftIcon={<Calendar className="w-4 h-4" />}
                  required
                />
              </div>

              {/* Guest Count & Budget Envelope */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Estimated Guest Count"
                  name="guestCount"
                  type="number"
                  min="1"
                  placeholder="50"
                  value={formData.guestCount}
                  onChange={handleChange}
                  error={errors.guestCount}
                  leftIcon={<Users className="w-4 h-4" />}
                  required
                />

                <Input
                  label="Total Budget Envelope (USD)"
                  name="budgetTotal"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="2500"
                  value={formData.budgetTotal}
                  onChange={handleChange}
                  error={errors.budgetTotal}
                  leftIcon={<Wallet className="w-4 h-4" />}
                  helperText="Backend calculates monetary totals with decimal precision."
                  required
                />
              </div>

              {/* Venue / Location */}
              <div>
                <Input
                  label="Venue / Preferred Location"
                  name="location"
                  placeholder="e.g. Skyline Lounge, San Francisco, CA"
                  value={formData.location || ''}
                  onChange={handleChange}
                  leftIcon={<MapPin className="w-4 h-4" />}
                  helperText="Optional venue setting or city."
                />
              </div>

              {/* Notes / Special Instructions */}
              <div>
                <label className="block text-xs font-semibold text-navy-800 dark:text-[#A7B2A8] uppercase tracking-wider mb-1.5">
                  Planning Notes & Themes
                </label>
                <div className="relative">
                  <textarea
                    name="notes"
                    rows={3}
                    placeholder="e.g. Sunset cocktail attire, vegetarian menu options preferred..."
                    value={formData.notes || ''}
                    onChange={handleChange}
                    className="w-full text-xs text-navy-900 dark:text-[#F2F4EF] bg-surface-card border border-input-border dark:border-surface-border rounded-lg p-3 placeholder:text-navy-500 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-2 focus:ring-[#7FA88A]/30 focus:border-[#7FA88A] transition-all resize-none"
                  />
                  <div className="absolute right-3 bottom-3 pointer-events-none text-navy-400 dark:text-[#828E83]">
                    <FileText className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Info Banner */}
              <div className="p-3.5 rounded-xl bg-brand-50/50 dark:bg-[#202821] border border-brand-100 dark:border-[#303A32] flex items-start gap-2.5 text-xs text-navy-600 dark:text-[#A7B2A8]">
                <Info className="w-4 h-4 text-brand-600 dark:text-[#7FA88A] shrink-0 mt-0.5" />
                <p>
                  Creating this event establishes the project record in your database. Next, you can use the AI Planner to synthesize budgets, milestone timelines, and vendor requirements.
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => navigate('/events')}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                  leftIcon={
                    isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )
                  }
                >
                  {isSubmitting ? 'Saving to Database...' : 'Save & Create Event'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
