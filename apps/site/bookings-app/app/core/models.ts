// #region models
export interface StayReview {
  author: string;
  role: string;
  rating: number;
  quote: string;
}

export interface StayHost {
  name: string;
  badge: string;
  responseTime: string;
}

export interface Stay {
  id: string;
  title: string;
  city: string;
  country: string;
  category: string;
  image: string;
  summary: string;
  highlights: string[];
  pricePerNight: number;
  cleaningFee: number;
  maxGuests: number;
  rating: number;
  reviewCount: number;
  /** When false, the host has to approve each booking. */
  instantBook: boolean;
  host: StayHost;
  reviews: StayReview[];
  /** Computed by the API when a search includes checkIn & checkOut dates. */
  availableForDates?: boolean;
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
  stayCity: string;
  stayImage: string;
  total: number;
  status: BookingStatus;
}
// #endregion
