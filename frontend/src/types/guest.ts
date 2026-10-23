export type RSVPStatus = 'pending' | 'attending' | 'declined' | 'tentative';

export interface Guest {
  id: string;
  event_id: string;
  name: string;
  email?: string | null;
  rsvp_status: RSVPStatus;
  dietary_notes?: string | null;
  plus_ones: number;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface GuestCreate {
  name: string;
  email?: string | null;
  rsvp_status?: RSVPStatus;
  dietary_notes?: string | null;
  plus_ones?: number;
  notes?: string | null;
}

export interface GuestUpdate {
  name?: string;
  email?: string | null;
  rsvp_status?: RSVPStatus;
  dietary_notes?: string | null;
  plus_ones?: number;
  notes?: string | null;
}
