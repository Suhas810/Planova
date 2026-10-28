import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Plus,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Loader2,
  Calendar,
  Trash2,
  Edit3,
  X,
  ListTodo,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { apiClient } from '../services/apiClient';
import { EventResponse } from '../types/event';
import { Task, TaskCreate, TaskPriority, TaskStatus } from '../types/task';
import { formatDate } from '../lib/formatters';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low Priority' },
  { value: 'medium', label: 'Medium Priority' },
  { value: 'high', label: 'High Priority' },
  { value: 'urgent', label: 'Urgent Priority' },
];

export function TimelinePage() {
  const navigate = useNavigate();

  // Events & selection
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [eventsLoading, setEventsLoading] = useState(true);

  // Tasks
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & sorting
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [sortBy, setSortBy] = useState<'priority' | 'due_date'>('priority');

  // Modals & Feedback
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // New task form state
  const [newTask, setNewTask] = useState<TaskCreate>({
    title: '',
    category: 'General',
    priority: 'medium',
    due_date: null,
    description: '',
  });

  // Load events
  useEffect(() => {
    setEventsLoading(true);
    apiClient.getEvents()
      .then((data) => {
        setEvents(data);
        if (data.length > 0) {
          setSelectedEventId(data[0].id);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load events');
      })
      .finally(() => {
        setEventsLoading(false);
      });
  }, []);

  // Load tasks for selected event
  const fetchTasks = useCallback(async (eventId: string) => {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getTasks(eventId);
      setTasks(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load event tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      fetchTasks(selectedEventId);
    }
  }, [selectedEventId, fetchTasks]);

  // Priority weight mapping for meaningful sorting
  const priorityWeight: Record<TaskPriority, number> = {
    urgent: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  // Filtered and sorted tasks
  const processedTasks = useMemo(() => {
    let result = [...tasks];

    if (statusFilter === 'pending') {
      result = result.filter((t) => !t.is_completed);
    } else if (statusFilter === 'completed') {
      result = result.filter((t) => t.is_completed);
    }

    result.sort((a, b) => {
      // Completed tasks always sink to the bottom
      if (a.is_completed !== b.is_completed) {
        return a.is_completed ? 1 : -1;
      }

      if (sortBy === 'priority') {
        const weightA = priorityWeight[a.priority] || 0;
        const weightB = priorityWeight[b.priority] || 0;
        if (weightA !== weightB) return weightB - weightA;
      }

      // Fallback or explicit sort by due_date
      if (a.due_date && b.due_date) {
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      }
      if (a.due_date) return -1;
      if (b.due_date) return 1;

      return a.title.localeCompare(b.title);
    });

    return result;
  }, [tasks, statusFilter, sortBy]);

  // Quick stats
  const totalTasks = tasks.length;
  const completedCount = tasks.filter((t) => t.is_completed).length;
  const pendingCount = totalTasks - completedCount;
  const progressPercent = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  // Toggle completion
  const handleToggleComplete = async (task: Task) => {
    if (!selectedEventId) return;

    const nextCompleted = !task.is_completed;
    const nextStatus: TaskStatus = nextCompleted ? 'completed' : 'todo';

    try {
      await apiClient.updateTask(selectedEventId, task.id, {
        is_completed: nextCompleted,
        status: nextStatus,
      });

      // Optimistic UI update
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, is_completed: nextCompleted, status: nextStatus } : t))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to toggle task');
      await fetchTasks(selectedEventId);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;

    if (!newTask.title.trim()) {
      setTaskError('Task title is required.');
      return;
    }

    setIsSubmitting(true);
    setTaskError(null);

    try {
      await apiClient.createTask(selectedEventId, {
        title: newTask.title.trim(),
        category: newTask.category?.trim() || null,
        priority: newTask.priority,
        due_date: newTask.due_date ? new Date(newTask.due_date).toISOString() : null,
        description: newTask.description?.trim() || null,
      });

      setIsAddOpen(false);
      setNewTask({
        title: '',
        category: 'General',
        priority: 'medium',
        due_date: null,
        description: '',
      });
      setFeedback('Task created successfully.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchTasks(selectedEventId);
    } catch (err: unknown) {
      setTaskError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !editingTask) return;

    setIsSubmitting(true);
    setTaskError(null);

    try {
      await apiClient.updateTask(selectedEventId, editingTask.id, {
        title: editingTask.title,
        category: editingTask.category || null,
        priority: editingTask.priority,
        due_date: editingTask.due_date ? new Date(editingTask.due_date).toISOString() : null,
        description: editingTask.description || null,
      });

      setEditingTask(null);
      setFeedback('Task updated successfully.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchTasks(selectedEventId);
    } catch (err: unknown) {
      setTaskError(err instanceof Error ? err.message : 'Failed to update task');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!selectedEventId) return;
    try {
      await apiClient.deleteTask(selectedEventId, taskId);
      setFeedback('Task removed.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchTasks(selectedEventId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-5xl mx-auto">
      {/* Header & Event Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] tracking-tight">
            Preparation Timeline & Tasks
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 dark:text-[#A7B2A8] mt-0.5">
            Actionable countdown checklists and milestone roadmaps synced to PostgreSQL.
          </p>
        </div>

        {events.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-navy-700 dark:text-[#A7B2A8] whitespace-nowrap">
              Celebration:
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="text-xs font-medium text-navy-900 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-[#7FA88A]/20 shadow-sm outline-none"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id} className="bg-surface-card dark:bg-[#191F1A] text-navy-900 dark:text-[#F2F4EF]">
                  {evt.title} ({evt.date})
                </option>
              ))}
            </select>
            <Button
              onClick={() => fetchTasks(selectedEventId)}
              variant="ghost"
              size="sm"
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
        )}
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div className="p-3 bg-emerald-50 dark:bg-[#24392B] border border-emerald-200 dark:border-[#303A32] text-emerald-800 dark:text-[#7FA88A] rounded-xl text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#7FA88A] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 rounded-xl text-xs flex items-start gap-2.5 animate-fadeIn">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-900 dark:text-rose-200">Task Service Notice</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Empty State when no events exist */}
      {!eventsLoading && events.length === 0 ? (
        <EmptyState
          title="No events to plan tasks for"
          description="Create your first event to start generating preparation checklists and milestones."
          actionLabel="Create an Event"
          onAction={() => navigate('/events/new')}
        />
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-navy-400 dark:text-[#828E83]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600 dark:text-[#7FA88A] mb-2" />
          <p className="text-xs">Loading task countdowns and milestones...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Progress Overview Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Card className="p-4">
              <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                Total Tasks
              </p>
              <h3 className="text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] mt-1">{totalTasks}</h3>
            </Card>

            <Card className="p-4">
              <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                Pending Actions
              </p>
              <h3 className="text-2xl font-bold text-amber-600 dark:text-[#D6B887] mt-1">{pendingCount}</h3>
            </Card>

            <Card className="p-4">
              <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                Completed
              </p>
              <h3 className="text-2xl font-bold text-emerald-600 dark:text-[#7FA88A] mt-1">{completedCount}</h3>
            </Card>

            <Card className="p-4">
              <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                Checklist Progress
              </p>
              <div className="flex items-center gap-2 mt-1">
                <h3 className="text-2xl font-bold text-brand-600 dark:text-[#7FA88A]">{progressPercent}%</h3>
              </div>
              <div className="w-full bg-navy-100 dark:bg-[#202821] h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-brand-600 dark:bg-[#7FA88A] h-full transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </Card>
          </div>

          {/* Task Actions & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-card dark:bg-[#191F1A] p-4 rounded-xl border border-surface-border dark:border-[#303A32]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-surface-border dark:border-[#303A32] p-0.5 bg-surface-subtle dark:bg-[#101411] text-xs">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    statusFilter === 'all'
                      ? 'bg-surface-card dark:bg-[#24392B] text-navy-950 dark:text-[#F2F4EF] shadow-sm'
                      : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-900 dark:hover:text-[#F2F4EF]'
                  }`}
                >
                  All ({totalTasks})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('pending')}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    statusFilter === 'pending'
                      ? 'bg-surface-card dark:bg-[#24392B] text-navy-950 dark:text-[#F2F4EF] shadow-sm'
                      : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-900 dark:hover:text-[#F2F4EF]'
                  }`}
                >
                  Pending ({pendingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('completed')}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    statusFilter === 'completed'
                      ? 'bg-surface-card dark:bg-[#24392B] text-navy-950 dark:text-[#F2F4EF] shadow-sm'
                      : 'text-navy-600 dark:text-[#A7B2A8] hover:text-navy-900 dark:hover:text-[#F2F4EF]'
                  }`}
                >
                  Completed ({completedCount})
                </button>
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'priority' | 'due_date')}
                className="text-xs text-navy-700 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#101411] border border-surface-border dark:border-[#303A32] rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-[#7FA88A]/20 outline-none"
              >
                <option value="priority" className="bg-surface-card dark:bg-[#191F1A]">Sort: Highest Priority</option>
                <option value="due_date" className="bg-surface-card dark:bg-[#191F1A]">Sort: Due Date</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={() => navigate('/planner')}
                variant="outline"
                size="sm"
                leftIcon={<Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-[#7FA88A]" />}
              >
                AI Planner Import
              </Button>
              <Button
                id="quick-add-task-input"
                onClick={() => setIsAddOpen(true)}
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Task
              </Button>
            </div>
          </div>

          {/* Task List */}
          {processedTasks.length > 0 ? (
            <div className="space-y-2.5">
              {processedTasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                    task.is_completed
                      ? 'bg-surface-subtle/50 dark:bg-[#191F1A]/50 border-surface-border dark:border-[#303A32] opacity-75'
                      : 'bg-surface-card dark:bg-[#191F1A] border-surface-border dark:border-[#303A32] hover:border-brand-500/40 dark:hover:border-[#7FA88A]/40 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task)}
                      className="mt-0.5 text-navy-400 hover:text-brand-600 dark:hover:text-[#7FA88A] transition-colors shrink-0"
                      title={task.is_completed ? 'Mark pending' : 'Mark completed'}
                    >
                      {task.is_completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#7FA88A]" />
                      ) : (
                        <Circle className="w-5 h-5 text-navy-300 dark:text-[#828E83] hover:text-brand-600 dark:hover:text-[#7FA88A]" />
                      )}
                    </button>

                    <div className="space-y-1 min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          task.is_completed
                            ? 'line-through text-navy-400 dark:text-[#828E83]'
                            : 'text-navy-950 dark:text-[#F2F4EF]'
                        }`}
                      >
                        {task.title}
                      </p>

                      {task.description && (
                        <p className="text-xs text-navy-500 dark:text-[#A7B2A8] leading-relaxed">
                          {task.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                        {task.category && (
                          <span className="bg-navy-100 dark:bg-[#202821] text-navy-700 dark:text-[#A7B2A8] px-2 py-0.5 rounded font-medium border border-navy-200 dark:border-[#303A32]">
                            {task.category}
                          </span>
                        )}

                        <span
                          className={`font-semibold uppercase px-2 py-0.5 rounded text-[10px] ${
                            task.priority === 'urgent'
                              ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50'
                              : task.priority === 'high'
                              ? 'bg-amber-100 dark:bg-[#2c2417] text-amber-800 dark:text-[#D6B887] border border-amber-200 dark:border-[#524128]'
                              : 'bg-navy-100 dark:bg-[#202821] text-navy-600 dark:text-[#A7B2A8] border border-navy-200 dark:border-[#303A32]'
                          }`}
                        >
                          {task.priority}
                        </span>

                        {task.due_date && (
                          <span className="flex items-center gap-1 text-navy-500 dark:text-[#828E83]">
                            <Calendar className="w-3 h-3 text-navy-400 dark:text-[#828E83]" />
                            {formatDate(task.due_date)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setEditingTask({ ...task })}
                      className="p-1.5 text-navy-400 dark:text-[#828E83] hover:text-brand-600 dark:hover:text-[#7FA88A] hover:bg-navy-100 dark:hover:bg-[#202821] rounded"
                      title="Edit Task"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-1.5 text-navy-400 dark:text-[#828E83] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                      title="Delete Task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-[#24392B] text-brand-600 dark:text-[#7FA88A] flex items-center justify-center mx-auto border border-brand-100 dark:border-[#303A32]">
                <ListTodo className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-navy-900 dark:text-[#F2F4EF]">No tasks found</h3>
              <p className="text-xs text-navy-500 dark:text-[#A7B2A8] max-w-sm mx-auto">
                There are no tasks matching your filter. Add a new task manually or import a customized checklist from the AI Planner.
              </p>
              <div className="pt-2 flex items-center justify-center gap-2">
                <Button
                  onClick={() => setIsAddOpen(true)}
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Task
                </Button>
                <Button
                  onClick={() => navigate('/planner')}
                  variant="outline"
                  size="sm"
                  leftIcon={<Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-[#7FA88A]" />}
                >
                  Generate with AI
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Add Task Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Add Checklist Task</h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {taskError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {taskError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Task Title</label>
                <Input
                  placeholder="e.g. Schedule floral centerpiece tasting"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Category</label>
                  <Input
                    placeholder="e.g. Catering, Decor"
                    value={newTask.category || ''}
                    onChange={(e) => setNewTask({ ...newTask, category: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Priority</label>
                  <Select
                    value={newTask.priority || 'medium'}
                    onChange={(e) =>
                      setNewTask({ ...newTask, priority: e.target.value as TaskPriority })
                    }
                    options={PRIORITY_OPTIONS}
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Due Date (Optional)</label>
                <Input
                  type="date"
                  value={newTask.due_date ? newTask.due_date.split('T')[0] : ''}
                  onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value || null })}
                  leftIcon={<Calendar className="w-4 h-4" />}
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Notes / Description</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Confirm guest allergies and dietary requests beforehand"
                  value={newTask.description || ''}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full text-xs text-navy-900 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#101411] border border-input-border dark:border-[#303A32] rounded-lg p-2.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-2 focus:ring-[#7FA88A]/25 focus:border-[#7FA88A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                  leftIcon={isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {isSubmitting ? 'Creating...' : 'Create Task'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Edit Task</h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {taskError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {taskError}
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Task Title</label>
                <Input
                  value={editingTask.title}
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Category</label>
                  <Input
                    value={editingTask.category || ''}
                    onChange={(e) => setEditingTask({ ...editingTask, category: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Priority</label>
                  <Select
                    value={editingTask.priority}
                    onChange={(e) =>
                      setEditingTask({ ...editingTask, priority: e.target.value as TaskPriority })
                    }
                    options={PRIORITY_OPTIONS}
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Due Date</label>
                <Input
                  type="date"
                  value={editingTask.due_date ? editingTask.due_date.split('T')[0] : ''}
                  onChange={(e) =>
                    setEditingTask({ ...editingTask, due_date: e.target.value || null })
                  }
                  leftIcon={<Calendar className="w-4 h-4" />}
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editingTask.description || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                  className="w-full text-xs text-navy-900 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#101411] border border-input-border dark:border-[#303A32] rounded-lg p-2.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-2 focus:ring-[#7FA88A]/25 focus:border-[#7FA88A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingTask(null)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                  leftIcon={isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
