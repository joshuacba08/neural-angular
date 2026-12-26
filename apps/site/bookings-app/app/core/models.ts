// #region models
export interface Stay {
  id: string;
  title: string;
  city: string;
  country: string;
  summary: string;
  pricePerNight: number;
  maxGuests: number;
  rating: number;
  /** When false, the host has to approve each booking. */
  instantBook: boolean;
}

/** What the guest types. Dates are ISO days (YYYY-MM-DD), as in the API. */
export interface BookingDraft {
  checkIn: string;
  checkOut: string;
  guests: number;
  name: string;
  email: string;
}

export interface BookingRequest extends BookingDraft {
  stayId: string;
}

export type BookingStatus = 'confirmed' | 'pending' | 'cancelled';

export interface Booking extends BookingRequest {
  id: string;
  stayTitle: string;
  total: number;
  status: BookingStatus;
}
// #endregion
