export interface BudgetItem {
  id: string;
  event_id: string;
  category: string;
  item_name: string;
  planned_amount: number | string;
  actual_amount: number | string | null;
  currency: string;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface BudgetItemCreate {
  category: string;
  item_name: string;
  planned_amount: number | string;
  actual_amount?: number | string | null;
  currency?: string;
  notes?: string | null;
}

export interface BudgetItemUpdate {
  category?: string;
  item_name?: string;
  planned_amount?: number | string;
  actual_amount?: number | string | null;
  notes?: string | null;
}

export interface CategorySpending {
  category: string;
  planned_total: number | string;
  actual_total: number | string;
  item_count: number;
}

export interface BudgetSummaryResponse {
  event_id: string;
  event_title: string;
  currency: string;
  total_budget: number | string;
  total_planned: number | string;
  total_actual: number | string;
  remaining_budget: number | string;
  category_breakdown: CategorySpending[];
  items: BudgetItem[];
}
