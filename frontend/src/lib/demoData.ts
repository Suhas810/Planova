import { EventSummary, DashboardStats } from '../types/event';

export const DEMO_STATS: DashboardStats = {
  upcomingEventsCount: 3,
  plannedBudgetTotal: 28500,
  pendingTasksCount: 14,
  completedTasksCount: 9,
};

export const DEMO_EVENTS: EventSummary[] = [
  {
    id: 'demo-evt-01',
    title: 'Elena & Marcus Autumn Wedding',
    eventType: 'wedding',
    date: '2026-11-14',
    guestCount: 120,
    budgetTotal: 18000,
    status: 'planning',
    daysRemaining: 25,
    location: 'Willow Creek Vineyard, Napa',
  },
  {
    id: 'demo-evt-02',
    title: 'Acme Corp Annual Product Launch',
    eventType: 'corporate',
    date: '2026-12-05',
    guestCount: 200,
    budgetTotal: 7500,
    status: 'confirmed',
    daysRemaining: 46,
    location: 'Downtown Innovation Hub',
  },
  {
    id: 'demo-evt-03',
    title: "Maya's 30th Rooftop Soirée",
    eventType: 'birthday',
    date: '2027-01-20',
    guestCount: 45,
    budgetTotal: 3000,
    status: 'planning',
    daysRemaining: 92,
    location: 'Skyline Terrace Lounge',
  },
];

export const EVENT_TYPE_LABELS: Record<string, string> = {
  wedding: 'Wedding',
  birthday: 'Birthday Celebration',
  anniversary: 'Anniversary',
  corporate: 'Corporate Event',
  dinner_party: 'Private Dinner Party',
  baby_shower: 'Baby Shower',
  gala: 'Charity Gala',
  other: 'Special Celebration',
};
