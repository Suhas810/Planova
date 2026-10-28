import {
  EventResponse,
  EventCreate,
  EventUpdate,
  EventSummary,
} from '../types/event';
import {
  EventPlanRequest,
  EventPlanResponse,
} from '../types/planner';
import {
  BudgetItem,
  BudgetItemCreate,
  BudgetItemUpdate,
  BudgetSummaryResponse,
} from '../types/budget';
import {
  Task,
  TaskCreate,
  TaskUpdate,
} from '../types/task';
import {
  Vendor,
  VendorCreate,
  VendorUpdate,
} from '../types/vendor';
import {
  Guest,
  GuestCreate,
  GuestUpdate,
} from '../types/guest';
import {
  User,
  LoginCredentials,
  SignupCredentials,
  AuthResponse,
  ForgotPasswordResponse,
} from '../types/auth';
import { getDaysRemaining } from '../lib/formatters';

const defaultHost =
  typeof window !== 'undefined' && window.location.hostname === '127.0.0.1'
    ? 'http://127.0.0.1:8000/api/v1'
    : 'http://localhost:8000/api/v1';

const API_BASE = import.meta.env.VITE_API_BASE_URL || defaultHost;

export interface HealthCheckResponse {
  status: string;
  product: string;
  version: string;
  environment: string;
  database?: string;
  ai_model?: {
    configured: boolean;
    model_id?: string;
  };
}

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Extract structured field validation error messages from an ApiError or Pydantic 422 response.
 */
export function extractFieldErrors(err: unknown): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!err) return errors;

  let rawData: unknown = null;
  if (err instanceof ApiError && err.data) {
    rawData = err.data;
  } else if (typeof err === 'object' && 'data' in err && (err as { data: unknown }).data) {
    rawData = (err as { data: unknown }).data;
  }

  if (rawData && typeof rawData === 'object') {
    const detail = (rawData as { detail?: unknown }).detail;
    if (Array.isArray(detail)) {
      for (const item of detail) {
        if (item && typeof item === 'object') {
          const loc = (item as { loc?: unknown[] }).loc;
          const msg = (item as { msg?: string }).msg;
          if (Array.isArray(loc) && loc.length > 0 && typeof msg === 'string') {
            const fieldName = String(loc[loc.length - 1]);
            errors[fieldName] = msg;
          }
        }
      }
    }
  }

  // Also try parsing JSON if err.message was stringified JSON
  if (Object.keys(errors).length === 0 && err instanceof Error && err.message) {
    try {
      const parsed = JSON.parse(err.message);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && Array.isArray(item.loc) && item.loc.length > 0 && item.msg) {
            const fieldName = String(item.loc[item.loc.length - 1]);
            errors[fieldName] = String(item.msg);
          }
        }
      }
    } catch {
      // Not JSON, ignore
    }
  }

  return errors;
}

class ApiClient {
  public baseUrl: string;
  private token: string | null = null;
  private onUnauthorizedCallback: (() => void) | null = null;

  constructor(baseUrl: string) {
    let clean = baseUrl.trim().replace(/\/+$/, '');
    if (clean && !clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = `https://${clean}`;
    }
    if (clean && !clean.endsWith('/api/v1')) {
      clean = `${clean}/api/v1`;
    }
    this.baseUrl = clean;
  }

  public setToken(token: string | null): void {
    this.token = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('planova_access_token', token);
      } else {
        localStorage.removeItem('planova_access_token');
      }
    }
  }

  public getToken(): string | null {
    if (!this.token && typeof window !== 'undefined') {
      this.token = localStorage.getItem('planova_access_token');
    }
    return this.token;
  }

  public clearToken(): void {
    this.setToken(null);
  }

  public onUnauthorized(callback: () => void): void {
    this.onUnauthorizedCallback = callback;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    timeoutMs: number = 30000
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string>),
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMessage = `HTTP error ${response.status}: ${response.statusText}`;
        let errorData: unknown = null;
        try {
          const errorBody = await response.json();
          errorData = errorBody;
          if (errorBody.detail) {
            errorMessage = typeof errorBody.detail === 'string'
              ? errorBody.detail
              : JSON.stringify(errorBody.detail);
          }
        } catch {
          // Response was not JSON
        }
        if (response.status === 401 && !endpoint.startsWith('/auth/')) {
          if (this.onUnauthorizedCallback) {
            this.onUnauthorizedCallback();
          }
        }
        throw new ApiError(errorMessage, response.status, errorData);
      }

      if (response.status === 204) {
        return undefined as unknown as T;
      }

      return (await response.json()) as T;
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        throw err;
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new ApiError(
          `Request timed out after ${timeoutMs / 1000}s. Upstream service took too long to respond.`,
          408
        );
      }
      const message = err instanceof Error ? err.message : 'Unknown network failure';
      throw new ApiError(
        `Unable to reach Planova backend (${message}). Please ensure the service is running.`,
        0
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // --- Auth ---
  async signup(data: SignupCredentials): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.access_token);
    return res;
  }

  async login(data: LoginCredentials): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.access_token);
    return res;
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/auth/me');
  }

  async updateProfile(data: { full_name?: string; email?: string }): Promise<User> {
    return this.request<User>('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async changePassword(data: { current_password: string; new_password: string }): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    return this.request<ForgotPasswordResponse>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // --- Health ---
  async getHealth(): Promise<HealthCheckResponse> {
    return this.request<HealthCheckResponse>('/health');
  }

  // --- Events ---
  async getEvents(): Promise<EventResponse[]> {
    return this.request<EventResponse[]>('/events');
  }

  async getEventById(id: string): Promise<EventResponse> {
    return this.request<EventResponse>(`/events/${id}`);
  }

  async createEvent(data: EventCreate): Promise<EventResponse> {
    return this.request<EventResponse>('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEvent(id: string, data: EventUpdate): Promise<EventResponse> {
    return this.request<EventResponse>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteEvent(id: string): Promise<void> {
    return this.request<void>(`/events/${id}`, {
      method: 'DELETE',
    });
  }

  // --- AI Planner ---
  async generatePlan(payload: EventPlanRequest): Promise<EventPlanResponse> {
    return this.request<EventPlanResponse>('/ai/plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, 60000);
  }

  async generateSamplePlan(payload: EventPlanRequest): Promise<EventPlanResponse> {
    return this.request<EventPlanResponse>('/ai/plan/sample', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Budget & Expenses ---
  async getBudgetSummary(eventId: string): Promise<BudgetSummaryResponse> {
    return this.request<BudgetSummaryResponse>(`/events/${eventId}/budget`);
  }

  async createBudgetItem(eventId: string, item: BudgetItemCreate): Promise<BudgetItem> {
    return this.request<BudgetItem>(`/events/${eventId}/budget/items`, {
      method: 'POST',
      body: JSON.stringify(item),
    });
  }

  async updateBudgetItem(eventId: string, itemId: string, item: BudgetItemUpdate): Promise<BudgetItem> {
    return this.request<BudgetItem>(`/events/${eventId}/budget/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    });
  }

  async deleteBudgetItem(eventId: string, itemId: string): Promise<void> {
    return this.request<void>(`/events/${eventId}/budget/items/${itemId}`, {
      method: 'DELETE',
    });
  }

  // --- Tasks & Timeline ---
  async getTasks(eventId: string): Promise<Task[]> {
    return this.request<Task[]>(`/events/${eventId}/tasks`);
  }

  async createTask(eventId: string, task: TaskCreate): Promise<Task> {
    return this.request<Task>(`/events/${eventId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(task),
    });
  }

  async updateTask(eventId: string, taskId: string, task: TaskUpdate): Promise<Task> {
    return this.request<Task>(`/events/${eventId}/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(task),
    });
  }

  async deleteTask(eventId: string, taskId: string): Promise<void> {
    return this.request<void>(`/events/${eventId}/tasks/${taskId}`, {
      method: 'DELETE',
    });
  }

  async importTasks(eventId: string, tasks: TaskCreate[]): Promise<Task[]> {
    return this.request<Task[]>(`/events/${eventId}/tasks/import-plan`, {
      method: 'POST',
      body: JSON.stringify({ tasks }),
    });
  }

  // --- Vendors ---
  async getVendors(eventId: string): Promise<Vendor[]> {
    return this.request<Vendor[]>(`/events/${eventId}/vendors`);
  }

  async createVendor(eventId: string, vendor: VendorCreate): Promise<Vendor> {
    return this.request<Vendor>(`/events/${eventId}/vendors`, {
      method: 'POST',
      body: JSON.stringify(vendor),
    });
  }

  async updateVendor(eventId: string, vendorId: string, vendor: VendorUpdate): Promise<Vendor> {
    return this.request<Vendor>(`/events/${eventId}/vendors/${vendorId}`, {
      method: 'PUT',
      body: JSON.stringify(vendor),
    });
  }

  async deleteVendor(eventId: string, vendorId: string): Promise<void> {
    return this.request<void>(`/events/${eventId}/vendors/${vendorId}`, {
      method: 'DELETE',
    });
  }

  // --- Guests ---
  async getGuests(eventId: string): Promise<Guest[]> {
    return this.request<Guest[]>(`/events/${eventId}/guests`);
  }

  async createGuest(eventId: string, guest: GuestCreate): Promise<Guest> {
    return this.request<Guest>(`/events/${eventId}/guests`, {
      method: 'POST',
      body: JSON.stringify(guest),
    });
  }

  async updateGuest(eventId: string, guestId: string, guest: GuestUpdate): Promise<Guest> {
    return this.request<Guest>(`/events/${eventId}/guests/${guestId}`, {
      method: 'PUT',
      body: JSON.stringify(guest),
    });
  }

  async deleteGuest(eventId: string, guestId: string): Promise<void> {
    return this.request<void>(`/events/${eventId}/guests/${guestId}`, {
      method: 'DELETE',
    });
  }
}

export function toEventSummary(event: EventResponse): EventSummary {
  return {
    id: event.id,
    title: event.title,
    eventType: event.event_type,
    date: event.date,
    guestCount: event.guest_count,
    budgetTotal: Number(event.budget_total) || 0,
    status: event.status,
    daysRemaining: getDaysRemaining(event.date),
    location: event.location || undefined,
    currency: event.currency || 'USD',
  };
}

export const apiClient = new ApiClient(API_BASE);
