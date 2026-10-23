export type EventType =
  | 'wedding'
  | 'birthday'
  | 'anniversary'
  | 'corporate'
  | 'dinner_party'
  | 'baby_shower'
  | 'gala'
  | 'other';

export type EventStatus = 'planning' | 'confirmed' | 'completed' | 'cancelled';

export interface EventResponse {
  id: string;
  title: string;
  event_type: EventType;
  date: string;
  guest_count: number;
  budget_total: number | string;
  currency: string;
  location?: string | null;
  notes?: string | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface EventCreate {
  title: string;
  event_type: EventType;
  date: string;
  guest_count: number;
  budget_total: number | string;
  currency?: string;
  location?: string | null;
  notes?: string | null;
}

export interface EventUpdate {
  title?: string;
  event_type?: EventType;
  date?: string;
  guest_count?: number;
  budget_total?: number | string;
  currency?: string;
  location?: string | null;
  notes?: string | null;
  status?: EventStatus;
}

export interface EventSummary {
  id: string;
  title: string;
  eventType: EventType;
  date: string;
  guestCount: number;
  budgetTotal: number;
  status: EventStatus;
  daysRemaining: number;
  location?: string;
  currency?: string;
}

export interface CreateEventFormData {
  title: string;
  eventType: EventType;
  date: string;
  guestCount: number;
  budgetTotal: number;
  currency?: string;
  location?: string;
  notes?: string;
}

export interface DashboardStats {
  upcomingEventsCount: number;
  plannedBudgetTotal: number;
  pendingTasksCount: number;
  completedTasksCount: number;
}
