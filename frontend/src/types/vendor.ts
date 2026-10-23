export type VendorStatus = 'researching' | 'contacted' | 'booked' | 'declined';

export interface Vendor {
  id: string;
  event_id: string;
  name: string;
  category: string;
  contact_info?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  estimated_cost?: number | string | null;
  actual_cost?: number | string | null;
  status: VendorStatus;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface VendorCreate {
  name: string;
  category: string;
  contact_info?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  estimated_cost?: number | string | null;
  actual_cost?: number | string | null;
  status?: VendorStatus;
  notes?: string | null;
}

export interface VendorUpdate {
  name?: string;
  category?: string;
  contact_info?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  estimated_cost?: number | string | null;
  actual_cost?: number | string | null;
  status?: VendorStatus;
  notes?: string | null;
}
