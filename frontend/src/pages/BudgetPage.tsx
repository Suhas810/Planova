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
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 tracking-tight">
            Budget & Expense Tracking
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 mt-0.5">
            Authoritative financial management calculated with exact backend Decimal precision.
          </p>
        </div>

        {events.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-navy-700 whitespace-nowrap">
              Celebration:
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="text-xs font-medium text-navy-900 bg-white border border-surface-border rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-brand-500/20 shadow-sm"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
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
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Error alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-2.5 animate-fadeIn">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-900">Budget Service Notice</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Empty State when no events exist */}
      {!eventsLoading && events.length === 0 ? (
        <EmptyState
          title="No events to track budget for"
          description="Create your first event to start logging allocations and vendor expenses."
          actionLabel="Create an Event"
          onAction={() => navigate('/events/new')}
        />
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-navy-400">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600 mb-2" />
          <p className="text-xs">Calculating authoritative balances with backend Decimal precision...</p>
        </div>
      ) : summary ? (
        <div className="space-y-6">
          {/* 4 Stat Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Budget */}
            <Card className="hover:border-brand-200 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Total Budget
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-navy-950 mt-1">
                    {summary.currency} {Number(summary.total_budget).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 mt-0.5">Authoritative envelope</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-navy-50 text-navy-700 flex items-center justify-center border border-navy-100">
                  <Wallet className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Total Planned */}
            <Card className="hover:border-brand-200 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Total Planned
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-brand-700 mt-1">
                    {summary.currency} {Number(summary.total_planned).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 mt-0.5">Allocated line items</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center border border-brand-100">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Total Actual Incurred */}
            <Card className="hover:border-brand-200 transition-colors">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Actual Spent
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-navy-950 mt-1">
                    {summary.currency} {Number(summary.total_actual).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 mt-0.5">Incurred vendor costs</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
                  <TrendingDown className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>

            {/* Card 4: Remaining Balance */}
            <Card className={`border ${isOverBudget ? 'border-rose-200 bg-rose-50/20' : 'border-emerald-200 bg-emerald-50/20'}`}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">
                    Remaining Funds
                  </p>
                  <h3 className={`text-xl sm:text-2xl font-bold mt-1 ${isOverBudget ? 'text-rose-700' : 'text-emerald-700'}`}>
                    {summary.currency} {Number(summary.remaining_budget).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </h3>
                  <p className="text-xs text-navy-400 mt-0.5">
                    {isOverBudget ? 'Over budget target' : 'Within budget limits'}
                  </p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
                  isOverBudget
                    ? 'bg-rose-100 text-rose-700 border-rose-200'
                    : 'bg-emerald-100 text-emerald-700 border-emerald-200'
                }`}>
                  <Wallet className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recharts Bar Breakdown (Rendered only when meaningful data exists) */}
          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-brand-600" />
                  <CardTitle className="text-base">Category Allocation Breakdown</CardTitle>
                </div>
                <CardDescription>
                  Comparison of planned allocations versus actual incurred costs per category from the API.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderRadius: '8px',
                          color: '#FFF',
                          fontSize: '12px',
                          border: 'none',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                      <Bar dataKey="Planned" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Actual" fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Budget Line Items Table */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-navy-100">
              <div>
                <CardTitle className="text-base">Line Item Expenses</CardTitle>
                <CardDescription>
                  Detailed itemized allocations, contracts, and receipts.
                </CardDescription>
              </div>
              <Button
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
                      <tr className="bg-navy-50/70 border-b border-navy-100 text-navy-600 uppercase tracking-wider font-semibold">
                        <th className="py-3 px-4">Item & Category</th>
                        <th className="py-3 px-4 text-right">Planned ({summary.currency})</th>
                        <th className="py-3 px-4 text-right">Actual ({summary.currency})</th>
                        <th className="py-3 px-4">Notes</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-100 text-navy-800">
                      {summary.items.map((item) => (
                        <tr key={item.id} className="hover:bg-navy-50/40 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-navy-950">{item.item_name}</p>
                            <span className="inline-block mt-0.5 text-[10px] bg-brand-50 text-brand-700 px-1.5 py-0.5 rounded border border-brand-100">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-navy-900">
                            {Number(item.planned_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {item.actual_amount !== null && item.actual_amount !== undefined ? (
                              <span className="font-semibold text-emerald-700">
                                {Number(item.actual_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="text-navy-400 italic">Not logged</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-navy-500 max-w-xs truncate">
                            {item.notes || '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingItem({ ...item })}
                                className="p-1.5 text-navy-500 hover:text-brand-600 hover:bg-navy-100 rounded"
                                title="Edit Item"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item.id)}
                                className="p-1.5 text-navy-500 hover:text-rose-600 hover:bg-rose-50 rounded"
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
                <div className="py-12 text-center text-navy-400 text-xs">
                  No budget line items recorded yet. Click "Add Budget Item" to record costs.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Add Item Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-navy-100">
              <h3 className="text-base font-bold text-navy-900">Add Budget Line Item</h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-navy-400 hover:text-navy-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {itemError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
                {itemError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 mb-1">Item Description / Name</label>
                <Input
                  placeholder="e.g. Venue Rental Deposit, DJ Sound System"
                  value={newItem.item_name}
                  onChange={(e) => setNewItem({ ...newItem, item_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 mb-1">Category</label>
                <Input
                  placeholder="e.g. Venue, Catering, Music, Decor, Photography"
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Planned Amount</label>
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
                  <label className="block font-medium text-navy-800 mb-1">Actual Amount (Optional)</label>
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
                <label className="block font-medium text-navy-800 mb-1">Notes / Vendor Ref</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Contract signed, 50% deposit due on June 1st"
                  value={newItem.notes || ''}
                  onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
                  className="w-full text-xs text-navy-900 bg-white border border-surface-border rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-navy-100">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-navy-100">
              <h3 className="text-base font-bold text-navy-900">Edit Budget Line Item</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-navy-400 hover:text-navy-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {itemError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
                {itemError}
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 mb-1">Item Description / Name</label>
                <Input
                  value={editingItem.item_name}
                  onChange={(e) => setEditingItem({ ...editingItem, item_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 mb-1">Category</label>
                <Input
                  value={editingItem.category}
                  onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 mb-1">Planned Amount</label>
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
                  <label className="block font-medium text-navy-800 mb-1">Actual Amount</label>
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
                <label className="block font-medium text-navy-800 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editingItem.notes || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value })}
                  className="w-full text-xs text-navy-900 bg-white border border-surface-border rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-navy-100">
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
