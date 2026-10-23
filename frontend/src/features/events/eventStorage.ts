import { EventSummary, CreateEventFormData } from '../../types/event';
import { DEMO_EVENTS } from '../../lib/demoData';
import { getDaysRemaining } from '../../lib/formatters';

const STORAGE_KEY = 'planova_demo_events';

/**
 * Retrieves events from session storage, initializing with demo events if empty.
 */
export function getStoredEvents(): EventSummary[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_EVENTS));
      return DEMO_EVENTS;
    }
    return JSON.parse(raw);
  } catch {
    return DEMO_EVENTS;
  }
}

/**
 * Adds an event to session storage.
 */
export function addStoredEvent(formData: CreateEventFormData): EventSummary {
  const events = getStoredEvents();
  const newEvent: EventSummary = {
    id: `evt-${Date.now()}`,
    title: formData.title,
    eventType: formData.eventType,
    date: formData.date,
    guestCount: Number(formData.guestCount),
    budgetTotal: Number(formData.budgetTotal),
    status: 'planning',
    daysRemaining: getDaysRemaining(formData.date),
    location: formData.location || 'Location TBD',
  };

  const updated = [newEvent, ...events];
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save to sessionStorage', err);
  }
  return newEvent;
}

/**
 * Resets storage back to initial demo events.
 */
export function resetStoredEvents(): EventSummary[] {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_EVENTS));
  } catch {}
  return DEMO_EVENTS;
}

/**
 * Clears all events to demonstrate empty state.
 */
export function clearStoredEvents(): EventSummary[] {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  } catch {}
  return [];
}
