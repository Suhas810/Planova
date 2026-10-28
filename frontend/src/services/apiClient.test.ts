import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, toEventSummary } from './apiClient';
import { EventResponse } from '../types/event';
import { EventPlanRequest } from '../types/planner';

describe('ApiClient Full-Stack Integration Client', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('fetches health check successfully', async () => {
    const mockHealth = {
      status: 'healthy',
      product: 'Planova AI',
      version: '0.1.0',
      environment: 'development',
      database: 'connected',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockHealth,
    });

    const result = await apiClient.getHealth();
    expect(result).toEqual(mockHealth);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/health'),
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          Accept: 'application/json',
        }),
      })
    );
  });

  it('fetches events list', async () => {
    const mockEvents: EventResponse[] = [
      {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Maya 30th Birthday',
        event_type: 'birthday',
        date: '2026-11-15',
        guest_count: 45,
        budget_total: '3500.00',
        currency: 'USD',
        status: 'planning',
        created_at: '2026-10-20T00:00:00Z',
        updated_at: '2026-10-20T00:00:00Z',
      },
    ];

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockEvents,
    });

    const result = await apiClient.getEvents();
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Maya 30th Birthday');
  });

  it('creates an event with POST /events', async () => {
    const createPayload = {
      title: 'Liam & Sophia Wedding',
      event_type: 'wedding' as const,
      date: '2026-12-01',
      guest_count: 100,
      budget_total: 15000,
      currency: 'USD',
    };

    const mockResponse: EventResponse = {
      id: 'abc-123',
      ...createPayload,
      budget_total: '15000.00',
      status: 'planning',
      created_at: '2026-10-20T00:00:00Z',
      updated_at: '2026-10-20T00:00:00Z',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => mockResponse,
    });

    const result = await apiClient.createEvent(createPayload);
    expect(result.id).toBe('abc-123');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/events'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(createPayload),
      })
    );
  });

  it('invokes AI planner endpoint POST /ai/plan', async () => {
    const planRequest = {
      event_type: 'dinner_party' as const,
      event_name: 'Alumni Dinner',
      event_date: '2026-12-10',
      guest_count: 20,
      budget: 2000,
      currency: 'USD',
    };

    const mockPlan = {
      event_summary: 'Intimate dinner party',
      recommended_theme: 'Candlelit Rustic',
      total_estimated_budget: 1950,
      currency: 'USD',
      budget_breakdown: [],
      preparation_timeline: [],
      task_checklist: [],
      venue_suggestions: [],
      vendor_recommendations: [],
      food_and_decoration_ideas: [],
      guest_experience_ideas: [],
      assumptions: [],
      disclaimer: 'Estimates only',
      model_used: 'google/gemma-4-31b-it:free',
      generated_at: '2026-10-20T00:00:00Z',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockPlan,
    });

    const result = await apiClient.generatePlan(planRequest);
    expect(result.recommended_theme).toBe('Candlelit Rustic');
  });

  it('calls generateSamplePlan and returns curated offline blueprint', async () => {
    const planRequest: EventPlanRequest = {
      event_type: 'corporate',
      event_name: 'Tech Summit 2026',
      event_date: '2026-11-20',
      location: 'Bangalore Innovation Hall',
      guest_count: 250,
      budget: 500000,
      currency: 'INR',
    };

    const mockSamplePlan = {
      event_summary: 'Bespoke corporate summit for 250 attendees.',
      recommended_theme: 'Contemporary Innovation',
      total_estimated_budget: 500000,
      currency: 'INR',
      budget_breakdown: [],
      preparation_timeline: [],
      task_checklist: [],
      venue_suggestions: [],
      vendor_recommendations: [],
      food_and_decoration_ideas: [],
      guest_experience_ideas: [],
      assumptions: [],
      disclaimer: 'Curated offline blueprint',
      model_used: 'Planova Curated Rules Engine (Offline Mode)',
      is_sample: true,
      notice: 'Curated blueprint generated using Planova offline planning intelligence.',
      generated_at: '2026-10-26T00:00:00Z',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockSamplePlan,
    });

    const result = await apiClient.generateSamplePlan(planRequest);
    expect(result.is_sample).toBe(true);
    expect(result.currency).toBe('INR');
    expect(result.model_used).toContain('Offline Mode');
  });

  it('generatePlan throws actionable error on 503 provider failure', async () => {
    const planRequest: EventPlanRequest = {
      event_type: 'birthday',
      event_name: 'Birthday Party',
      event_date: '2026-12-05',
      guest_count: 60,
      budget: 80000,
      currency: 'INR',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ detail: 'AI provider unavailable or unconfigured.' }),
    });

    await expect(apiClient.generatePlan(planRequest)).rejects.toThrow('AI provider unavailable or unconfigured.');
  });

  it('fetches budget summary with decimal-calculated fields', async () => {
    const mockBudget = {
      event_id: 'evt-1',
      event_title: 'Wedding',
      currency: 'USD',
      total_budget: '10000.00',
      total_planned: '8500.00',
      total_actual: '2000.00',
      remaining_budget: '8000.00',
      category_breakdown: [],
      items: [],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockBudget,
    });

    const result = await apiClient.getBudgetSummary('evt-1');
    expect(result.remaining_budget).toBe('8000.00');
  });

  it('handles 204 No Content for delete operations cleanly', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    });

    await expect(apiClient.deleteEvent('evt-1')).resolves.toBeUndefined();
  });

  it('throws ApiError with detail message on backend HTTP 400/404 error', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: async () => ({ detail: "Event 'xyz' not found." }),
    });

    await expect(apiClient.getEventById('xyz')).rejects.toThrow("Event 'xyz' not found.");
  });

  it('handles network failure gracefully', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Failed to fetch'));

    await expect(apiClient.getEvents()).rejects.toThrow(
      'Unable to reach Planova backend (Failed to fetch)'
    );
  });

  it('converts EventResponse to EventSummary with calculated daysRemaining', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    const dateStr = futureDate.toISOString().split('T')[0];

    const eventResp: EventResponse = {
      id: 'evt-1',
      title: 'Galactic Gala',
      event_type: 'gala',
      date: dateStr,
      guest_count: 200,
      budget_total: '25000.00',
      currency: 'USD',
      location: 'Metropolitan Hall',
      status: 'planning',
      created_at: '2026-10-20T00:00:00Z',
      updated_at: '2026-10-20T00:00:00Z',
    };

    const summary = toEventSummary(eventResp);
    expect(summary.title).toBe('Galactic Gala');
    expect(summary.budgetTotal).toBe(25000);
    expect(summary.daysRemaining).toBeGreaterThanOrEqual(9);
    expect(summary.daysRemaining).toBeLessThanOrEqual(11);
    expect(summary.location).toBe('Metropolitan Hall');
  });

  // --- Authentication Integration Tests ---
  it('signs up a user and persists token', async () => {
    const signupData = {
      email: 'maya@planova.ai',
      password: 'SecurePassword123!',
      full_name: 'Maya Lin',
    };
    const mockAuthResponse = {
      access_token: 'fake-jwt-token-xyz',
      token_type: 'bearer',
      expires_in: 3600,
      user: {
        id: 'usr-123',
        email: 'maya@planova.ai',
        full_name: 'Maya Lin',
        is_active: true,
        created_at: '2026-10-23T00:00:00Z',
      },
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => mockAuthResponse,
    });

    const res = await apiClient.signup(signupData);
    expect(res.access_token).toBe('fake-jwt-token-xyz');
    expect(apiClient.getToken()).toBe('fake-jwt-token-xyz');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/signup'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(signupData),
      })
    );
  });

  it('logs in a user, stores token, and injects Authorization header into subsequent calls', async () => {
    const loginData = {
      email: 'maya@planova.ai',
      password: 'SecurePassword123!',
    };
    const mockAuthResponse = {
      access_token: 'auth-jwt-token-456',
      token_type: 'bearer',
      expires_in: 3600,
      user: {
        id: 'usr-123',
        email: 'maya@planova.ai',
        full_name: 'Maya Lin',
        is_active: true,
        created_at: '2026-10-23T00:00:00Z',
      },
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockAuthResponse,
    });

    const res = await apiClient.login(loginData);
    expect(res.user.email).toBe('maya@planova.ai');
    expect(apiClient.getToken()).toBe('auth-jwt-token-456');

    // Subsequent request should carry Authorization header
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockAuthResponse.user,
    });

    const currentUser = await apiClient.getCurrentUser();
    expect(currentUser.id).toBe('usr-123');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/me'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer auth-jwt-token-456',
        }),
      })
    );
  });

  it('calls onUnauthorized callback when backend returns HTTP 401', async () => {
    const unauthorizedCallback = vi.fn();
    apiClient.onUnauthorized(unauthorizedCallback);

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({ detail: 'Token has expired.' }),
    });

    await expect(apiClient.getEvents()).rejects.toThrow('Token has expired.');
    expect(unauthorizedCallback).toHaveBeenCalledTimes(1);
  });

  it('submits forgot password request successfully', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ message: 'Instructions sent.' }),
    });

    const res = await apiClient.forgotPassword('maya@planova.ai');
    expect(res.message).toBe('Instructions sent.');
  });
});
