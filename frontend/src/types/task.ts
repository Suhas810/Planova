export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export interface Task {
  id: string;
  event_id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  due_date?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  is_completed: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface TaskCreate {
  title: string;
  description?: string | null;
  category?: string | null;
  due_date?: string | null;
  priority?: TaskPriority;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  category?: string | null;
  due_date?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  is_completed?: boolean;
}

export interface TaskBatchImportRequest {
  tasks: TaskCreate[];
}
