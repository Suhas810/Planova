import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users2,
  Mail,
  Phone,
  Globe,
  Plus,
  Trash2,
  Edit3,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card, CardContent } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { apiClient } from '../services/apiClient';
import { EventResponse } from '../types/event';
import { Vendor, VendorCreate, VendorStatus } from '../types/vendor';
import { Guest, GuestCreate, RSVPStatus } from '../types/guest';
import { formatCurrency } from '../lib/formatters';

const VENDOR_STATUS_OPTIONS = [
  { value: 'researching', label: 'Researching' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'booked', label: 'Booked' },
  { value: 'declined', label: 'Declined' },
];

const RSVP_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending RSVP' },
  { value: 'attending', label: 'Attending' },
  { value: 'declined', label: 'Declined' },
  { value: 'tentative', label: 'Tentative' },
];

export function VendorsPage() {
  const navigate = useNavigate();

  // Events & selection
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [eventsLoading, setEventsLoading] = useState(true);

  // Active tab
  const [activeTab, setActiveTab] = useState<'vendors' | 'guests'>('vendors');

  // Vendors state
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [isAddVendorOpen, setIsAddVendorOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);

  const [newVendor, setNewVendor] = useState<VendorCreate>({
    name: '',
    category: 'Catering',
    contact_info: '',
    email: '',
    phone: '',
    website: '',
    estimated_cost: null,
    actual_cost: null,
    status: 'researching',
    notes: '',
  });

  // Guests state
  const [guests, setGuests] = useState<Guest[]>([]);
  const [guestsLoading, setGuestsLoading] = useState(false);
  const [isAddGuestOpen, setIsAddGuestOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);

  const [newGuest, setNewGuest] = useState<GuestCreate>({
    name: '',
    email: '',
    rsvp_status: 'pending',
    plus_ones: 0,
    dietary_notes: '',
    notes: '',
  });

  // Common modals and feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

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
        setGeneralError(err instanceof Error ? err.message : 'Failed to load events');
      })
      .finally(() => {
        setEventsLoading(false);
      });
  }, []);

  // Fetch vendors
  const fetchVendors = useCallback(async (eventId: string) => {
    if (!eventId) return;
    setVendorsLoading(true);
    try {
      const data = await apiClient.getVendors(eventId);
      setVendors(data);
    } catch (err: unknown) {
      setGeneralError(err instanceof Error ? err.message : 'Failed to load vendors');
    } finally {
      setVendorsLoading(false);
    }
  }, []);

  // Fetch guests
  const fetchGuests = useCallback(async (eventId: string) => {
    if (!eventId) return;
    setGuestsLoading(true);
    try {
      const data = await apiClient.getGuests(eventId);
      setGuests(data);
    } catch (err: unknown) {
      setGeneralError(err instanceof Error ? err.message : 'Failed to load guests');
    } finally {
      setGuestsLoading(false);
    }
  }, []);

  // Sync on event switch
  useEffect(() => {
    if (selectedEventId) {
      fetchVendors(selectedEventId);
      fetchGuests(selectedEventId);
    }
  }, [selectedEventId, fetchVendors, fetchGuests]);

  // Guest stats
  const guestStats = useMemo(() => {
    const totalGuests = guests.length;
    let attendingHeadcount = 0;
    let pendingCount = 0;
    let declinedCount = 0;

    guests.forEach((g) => {
      if (g.rsvp_status === 'attending') {
        attendingHeadcount += 1 + (g.plus_ones || 0);
      } else if (g.rsvp_status === 'declined') {
        declinedCount += 1;
      } else {
        pendingCount += 1;
      }
    });

    return { totalGuests, attendingHeadcount, pendingCount, declinedCount };
  }, [guests]);

  // Vendor handlers
  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;

    if (!newVendor.name.trim() || !newVendor.category.trim()) {
      setFormError('Vendor name and category are required.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      await apiClient.createVendor(selectedEventId, {
        name: newVendor.name.trim(),
        category: newVendor.category.trim(),
        contact_info: newVendor.contact_info?.trim() || null,
        email: newVendor.email?.trim() || null,
        phone: newVendor.phone?.trim() || null,
        website: newVendor.website?.trim() || null,
        estimated_cost: newVendor.estimated_cost ? Number(newVendor.estimated_cost) : null,
        actual_cost: newVendor.actual_cost ? Number(newVendor.actual_cost) : null,
        status: newVendor.status,
        notes: newVendor.notes?.trim() || null,
      });

      setIsAddVendorOpen(false);
      setNewVendor({
        name: '',
        category: 'Catering',
        contact_info: '',
        email: '',
        phone: '',
        website: '',
        estimated_cost: null,
        actual_cost: null,
        status: 'researching',
        notes: '',
      });
      setFeedback('Vendor record saved successfully.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchVendors(selectedEventId);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to add vendor');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !editingVendor) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      await apiClient.updateVendor(selectedEventId, editingVendor.id, {
        name: editingVendor.name,
        category: editingVendor.category,
        contact_info: editingVendor.contact_info || null,
        email: editingVendor.email || null,
        phone: editingVendor.phone || null,
        website: editingVendor.website || null,
        estimated_cost: editingVendor.estimated_cost ? Number(editingVendor.estimated_cost) : null,
        actual_cost: editingVendor.actual_cost ? Number(editingVendor.actual_cost) : null,
        status: editingVendor.status,
        notes: editingVendor.notes || null,
      });

      setEditingVendor(null);
      setFeedback('Vendor updated successfully.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchVendors(selectedEventId);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to update vendor');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteVendor = async (vendorId: string) => {
    if (!selectedEventId) return;
    try {
      await apiClient.deleteVendor(selectedEventId, vendorId);
      setFeedback('Vendor removed.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchVendors(selectedEventId);
    } catch (err: unknown) {
      setGeneralError(err instanceof Error ? err.message : 'Failed to delete vendor');
    }
  };

  // Guest handlers
  const handleCreateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;

    if (!newGuest.name.trim()) {
      setFormError('Guest name is required.');
      return;
    }

    if (newGuest.email && !newGuest.email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      await apiClient.createGuest(selectedEventId, {
        name: newGuest.name.trim(),
        email: newGuest.email?.trim() || null,
        rsvp_status: newGuest.rsvp_status,
        plus_ones: Number(newGuest.plus_ones) || 0,
        dietary_notes: newGuest.dietary_notes?.trim() || null,
        notes: newGuest.notes?.trim() || null,
      });

      setIsAddGuestOpen(false);
      setNewGuest({
        name: '',
        email: '',
        rsvp_status: 'pending',
        plus_ones: 0,
        dietary_notes: '',
        notes: '',
      });
      setFeedback('Guest added to attendee list.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchGuests(selectedEventId);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to add guest');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !editingGuest) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      await apiClient.updateGuest(selectedEventId, editingGuest.id, {
        name: editingGuest.name,
        email: editingGuest.email || null,
        rsvp_status: editingGuest.rsvp_status,
        plus_ones: Number(editingGuest.plus_ones) || 0,
        dietary_notes: editingGuest.dietary_notes || null,
        notes: editingGuest.notes || null,
      });

      setEditingGuest(null);
      setFeedback('Guest record updated.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchGuests(selectedEventId);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to update guest');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGuest = async (guestId: string) => {
    if (!selectedEventId) return;
    try {
      await apiClient.deleteGuest(selectedEventId, guestId);
      setFeedback('Guest removed from list.');
      setTimeout(() => setFeedback(null), 3500);
      await fetchGuests(selectedEventId);
    } catch (err: unknown) {
      setGeneralError(err instanceof Error ? err.message : 'Failed to delete guest');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      {/* Header & Event Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] tracking-tight">
            Vendors & Guest Management
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 dark:text-[#A7B2A8] mt-0.5">
            Organize suppliers, quotations, attendee RSVPs, and dietary requests.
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
              onClick={() => {
                fetchVendors(selectedEventId);
                fetchGuests(selectedEventId);
              }}
              variant="ghost"
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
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

      {/* General error alert */}
      {generalError && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 rounded-xl text-xs flex items-start gap-2.5 animate-fadeIn">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-900 dark:text-rose-200">Service Notice</p>
            <p className="mt-0.5">{generalError}</p>
          </div>
        </div>
      )}

      {/* Empty State when no events exist */}
      {!eventsLoading && events.length === 0 ? (
        <EmptyState
          title="No events to manage contacts for"
          description="Create your first event to start organizing vendors and attendee invitations."
          actionLabel="Create an Event"
          onAction={() => navigate('/events/new')}
        />
      ) : (
        <div className="space-y-6">
          {/* Tab Selector Buttons */}
          <div className="flex items-center gap-3 border-b border-navy-100 dark:border-[#303A32] pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('vendors')}
              className={`pb-2 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 ${activeTab === 'vendors'
                  ? 'border-brand-600 dark:border-[#7FA88A] text-brand-700 dark:text-[#7FA88A]'
                  : 'border-transparent text-navy-500 dark:text-[#828E83] hover:text-navy-900 dark:hover:text-[#F2F4EF]'
                }`}
            >
              Vendor Directory ({vendors.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guests')}
              className={`pb-2 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 ${activeTab === 'guests'
                  ? 'border-brand-600 dark:border-[#7FA88A] text-brand-700 dark:text-[#7FA88A]'
                  : 'border-transparent text-navy-500 dark:text-[#828E83] hover:text-navy-900 dark:hover:text-[#F2F4EF]'
                }`}
            >
              Guest List & RSVPs ({guests.length})
            </button>
          </div>

          {/* TAB 1: VENDORS */}
          {activeTab === 'vendors' && (
            <div className="space-y-6">
              {/* Notice */}
              <div className="p-3.5 rounded-xl bg-navy-50 dark:bg-[#191F1A] border border-navy-200 dark:border-[#303A32] flex items-start gap-3 text-xs text-navy-600 dark:text-[#A7B2A8]">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-[#7FA88A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900 dark:text-[#F2F4EF]">Real Vendor Coordination Notice</p>
                  <p className="mt-0.5">
                    Planova stores vendor quotes and contact details for planning. Vendor contact and bookings are managed directly by you.
                  </p>
                </div>
              </div>

              {/* Vendors Toolbar */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Contracted & Sourced Vendors</h2>
                  <p className="text-xs text-navy-500 dark:text-[#828E83]">Service providers and pricing quotes</p>
                </div>
                <Button
                  onClick={() => setIsAddVendorOpen(true)}
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Vendor
                </Button>
              </div>

              {/* Vendors Grid */}
              {vendorsLoading ? (
                <div className="flex flex-col items-center justify-center py-12 text-navy-400 dark:text-[#828E83]">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-600 dark:text-[#7FA88A] mb-2" />
                  <p className="text-xs">Loading vendor records...</p>
                </div>
              ) : vendors.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {vendors.map((vendor) => (
                    <Card key={vendor.id} className="p-5 flex flex-col justify-between space-y-4 hover:border-brand-200 dark:hover:border-[#7FA88A]/40 transition-colors">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] font-semibold bg-brand-50 dark:bg-[#24392B] text-brand-700 dark:text-[#96B9A0] border border-brand-100 dark:border-[#303A32] px-2 py-0.5 rounded">
                            {vendor.category}
                          </span>
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${vendor.status === 'booked'
                                ? 'bg-emerald-100 dark:bg-[#24392B] text-emerald-700 dark:text-[#7FA88A]'
                                : vendor.status === 'contacted'
                                  ? 'bg-brand-100 dark:bg-[#202821] text-brand-700 dark:text-[#96B9A0]'
                                  : vendor.status === 'declined'
                                    ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                    : 'bg-navy-100 dark:bg-[#202821] text-navy-600 dark:text-[#A7B2A8]'
                              }`}
                          >
                            {vendor.status}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">{vendor.name}</h4>
                          {vendor.contact_info && (
                            <p className="text-xs text-navy-500 dark:text-[#A7B2A8] mt-0.5">{vendor.contact_info}</p>
                          )}
                        </div>

                        {/* Contact details */}
                        <div className="space-y-1 text-xs text-navy-600 dark:text-[#A7B2A8] pt-1">
                          {vendor.email && (
                            <a
                              href={`mailto:${vendor.email}`}
                              className="flex items-center gap-1.5 text-brand-600 dark:text-[#7FA88A] hover:underline truncate"
                            >
                              <Mail className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{vendor.email}</span>
                            </a>
                          )}
                          {vendor.phone && (
                            <a
                              href={`tel:${vendor.phone}`}
                              className="flex items-center gap-1.5 text-navy-700 dark:text-[#F2F4EF] hover:underline"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                              <span>{vendor.phone}</span>
                            </a>
                          )}
                          {vendor.website && (
                            <a
                              href={vendor.website}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 text-navy-500 dark:text-[#828E83] hover:underline truncate"
                            >
                              <Globe className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{vendor.website}</span>
                            </a>
                          )}
                        </div>

                        {/* Financial quotes */}
                        <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-navy-100 dark:border-[#303A32]">
                          <div>
                            <span className="text-[10px] text-navy-400 dark:text-[#828E83] block">Est. Cost</span>
                            <span className="font-semibold text-navy-900 dark:text-[#F2F4EF]">
                              {vendor.estimated_cost ? formatCurrency(Number(vendor.estimated_cost)) : '—'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-navy-400 dark:text-[#828E83] block">Actual Cost</span>
                            <span className="font-bold text-emerald-700 dark:text-[#7FA88A]">
                              {vendor.actual_cost ? formatCurrency(Number(vendor.actual_cost)) : '—'}
                            </span>
                          </div>
                        </div>

                        {vendor.notes && (
                          <p className="text-[11px] text-navy-500 dark:text-[#A7B2A8] bg-navy-50 dark:bg-[#101411] p-2 rounded leading-relaxed border border-navy-100 dark:border-[#303A32]">
                            {vendor.notes}
                          </p>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-navy-100 dark:border-[#303A32]">
                        <button
                          type="button"
                          onClick={() => setEditingVendor({ ...vendor })}
                          className="p-1.5 text-navy-400 dark:text-[#828E83] hover:text-brand-600 dark:hover:text-[#7FA88A] hover:bg-navy-100 dark:hover:bg-[#202821] rounded text-xs inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVendor(vendor.id)}
                          className="p-1.5 text-navy-400 dark:text-[#828E83] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded text-xs inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="p-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-[#24392B] text-brand-600 dark:text-[#7FA88A] flex items-center justify-center mx-auto border border-brand-100 dark:border-[#303A32]">
                    <Users2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-navy-900 dark:text-[#F2F4EF]">No vendors registered yet</h3>
                  <p className="text-xs text-navy-500 dark:text-[#A7B2A8] max-w-sm mx-auto">
                    Add photographers, caterers, florists, and DJs to track contact info and actual costs.
                  </p>
                  <Button
                    onClick={() => setIsAddVendorOpen(true)}
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add First Vendor
                  </Button>
                </Card>
              )}
            </div>
          )}

          {/* TAB 2: GUESTS */}
          {activeTab === 'guests' && (
            <div className="space-y-6">
              {/* Notice */}
              <div className="p-3.5 rounded-xl bg-brand-50/50 dark:bg-[#191F1A] border border-brand-100 dark:border-[#303A32] flex items-start gap-3 text-xs text-navy-600 dark:text-[#A7B2A8]">
                <Users className="w-4 h-4 text-brand-600 dark:text-[#7FA88A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900 dark:text-[#F2F4EF]">Guest List & Attendance Tracker</p>
                  <p className="mt-0.5">
                    Record attendee confirmations, plus-one companions, and dietary requirements. Invitations and confirmations are tracked manually.
                  </p>
                </div>
              </div>

              {/* Guest Overview Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Card className="p-4">
                  <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                    Total Invites
                  </p>
                  <h3 className="text-2xl font-bold text-navy-950 dark:text-[#F2F4EF] mt-1">
                    {guestStats.totalGuests}
                  </h3>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                    Confirmed Attending
                  </p>
                  <h3 className="text-2xl font-bold text-emerald-600 dark:text-[#7FA88A] mt-1">
                    {guestStats.attendingHeadcount} <span className="text-xs text-navy-400 dark:text-[#828E83] font-normal">headcount</span>
                  </h3>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                    Pending RSVPs
                  </p>
                  <h3 className="text-2xl font-bold text-amber-600 dark:text-[#D6B887] mt-1">
                    {guestStats.pendingCount}
                  </h3>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-navy-500 dark:text-[#828E83] font-semibold uppercase tracking-wider">
                    Declined
                  </p>
                  <h3 className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                    {guestStats.declinedCount}
                  </h3>
                </Card>
              </div>

              {/* Guests Toolbar */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Invited Guests</h2>
                  <p className="text-xs text-navy-500 dark:text-[#828E83]">Manage seating, companions, and dietary notes</p>
                </div>
                <Button
                  onClick={() => setIsAddGuestOpen(true)}
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Guest
                </Button>
              </div>

              {/* Guests Table */}
              <Card>
                <CardContent className="p-0">
                  {guestsLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-navy-400 dark:text-[#828E83]">
                      <Loader2 className="w-8 h-8 animate-spin text-brand-600 dark:text-[#7FA88A] mb-2" />
                      <p className="text-xs">Loading attendee records...</p>
                    </div>
                  ) : guests.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-navy-50/70 dark:bg-[#202821] border-b border-navy-100 dark:border-[#303A32] text-navy-600 dark:text-[#A7B2A8] uppercase tracking-wider font-semibold">
                            <th className="py-3 px-4">Guest Name</th>
                            <th className="py-3 px-4">Email</th>
                            <th className="py-3 px-4">RSVP Status</th>
                            <th className="py-3 px-4 text-center">Plus-Ones</th>
                            <th className="py-3 px-4">Dietary Notes</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy-100 dark:divide-[#303A32] text-navy-800 dark:text-[#F2F4EF]">
                          {guests.map((guest) => (
                            <tr key={guest.id} className="hover:bg-navy-50/40 dark:hover:bg-[#202821]/50 transition-colors">
                              <td className="py-3 px-4 font-semibold text-navy-950 dark:text-[#F2F4EF]">
                                {guest.name}
                              </td>
                              <td className="py-3 px-4 text-navy-500 dark:text-[#A7B2A8]">
                                {guest.email ? (
                                  <a href={`mailto:${guest.email}`} className="text-brand-600 dark:text-[#7FA88A] hover:underline">
                                    {guest.email}
                                  </a>
                                ) : (
                                  '—'
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded ${guest.rsvp_status === 'attending'
                                      ? 'bg-emerald-100 dark:bg-[#24392B] text-emerald-800 dark:text-[#7FA88A]'
                                      : guest.rsvp_status === 'declined'
                                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                        : guest.rsvp_status === 'tentative'
                                          ? 'bg-sky-100 dark:bg-[#202821] text-sky-800 dark:text-[#A7B2A8]'
                                          : 'bg-amber-100 dark:bg-[#2c2417] text-amber-800 dark:text-[#D6B887]'
                                    }`}
                                >
                                  {guest.rsvp_status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                {guest.plus_ones > 0 ? (
                                  <span className="font-semibold text-navy-900 dark:text-[#F2F4EF] bg-navy-100 dark:bg-[#202821] px-2 py-0.5 rounded border border-navy-200 dark:border-[#303A32]">
                                    +{guest.plus_ones}
                                  </span>
                                ) : (
                                  <span className="text-navy-400 dark:text-[#828E83]">0</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-navy-600 dark:text-[#A7B2A8] max-w-xs truncate">
                                {guest.dietary_notes || '—'}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditingGuest({ ...guest })}
                                    className="p-1.5 text-navy-500 dark:text-[#828E83] hover:text-brand-600 dark:hover:text-[#7FA88A] hover:bg-navy-100 dark:hover:bg-[#202821] rounded"
                                    title="Edit Guest"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGuest(guest.id)}
                                    className="p-1.5 text-navy-500 dark:text-[#828E83] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                                    title="Delete Guest"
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
                      No guests added yet. Click "Add Guest" to build your event roster.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Add Vendor Modal */}
      {isAddVendorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Add Service Provider / Vendor</h3>
              <button
                type="button"
                onClick={() => setIsAddVendorOpen(false)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateVendor} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Vendor Name</label>
                  <Input
                    placeholder="e.g. Luminary Photography"
                    value={newVendor.name}
                    onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Category</label>
                  <Input
                    placeholder="e.g. Photography, Catering"
                    value={newVendor.category}
                    onChange={(e) => setNewVendor({ ...newVendor, category: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Email</label>
                  <Input
                    type="email"
                    placeholder="contact@vendor.com"
                    value={newVendor.email || ''}
                    onChange={(e) => setNewVendor({ ...newVendor, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Phone</label>
                  <Input
                    placeholder="(555) 012-3456"
                    value={newVendor.phone || ''}
                    onChange={(e) => setNewVendor({ ...newVendor, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Website URL</label>
                  <Input
                    placeholder="https://..."
                    value={newVendor.website || ''}
                    onChange={(e) => setNewVendor({ ...newVendor, website: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Booking Status</label>
                  <Select
                    value={newVendor.status || 'researching'}
                    onChange={(e) =>
                      setNewVendor({ ...newVendor, status: e.target.value as VendorStatus })
                    }
                    options={VENDOR_STATUS_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Estimated Proposal Cost</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 2500"
                    value={newVendor.estimated_cost ?? ''}
                    onChange={(e) =>
                      setNewVendor({
                        ...newVendor,
                        estimated_cost: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Actual Contracted Cost</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 2400"
                    value={newVendor.actual_cost ?? ''}
                    onChange={(e) =>
                      setNewVendor({
                        ...newVendor,
                        actual_cost: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Notes & Inclusions</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Package includes 8-hour coverage and digital album"
                  value={newVendor.notes || ''}
                  onChange={(e) => setNewVendor({ ...newVendor, notes: e.target.value })}
                  className="w-full text-xs text-navy-900 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#101411] border border-input-border dark:border-[#303A32] rounded-lg p-2.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-2 focus:ring-[#7FA88A]/25 focus:border-[#7FA88A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddVendorOpen(false)}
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
                  {isSubmitting ? 'Saving...' : 'Add Vendor'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Vendor Modal */}
      {editingVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Edit Vendor</h3>
              <button
                type="button"
                onClick={() => setEditingVendor(null)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleUpdateVendor} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Vendor Name</label>
                  <Input
                    value={editingVendor.name}
                    onChange={(e) => setEditingVendor({ ...editingVendor, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Category</label>
                  <Input
                    value={editingVendor.category}
                    onChange={(e) => setEditingVendor({ ...editingVendor, category: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Email</label>
                  <Input
                    type="email"
                    value={editingVendor.email || ''}
                    onChange={(e) => setEditingVendor({ ...editingVendor, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Phone</label>
                  <Input
                    value={editingVendor.phone || ''}
                    onChange={(e) => setEditingVendor({ ...editingVendor, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Website URL</label>
                  <Input
                    value={editingVendor.website || ''}
                    onChange={(e) => setEditingVendor({ ...editingVendor, website: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Booking Status</label>
                  <Select
                    value={editingVendor.status}
                    onChange={(e) =>
                      setEditingVendor({ ...editingVendor, status: e.target.value as VendorStatus })
                    }
                    options={VENDOR_STATUS_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Estimated Cost</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingVendor.estimated_cost ?? ''}
                    onChange={(e) =>
                      setEditingVendor({
                        ...editingVendor,
                        estimated_cost: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Actual Cost</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingVendor.actual_cost ?? ''}
                    onChange={(e) =>
                      setEditingVendor({
                        ...editingVendor,
                        actual_cost: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editingVendor.notes || ''}
                  onChange={(e) => setEditingVendor({ ...editingVendor, notes: e.target.value })}
                  className="w-full text-xs text-navy-900 dark:text-[#F2F4EF] bg-surface-card dark:bg-[#101411] border border-input-border dark:border-[#303A32] rounded-lg p-2.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-2 focus:ring-[#7FA88A]/25 focus:border-[#7FA88A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingVendor(null)}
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

      {/* Add Guest Modal */}
      {isAddGuestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Add Guest</h3>
              <button
                type="button"
                onClick={() => setIsAddGuestOpen(false)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateGuest} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Full Name</label>
                <Input
                  placeholder="e.g. Alex Morgan"
                  value={newGuest.name}
                  onChange={(e) => setNewGuest({ ...newGuest, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Email (Optional)</label>
                <Input
                  type="email"
                  placeholder="alex@example.com"
                  value={newGuest.email || ''}
                  onChange={(e) => setNewGuest({ ...newGuest, email: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">RSVP Status</label>
                  <Select
                    value={newGuest.rsvp_status || 'pending'}
                    onChange={(e) =>
                      setNewGuest({ ...newGuest, rsvp_status: e.target.value as RSVPStatus })
                    }
                    options={RSVP_STATUS_OPTIONS}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Plus-Ones</label>
                  <Input
                    type="number"
                    min="0"
                    max="20"
                    value={newGuest.plus_ones}
                    onChange={(e) =>
                      setNewGuest({ ...newGuest, plus_ones: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Dietary Restrictions</label>
                <Input
                  placeholder="e.g. Gluten-free, vegetarian, nut allergy"
                  value={newGuest.dietary_notes || ''}
                  onChange={(e) => setNewGuest({ ...newGuest, dietary_notes: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-navy-100 dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddGuestOpen(false)}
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
                  {isSubmitting ? 'Adding...' : 'Add Guest'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Guest Modal */}
      {editingGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn backdrop-blur-xs">
          <div className="bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] text-navy-950 dark:text-[#F2F4EF] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-[#303A32]">
              <h3 className="text-base font-bold text-navy-950 dark:text-[#F2F4EF]">Edit Guest Record</h3>
              <button
                type="button"
                onClick={() => setEditingGuest(null)}
                className="text-navy-400 hover:text-navy-700 dark:hover:text-[#F2F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleUpdateGuest} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Full Name</label>
                <Input
                  value={editingGuest.name}
                  onChange={(e) => setEditingGuest({ ...editingGuest, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Email</label>
                <Input
                  type="email"
                  value={editingGuest.email || ''}
                  onChange={(e) => setEditingGuest({ ...editingGuest, email: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">RSVP Status</label>
                  <Select
                    value={editingGuest.rsvp_status}
                    onChange={(e) =>
                      setEditingGuest({ ...editingGuest, rsvp_status: e.target.value as RSVPStatus })
                    }
                    options={RSVP_STATUS_OPTIONS}
                  />
                </div>
                <div>
                  <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Plus-Ones</label>
                  <Input
                    type="number"
                    min="0"
                    max="20"
                    value={editingGuest.plus_ones}
                    onChange={(e) =>
                      setEditingGuest({ ...editingGuest, plus_ones: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-navy-800 dark:text-[#A7B2A8] mb-1">Dietary Restrictions</label>
                <Input
                  value={editingGuest.dietary_notes || ''}
                  onChange={(e) =>
                    setEditingGuest({ ...editingGuest, dietary_notes: e.target.value })
                  }
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-navy-100 dark:border-[#303A32]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingGuest(null)}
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
