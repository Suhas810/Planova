import { EventType } from './event';

export interface EventPlanRequest {
  event_type: EventType;
  event_name: string;
  event_date: string;
  location?: string;
  guest_count: number;
  budget: number | string;
  currency?: string;
  theme_preferences?: string;
  special_requirements?: string;
  additional_requirements?: string;
  prompt?: string;
}

export interface PlanBudgetItem {
  category: string;
  item_name: string;
  estimated_amount: number | string;
  percentage_of_budget?: number;
  notes?: string;
}

export interface PlanTimelinePhase {
  phase_name: string;
  timeframe: string;
  milestones: string[];
}

export interface PlanTaskItem {
  title: string;
  priority: 'low' | 'medium' | 'high' | 'urgent' | string;
  category: string;
  deadline_hint?: string;
}

export interface PlanVenueSuggestion {
  name: string;
  venue_type: string;
  suitability_notes: string;
  estimated_cost_tier: string;
}

export interface PlanVendorRecommendation {
  category: string;
  service_description: string;
  estimated_cost?: number | string;
  selection_tips: string;
}

export interface EventPlanResponse {
  event_summary: string;
  recommended_theme: string;
  total_estimated_budget: number | string;
  currency: string;
  budget_breakdown: PlanBudgetItem[];
  preparation_timeline: PlanTimelinePhase[];
  task_checklist: PlanTaskItem[];
  venue_suggestions: PlanVenueSuggestion[];
  vendor_recommendations: PlanVendorRecommendation[];
  food_and_decoration_ideas: string[];
  guest_experience_ideas: string[];
  assumptions: string[];
  disclaimer: string;
  model_used: string;
  is_sample?: boolean;
  notice?: string;
  generated_at: string;
}
