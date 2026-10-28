import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  Plus,
  RefreshCw,
  Loader2,
  PieChart as PieChartIcon,
  Trash2,
  Edit3,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { apiClient } from '../services/apiClient';
import { EventResponse } from '../types/event';
import {
  BudgetSummaryResponse,
  BudgetItem,
  BudgetItemCreate,
} from '../types/budget';

export function BudgetPage() {
  const navigate = useNavigate();

  // Events & selection
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [eventsLoading, setEventsLoading] = useState(true);

  // Budget data
  const [summary, setSummary] = useState<BudgetSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals & Feedback
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [itemSubmitting, setItemSubmitting] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add Item form state
  const [newItem, setNewItem] = useState<BudgetItemCreate>({
    category: 'Venue',
    item_name: '',
    planned_amount: 0,
    actual_amount: null,
    notes: '',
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

  // Load budget summary for selected event
  const fetchBudget = useCallback(async (eventId: string) => {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getBudgetSummary(eventId);
      setSummary(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve event budget.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      fetchBudget(selectedEventId);
    }
  }, [selectedEventId, fetchBudget]);

  // Chart data formatting
  const chartData = useMemo(() => {
    if (!summary || !summary.category_breakdown) return [];
    return summary.category_breakdown.map((cat) => ({
      name: cat.category,
      Planned: Number(cat.planned_total),
      Actual: Number(cat.actual_total),
    }));
  }, [summary]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;

    if (!newItem.item_name.trim()) {
      setItemError('Item name is required.');
      return;
    }

    setItemSubmitting(true);
    setItemError(null);

    try {
      await apiClient.createBudgetItem(selectedEventId, {
        category: newItem.category.trim(),
        item_name: newItem.item_name.trim(),
        planned_amount: Number(newItem.planned_amount),
        actual_amount: newItem.actual_amount !== null && newItem.actual_amount !== ''
          ? Number(newItem.actual_amount)
          : null,
        notes: newItem.notes?.trim() || null,
      });

      setIsAddOpen(false);
      setNewItem({
        category: 'Venue',
        item_name: '',
        planned_amount: 0,
        actual_amount: null,
        notes: '',
      });
      setFeedback('Budget item added successfully.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchBudget(selectedEventId);
    } catch (err: unknown) {
      setItemError(err instanceof Error ? err.message : 'Failed to create budget item');
    } finally {
      setItemSubmitting(false);
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !editingItem) return;

    setItemSubmitting(true);
    setItemError(null);

    try {
      await apiClient.updateBudgetItem(selectedEventId, editingItem.id, {
        category: editingItem.category,
        item_name: editingItem.item_name,
        planned_amount: Number(editingItem.planned_amount),
        actual_amount: editingItem.actual_amount !== null && editingItem.actual_amount !== ''
          ? Number(editingItem.actual_amount)
          : null,
        notes: editingItem.notes || null,
      });

      setEditingItem(null);
      setFeedback('Budget item updated successfully.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchBudget(selectedEventId);
    } catch (err: unknown) {
      setItemError(err instanceof Error ? err.message : 'Failed to update budget item');
    } finally {
      setItemSubmitting(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!selectedEventId) return;
    try {
      await apiClient.deleteBudgetItem(selectedEventId, itemId);
      setFeedback('Budget item removed.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchBudget(selectedEventId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete budget item');
    }
  };

  const isOverBudget = summary ? Number(summary.remaining_budget) < 0 : false;

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      {/* Header & Event Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] tracking-tight">
            Budget & Expense Tracking
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 dark:text-[#A7B2A8] mt-0.5">
            Authoritative financial management calculated with exact backend Decimal precision.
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
                  {evt.title} ({evt.currency} {Number(evt.budget_total).toLocaleString()})
                </option>
              ))}
            </select>
            <Button
              onClick={() => fetchBudget(selectedEventId)}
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

      {/* Error alert */}
      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 rounded-xl text-xs flex items-start gap-2.5 animate-fadeIn">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-900 dark:text-rose-200">Budget Service Notice</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Empty / Loading / Content State */}
      {eventsLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-navy-400 dark:text-[#828E83]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600 dark:text-[#7FA88A] mb-2" />
          <p className="text-xs">Loading celebration details...</p>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title="No events to track budget for"
          description="Create your first event to start logging allocations and vendor expenses."
          actionLabel="Create an Event"
          onAction={() => navigate('/events/new')}
        />
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-navy-400 dark:text-[#828E83]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600 dark:text-[#7FA88A] mb-2" />
          <p className="text-xs">Calculating authoritative balances with backend Decimal precision...</p>
        </div>
      ) : summary ? (
        <div className="space-y-6">
          {/* 4 Stat Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Budget */}
            <Card className="hover:border-brand-200 dark:hover:border-[#7FA88A]/40 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 dark:text-[#828E83] uppercase tracking-wider">
                    Total Budget
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] mt-1">
                    {summary.currency} {Number(summary.total_budget).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 dark:text-[#828E83] mt-0.5">Authoritative envelope</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-navy-50 dark:bg-[#202821] text-navy-700 dark:text-[#A7B2A8] flex items-center justify-center border border-navy-100 dark:border-[#303A32]">
                  <Wallet className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Total Planned */}
            <Card className="hover:border-brand-200 dark:hover:border-[#7FA88A]/40 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 dark:text-[#828E83] uppercase tracking-wider">
                    Total Planned
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-brand-700 dark:text-[#7FA88A] mt-1">
                    {summary.currency} {Number(summary.total_planned).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 dark:text-[#828E83] mt-0.5">Allocated line items</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-[#24392B] text-brand-600 dark:text-[#7FA88A] flex items-center justify-center border border-brand-100 dark:border-[#303A32]">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Total Actual Incurred */}
            <Card className="hover:border-brand-200 dark:hover:border-[#7FA88A]/40 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 dark:text-[#828E83] uppercase tracking-wider">
                    Actual Spent
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] mt-1">
                    {summary.currency} {Number(summary.total_actual).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 dark:text-[#828E83] mt-0.5">Incurred vendor costs</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-brand-50/60 dark:bg-[#202821] text-brand-700 dark:text-[#D6B887] flex items-center justify-center border border-brand-200 dark:border-[#303A32]">
                  <TrendingDown className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 4: Remaining Balance */}
            <Card className={`border ${
              isOverBudget
                ? 'border-rose-200 dark:border-rose-900/50 bg-rose-50/20 dark:bg-rose-950/20'
                : 'border-emerald-200 dark:border-[#303A32] bg-emerald-50/20 dark:bg-[#191F1A]'
            }`}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 dark:text-[#828E83] uppercase tracking-wider">
                    Remaining Funds
                  </p>
                  <h3 className={`text-xl sm:text-2xl font-bold mt-1 ${isOverBudget ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-[#7FA88A]'}`}>
                    {summary.currency} {Number(summary.remaining_budget).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 dark:text-[#828E83] mt-0.5">
                    {isOverBudget ? 'Over budget target' : 'Within budget limits'}
                  </p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
                  isOverBudget
                    ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/50'
                    : 'bg-emerald-100 dark:bg-[#24392B] text-emerald-700 dark:text-[#7FA88A] border-emerald-200 dark:border-[#303A32]'
                }`}>
                  <Wallet className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recharts Bar Breakdown */}
          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />
                  <CardTitle className="text-base">Category Allocation Breakdown</CardTitle>
                </div>
                <CardDescription>
                  Comparison of planned allocations versus actual incurred costs per category from the API.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%" minHeight={280}>
                    <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#303A32" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#828E83' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#828E83' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#191F1A',
                          borderRadius: '8px',
                          color: '#F2F4EF',
                          fontSize: '12px',
                          border: '1px solid #303A32',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                      <Bar dataKey="Planned" fill="#7FA88A" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Actual" fill="#D6B887" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Budget Line Items Table */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-navy-100 dark:border-[#303A32]">
              <div>
                <CardTitle className="text-base">Line Item Expenses</CardTitle>
                <CardDescription>
                  Detailed itemized allocations, contracts, and receipts.
                </CardDescription>
              </div>
              <Button
                id="open-add-expense-modal"
                onClick={() => setIsAddOpen(true)}
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Budget Item
              </Button>
            </CardHeader>

            <CardContent className="p-0">
              {summary.items.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-navy-50/70 dark:bg-[#202821] border-b border-navy-100 dark:border-[#303A32] text-navy-600 dark:text-[#A7B2A8] uppercase tracking-wider font-semibold">
                        <th className="py-3 px-4">Item & Category</th>
                        <th className="py-3 px-4 text-right">Planned ({summary.currency})</th>
                        <th className="py-3 px-4 text-right">Actual ({summary.currency})</th>
                        <th className="py-3 px-4">Notes</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-100 dark:divide-[#303A32] text-navy-800 dark:text-[#F2F4EF]">
                      {summary.items.map((item) => (
                        <tr key={item.id} className="hover:bg-navy-50/40 dark:hover:bg-[#202821]/50 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-navy-950 dark:text-[#F2F4EF]">{item.item_name}</p>
                            <span className="inline-block mt-0.5 text-[10px] bg-brand-50 dark:bg-[#24392B] text-brand-700 dark:text-[#96B9A0] px-1.5 py-0.5 rounded border border-brand-100 dark:border-[#303A32]">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-navy-900 dark:text-[#F2F4EF]">
                            {Number(item.planned_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {item.actual_amount !== null && item.actual_amount !== undefined ? (
                              <span className="font-semibold text-emerald-700 dark:text-[#7FA88A]">
                                {Number(item.actual_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="text-navy-400 dark:text-[#828E83] italic">Not logged</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-navy-500 dark:text-[#A7B2A8] max-w-xs truncate">
                            {item.notes || '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingItem({ ...item })}
                                className="p-1.5 text-navy-500 dark:text-[#828E83] hover:text-brand-600 dark:hover:text-[#7FA88A] hover:bg-navy-100 dark:hover:bg-[#202821] rounded"
                                title="Edit Item"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item.id)}
                                className="p-1.5 text-navy-500 dark:text-[#828E83] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                                title="Delete Item"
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
              ) : (
                <div className="py-12 text-center text-navy-400 dark:text-[#828E83] text-xs">
                  No budget line items recorded yet. Click "Add Budget Item" to record costs.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Add Item Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Add Budget Line Item</h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {itemError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {itemError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Item Description / Name</label>
                <Input
                  placeholder="e.g. Venue Rental Deposit, DJ Sound System"
                  value={newItem.item_name}
                  onChange={(e) => setNewItem({ ...newItem, item_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Category</label>
                <Input
                  placeholder="e.g. Venue, Catering, Music, Decor, Photography"
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Planned Amount</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newItem.planned_amount}
                    onChange={(e) => setNewItem({ ...newItem, planned_amount: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Actual Amount (Optional)</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 1200"
                    value={newItem.actual_amount ?? ''}
                    onChange={(e) =>
                      setNewItem({
                        ...newItem,
                        actual_amount: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Notes / Vendor Ref</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Contract signed, 50% deposit due on June 1st"
                  value={newItem.notes || ''}
                  onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
                  className="w-full text-xs text-navy-900 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#101411] border border-input-border dark:border-[#303A32] rounded-lg p-2.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-2 focus:ring-[#7FA88A]/25 focus:border-[#7FA88A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddOpen(false)}
                  disabled={itemSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={itemSubmitting}
                  leftIcon={itemSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {itemSubmitting ? 'Adding...' : 'Add Line Item'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Edit Budget Line Item</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {itemError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {itemError}
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Item Description / Name</label>
                <Input
                  value={editingItem.item_name}
                  onChange={(e) => setEditingItem({ ...editingItem, item_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Category</label>
                <Input
                  value={editingItem.category}
                  onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Planned Amount</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingItem.planned_amount}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, planned_amount: Number(e.target.value) })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Actual Amount</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingItem.actual_amount ?? ''}
                    placeholder="None"
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        actual_amount: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editingItem.notes || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value })}
                  className="w-full text-xs text-navy-900 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#101411] border border-input-border dark:border-[#303A32] rounded-lg p-2.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-2 focus:ring-[#7FA88A]/25 focus:border-[#7FA88A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingItem(null)}
                  disabled={itemSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={itemSubmitting}
                  leftIcon={itemSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {itemSubmitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
