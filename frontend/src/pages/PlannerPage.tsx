import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Wand2,
  Calendar,
  Users,
  Wallet,
  MapPin,
  CheckCircle2,
  Clock,
  Building,
  Store,
  AlertCircle,
  Loader2,
  ListPlus,
  Info,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { apiClient } from '../services/apiClient';
import { EventPlanRequest, EventPlanResponse } from '../types/planner';
import { EventResponse, EventType } from '../types/event';
import { EVENT_TYPE_LABELS } from '../lib/demoData';

const EVENT_TYPE_OPTIONS = Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export function PlannerPage() {
  const navigate = useNavigate();

  // Events list for task import
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  // Generator form
  const [formData, setFormData] = useState<EventPlanRequest>({
    event_type: 'wedding' as EventType,
    event_name: '',
    event_date: '',
    location: '',
    guest_count: 100,
    budget: 15000,
    currency: 'USD',
    theme_preferences: '',
    additional_requirements: '',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planResult, setPlanResult] = useState<EventPlanResponse | null>(null);

  // Import task state
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    // Load events so user can import tasks to an existing event
    apiClient.getEvents()
      .then((data) => {
        setEvents(data);
        if (data.length > 0) {
          setSelectedEventId(data[0].id);
        }
      })
      .catch(() => {
        // Events optional for planning
      });
  }, []);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.event_name.trim()) {
      errors.event_name = 'Event name is required (3-150 characters).';
    } else if (formData.event_name.trim().length < 3) {
      errors.event_name = 'Event name must be at least 3 characters.';
    }

    if (!formData.event_date) {
      errors.event_date = 'Target event date is required.';
    }

    if (!formData.guest_count || formData.guest_count < 1) {
      errors.guest_count = 'Guest count must be at least 1.';
    }

    if (formData.budget === undefined || Number(formData.budget) < 0) {
      errors.budget = 'Budget must be greater than or equal to 0.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsGenerating(true);
    setPlanError(null);
    setPlanResult(null);
    setImportSuccess(null);

    try {
      const response = await apiClient.generatePlan({
        ...formData,
        guest_count: Number(formData.guest_count),
        budget: Number(formData.budget),
        location: formData.location?.trim() || undefined,
        theme_preferences: formData.theme_preferences?.trim() || undefined,
        additional_requirements: formData.additional_requirements?.trim() || undefined,
      });

      setPlanResult(response);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI generation failed';
      setPlanError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportChecklist = async () => {
    if (!selectedEventId || !planResult || !planResult.task_checklist.length) return;

    setIsImporting(true);
    setImportError(null);
    setImportSuccess(null);

    try {
      const taskPayloads = planResult.task_checklist.map((item) => ({
        title: item.title,
        category: item.category || 'General',
        priority: (['low', 'medium', 'high', 'urgent'].includes(item.priority.toLowerCase())
          ? item.priority.toLowerCase()
          : 'medium') as 'low' | 'medium' | 'high' | 'urgent',
        status: 'todo' as const,
        description: item.deadline_hint ? `Suggested timeframe: ${item.deadline_hint}` : null,
      }));

      const imported = await apiClient.importTasks(selectedEventId, taskPayloads);
      setImportSuccess(`Successfully imported ${imported.length} tasks into the selected event!`);
    } catch (err: unknown) {
      setImportError(err instanceof Error ? err.message : 'Failed to import checklist tasks.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <div className="p-2 rounded-xl bg-purple-100 text-purple-700">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 tracking-tight">
            AI Celebration Planner
          </h1>
          <Badge variant="brand">Qwen 2.5 7B</Badge>
        </div>
        <p className="text-xs sm:text-sm text-navy-500">
          Synthesize custom event concepts, estimated budgets, milestone countdowns, and checklists powered by Hugging Face Inference.
        </p>
      </div>

      {/* Generator Form Card */}
      <Card className="border-brand-100 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Event Parameters</CardTitle>
          <CardDescription>
            Specify your celebration vision, constraints, and aesthetic goals.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Input
                  label="Event Name / Working Title"
                  placeholder="e.g. Liam & Sophia's Garden Wedding"
                  value={formData.event_name}
                  onChange={(e) => setFormData({ ...formData, event_name: e.target.value })}
                  error={formErrors.event_name}
                  required
                />
              </div>

              <div>
                <Select
                  label="Event Type"
                  value={formData.event_type}
                  onChange={(e) =>
                    setFormData({ ...formData, event_type: e.target.value as EventType })
                  }
                  options={EVENT_TYPE_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Input
                  label="Target Date"
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  error={formErrors.event_date}
                  leftIcon={<Calendar className="w-4 h-4" />}
                  required
                />
              </div>

              <div>
                <Input
                  label="Guest Count"
                  type="number"
                  min="1"
                  value={formData.guest_count}
                  onChange={(e) =>
                    setFormData({ ...formData, guest_count: Number(e.target.value) })
                  }
                  error={formErrors.guest_count}
                  leftIcon={<Users className="w-4 h-4" />}
                  required
                />
              </div>

              <div>
                <Input
                  label="Budget Envelope (USD)"
                  type="number"
                  min="0"
                  step="50"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: Number(e.target.value) })}
                  error={formErrors.budget}
                  leftIcon={<Wallet className="w-4 h-4" />}
                  required
                />
              </div>
            </div>

            <div>
              <Input
                label="Location / Venue Setting (Optional)"
                placeholder="e.g. Outdoor botanical garden or Napa Valley winery"
                value={formData.location || ''}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                leftIcon={<MapPin className="w-4 h-4" />}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-navy-800 uppercase tracking-wider mb-1.5">
                  Theme & Aesthetic Preferences
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Modern minimalist with eucalyptus green, gold accents, warm fairy lighting..."
                  value={formData.theme_preferences || ''}
                  onChange={(e) => setFormData({ ...formData, theme_preferences: e.target.value })}
                  className="w-full text-xs text-navy-900 bg-white border border-surface-border rounded-lg p-2.5 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-800 uppercase tracking-wider mb-1.5">
                  Special Requirements & Constraints
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Vegan dinner menu, live acoustic duo for cocktail hour, accessibility needs..."
                  value={formData.additional_requirements || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, additional_requirements: e.target.value })
                  }
                  className="w-full text-xs text-navy-900 bg-white border border-surface-border rounded-lg p-2.5 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
              </div>
            </div>

            {/* Error Banner */}
            {planError && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-3 animate-fadeIn">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-rose-900">AI Plan Generation Notice</p>
                  <p>{planError}</p>
                  <p className="text-[11px] text-rose-600">
                    If Hugging Face is unconfigured, ensure <code className="font-mono bg-rose-100 px-1 py-0.5 rounded">HF_TOKEN</code> is set in <code className="font-mono bg-rose-100 px-1 py-0.5 rounded">backend/.env</code>.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isGenerating}
                leftIcon={
                  isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wand2 className="w-4 h-4" />
                  )
                }
              >
                {isGenerating ? 'Synthesizing Plan with Qwen 2.5...' : 'Generate AI Plan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Loading state indicator during generation */}
      {isGenerating && (
        <Card className="border-purple-200 bg-purple-50/30 p-8 text-center space-y-4 animate-fadeIn">
          <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mx-auto">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h3 className="text-base font-bold text-navy-950">Generating AI Celebration Intelligence</h3>
            <p className="text-xs text-navy-600 mt-1 max-w-md mx-auto">
              Invoking Qwen/Qwen2.5-7B-Instruct via Hugging Face. Synthesizing themes, calculating decimal allocations, structuring milestones, and prioritizing checklists...
            </p>
          </div>
        </Card>
      )}

      {/* Results View */}
      {planResult && (
        <div className="space-y-6 animate-fadeIn">
          {/* Executive Concept & Theme Banner */}
          <div className="bg-gradient-to-r from-navy-900 via-brand-900 to-navy-950 text-white rounded-2xl p-6 sm:p-8 space-y-4 shadow-elevated">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-300" />
                <span className="text-xs uppercase tracking-wider font-semibold text-brand-200">
                  Concept Synthesis
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-brand-100">
                <span className="bg-white/10 px-2.5 py-1 rounded-full font-mono text-[11px]">
                  Model: {planResult.model_used}
                </span>
              </div>
            </div>

            <div>
              <div className="inline-block bg-brand-500/30 border border-brand-400/40 text-brand-200 px-3 py-1 rounded-full text-xs font-semibold mb-2">
                Theme: {planResult.recommended_theme}
              </div>
              <p className="text-sm sm:text-base text-brand-50 leading-relaxed">
                {planResult.event_summary}
              </p>
            </div>
          </div>

          {/* AI Estimate Disclaimer */}
          <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-amber-900">Planning Estimates Notice: </span>
              <span>{planResult.disclaimer}</span>
            </div>
          </div>

          {/* Grid: Budget Breakdown & Task Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section 1: Estimated Budget Breakdown */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-brand-600" />
                    <CardTitle className="text-base">Estimated Budget Allocation</CardTitle>
                  </div>
                  <Badge variant="brand">
                    Est. Total: {planResult.currency} {Number(planResult.total_estimated_budget).toLocaleString()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="divide-y divide-navy-100 max-h-96 overflow-y-auto pr-1">
                  {planResult.budget_breakdown.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-navy-900">{item.item_name}</span>
                          <span className="text-[10px] bg-navy-100 text-navy-600 px-1.5 py-0.5 rounded">
                            {item.category}
                          </span>
                        </div>
                        {item.notes && <p className="text-navy-500 mt-0.5 text-[11px]">{item.notes}</p>}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-navy-900">
                          {planResult.currency} {Number(item.estimated_amount).toLocaleString()}
                        </span>
                        {item.percentage_of_budget && (
                          <p className="text-[10px] text-navy-400">
                            {item.percentage_of_budget.toFixed(1)}%
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Section 2: Task Checklist with Batch Import */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ListPlus className="w-4 h-4 text-brand-600" />
                    <CardTitle className="text-base">Actionable Task Checklist</CardTitle>
                  </div>
                  <Badge variant="brand">{planResult.task_checklist.length} Tasks</Badge>
                </div>
                <CardDescription>
                  Import this checklist directly into an event to track due dates and completion.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Task Checklist Items */}
                <div className="divide-y divide-navy-100 max-h-64 overflow-y-auto pr-1">
                  {planResult.task_checklist.map((task, idx) => (
                    <div key={idx} className="py-2 flex items-start justify-between gap-2 text-xs">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-navy-300 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-navy-900">{task.title}</p>
                          <span className="text-[10px] text-navy-400">
                            Category: {task.category}
                            {task.deadline_hint && ` • ${task.deadline_hint}`}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                          task.priority.toLowerCase() === 'urgent'
                            ? 'bg-rose-100 text-rose-700'
                            : task.priority.toLowerCase() === 'high'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-navy-100 text-navy-600'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Import to Event Section */}
                <div className="p-3.5 bg-brand-50/50 border border-brand-200 rounded-xl space-y-3">
                  <p className="text-xs font-semibold text-navy-900">
                    Import Checklist into Event Tasks
                  </p>

                  {importSuccess && (
                    <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-lg text-xs flex items-center justify-between">
                      <span>{importSuccess}</span>
                      <Button
                        onClick={() => navigate('/timeline')}
                        variant="ghost"
                        size="sm"
                        className="text-emerald-900 underline text-xs p-0 h-auto"
                      >
                        View in Timeline
                      </Button>
                    </div>
                  )}

                  {importError && (
                    <div className="p-2.5 bg-rose-100 text-rose-800 rounded-lg text-xs">
                      {importError}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-center gap-2">
                    <select
                      value={selectedEventId}
                      onChange={(e) => setSelectedEventId(e.target.value)}
                      className="w-full sm:flex-1 text-xs text-navy-900 bg-white border border-surface-border rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-500/20"
                    >
                      {events.length === 0 ? (
                        <option value="">No events available — create an event first</option>
                      ) : (
                        events.map((evt) => (
                          <option key={evt.id} value={evt.id}>
                            {evt.title} ({evt.date})
                          </option>
                        ))
                      )}
                    </select>

                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleImportChecklist}
                      disabled={isImporting || !selectedEventId}
                      leftIcon={
                        isImporting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ListPlus className="w-3.5 h-3.5" />
                        )
                      }
                      className="w-full sm:w-auto shrink-0"
                    >
                      {isImporting ? 'Importing...' : 'Import Tasks'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Section 3: Preparation Timeline Roadmap */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-600" />
                <CardTitle className="text-base">Preparation Timeline Roadmap</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {planResult.preparation_timeline.map((phase, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-navy-50/60 border border-navy-100 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between text-navy-900 font-bold">
                      <span>{phase.phase_name}</span>
                    </div>
                    <span className="inline-block text-[10px] text-brand-700 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded font-medium">
                      {phase.timeframe}
                    </span>
                    <ul className="space-y-1.5 text-navy-600 pt-1">
                      {phase.milestones.map((m, mIdx) => (
                        <li key={mIdx} className="flex items-start gap-1.5 text-[11px]">
                          <span className="text-brand-500 font-bold">•</span>
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Section 4: Venue & Vendor Guidance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Venue Suggestions */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-brand-600" />
                  <CardTitle className="text-base">Venue Archetypes</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {planResult.venue_suggestions.map((venue, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-surface-border text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold text-navy-900">
                      <span>{venue.name}</span>
                      <span className="text-emerald-700 font-mono text-[11px]">
                        Tier: {venue.estimated_cost_tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-navy-500">Type: {venue.venue_type}</p>
                    <p className="text-navy-600 text-[11px]">{venue.suitability_notes}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Vendor Guidance */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-brand-600" />
                  <CardTitle className="text-base">Vendor Sourcing Guidance</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {planResult.vendor_recommendations.map((v, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-surface-border text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold text-navy-900">
                      <span>{v.category}</span>
                      {v.estimated_cost && (
                        <span className="text-brand-700 font-bold">
                          ~{planResult.currency} {Number(v.estimated_cost).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="text-navy-600 text-[11px]">{v.service_description}</p>
                    <p className="text-navy-500 text-[10px] bg-navy-50 p-1.5 rounded">
                      <strong className="text-navy-700">Tips: </strong>
                      {v.selection_tips}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
