import {
  HttpErrorResponse,
  type HttpEvent,
  type HttpInterceptorFn,
  type HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { delay, mergeMap, type Observable, of, throwError, timer } from 'rxjs';
import { type DateRange, isoDay, nightsBetween, overlaps } from './dates';
import type { Booking, BookingRequest, Stay } from './models';

const LATENCY = 220;

const stays: Stay[] = [
  {
    id: 'alfama-loft',
    title: 'Alfama rooftop loft',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Rooftop',
    image: 'assets/stays/alfama-loft.jpg',
    summary: 'Sun-drenched top floor with a private pergola overlooking the Tagus river and terracotta roofs.',
    highlights: ['River-view terrace', '1 Gbps fiber', 'Espresso bar', 'Self check-in'],
    pricePerNight: 118,
    cleaningFee: 28,
    maxGuests: 3,
    rating: 4.9,
    reviewCount: 84,
    instantBook: true,
    host: { name: 'Sofia Mendes', badge: 'Superhost', responseTime: 'Responds in 15 min' },
    reviews: [
      {
        author: 'Clara Navarro',
        role: 'Product Designer · Madrid',
        rating: 5,
        quote: 'Morning espresso under the pergola watching the river light change is unforgettable.',
      },
      {
        author: 'Jonas Lindqvist',
        role: 'Staff Engineer · Stockholm',
        rating: 5,
        quote: 'Rock-solid fiber Wi-Fi, whisper quiet at night, and 3 minutes to the tram.',
      },
    ],
  },
  {
    id: 'belem-garden',
    title: 'Belém garden flat',
    city: 'Lisbon',
    country: 'Portugal',
    category: 'Garden',
    image: 'assets/stays/belem-garden.jpg',
    summary: 'Quiet ground-floor hideaway opening onto an olive-tree courtyard, five minutes from the tram.',
    highlights: ['Private courtyard', 'Azulejo patio', 'Full kitchen', 'Quiet street'],
    pricePerNight: 96,
    cleaningFee: 24,
    maxGuests: 4,
    rating: 4.7,
    reviewCount: 62,
    instantBook: false,
    host: { name: 'Tiago Ferreira', badge: 'Local Host', responseTime: 'Responds within 1 hr' },
    reviews: [
      {
        author: 'Hannah Brooks',
        role: 'Architect · London',
        rating: 5,
        quote: 'The azulejo courtyard feels like a private sanctuary after exploring Lisbon all day.',
      },
    ],
  },
  {
    id: 'gracia-studio',
    title: 'Gràcia sunlit studio',
    city: 'Barcelona',
    country: 'Spain',
    category: 'Studio',
    image: 'assets/stays/gracia-studio.jpg',
    summary: 'Airy minimalist sanctuary with French balcony doors above a leafy plaza of cafés and markets.',
    highlights: ['French balcony', 'Oak floors', 'Dedicated desk', 'Walkable plaza'],
    pricePerNight: 89,
    cleaningFee: 20,
    maxGuests: 2,
    rating: 4.8,
    reviewCount: 119,
    instantBook: true,
    host: { name: 'Marc Soler', badge: 'Superhost', responseTime: 'Responds in 10 min' },
    reviews: [
      {
        author: 'Sophie Martin',
        role: 'Creative Director · Lyon',
        rating: 5,
        quote: 'Golden morning light through the balcony doors and incredible croissants right downstairs.',
      },
    ],
  },
  {
    id: 'born-duplex',
    title: 'Born vaulted duplex',
    city: 'Barcelona',
    country: 'Spain',
    category: 'Loft',
    image: 'assets/stays/born-duplex.jpg',
    summary: 'Two-story architectural loft with Catalan brick vaults and a long oak table beside Santa Caterina.',
    highlights: ['Catalan vaults', 'Two bedrooms', 'Chef kitchen', 'A/C & heating'],
    pricePerNight: 164,
    cleaningFee: 38,
    maxGuests: 6,
    rating: 4.9,
    reviewCount: 97,
    instantBook: false,
    host: { name: 'Laia Puig', badge: 'Design Host', responseTime: 'Responds in 30 min' },
    reviews: [
      {
        author: 'David Park',
        role: 'Founder · Seoul',
        rating: 5,
        quote: 'Easily the most inspiring apartment we have ever stayed in for an offsite week.',
      },
    ],
  },
  {
    id: 'palermo-house',
    title: 'Palermo patio townhouse',
    city: 'Buenos Aires',
    country: 'Argentina',
    category: 'Townhouse',
    image: 'assets/stays/palermo-house.jpg',
    summary: 'Lush private courtyard with timber pergola, brick grill, and generous space for the whole crew.',
    highlights: ['Private parrilla', 'Garden pergola', '4 bedrooms', 'Evening lighting'],
    pricePerNight: 132,
    cleaningFee: 32,
    maxGuests: 8,
    rating: 4.8,
    reviewCount: 73,
    instantBook: true,
    host: { name: 'Mateo Álvarez', badge: 'Superhost', responseTime: 'Responds in 20 min' },
    reviews: [
      {
        author: 'Camila Rojas',
        role: 'Engineering Lead · Bogotá',
        rating: 5,
        quote: 'Dinner under the patio string lights after a day in Palermo Soho was pure magic.',
      },
    ],
  },
  {
    id: 'cusco-patio',
    title: 'San Blas stone suite',
    city: 'Cusco',
    country: 'Peru',
    category: 'Heritage',
    image: 'assets/stays/cusco-patio.jpg',
    summary: 'Warm boutique suite on a historic stone courtyard with Andean textiles, uphill from the plaza.',
    highlights: ['Inca stone patio', 'Radiant heating', 'Coca tea bar', 'Mountain views'],
    pricePerNight: 54,
    cleaningFee: 16,
    maxGuests: 2,
    rating: 4.9,
    reviewCount: 141,
    instantBook: true,
    host: { name: 'Valeria Quispe', badge: 'Superhost', responseTime: 'Responds in 15 min' },
    reviews: [
      {
        author: 'Lucas Meyer',
        role: 'Photographer · Zurich',
        rating: 5,
        quote: 'Warm wool blankets, glowing courtyard lanterns at dusk, and the kindest hospitality in Peru.',
      },
    ],
  },
];

/** Every stay is taken from day 7 to day 10, so a clash is easy to try. */
const taken: DateRange = { checkIn: isoDay(7), checkOut: isoDay(10) };

let bookings: Booking[] = [
  {
    id: 'B-001',
    stayId: 'born-duplex',
    stayTitle: 'Born vaulted duplex',
    stayCity: 'Barcelona, Spain',
    stayImage: 'assets/stays/born-duplex.jpg',
    checkIn: isoDay(14),
    checkOut: isoDay(17),
    guests: 2,
    name: 'Elena Vance',
    email: 'elena@wanderstay.dev',
    total: 530,
    status: 'confirmed',
  },
];
let nextId = 2;

// #region interceptor
export const fakeBackend: HttpInterceptorFn = (req, next) =>
  req.url.startsWith('/api/') ? respond(req) : next(req);
// #endregion

function respond(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
  const [, , collection, id, action] = req.url.split('/');

  if (collection === 'stays' && !id) return ok(search(req));
  if (collection === 'stays') {
    const stay = stays.find((candidate) => candidate.id === id);
    if (!stay) return fail(req, 404, 'Stay not found');
    if (action === 'availability') {
      return ok({ available: isFree(stay.id, rangeFrom(req)) });
    }
    return ok(stay);
  }
  if (collection === 'bookings' && req.method === 'GET') return ok(bookings);
  if (collection === 'bookings' && req.method === 'POST') {
    return book(req, req.body as BookingRequest);
  }
  if (collection === 'bookings' && req.method === 'DELETE') {
    bookings = bookings.map((booking) =>
      booking.id === id ? { ...booking, status: 'cancelled' } : booking,
    );
    return ok(null);
  }
  return fail(req, 404, 'Unknown endpoint');
}

function search(req: HttpRequest<unknown>): Stay[] {
  const city = (req.params.get('city') ?? '').trim().toLowerCase();
  const guests = Number(req.params.get('guests') ?? 1);
  const checkIn = req.params.get('checkIn') ?? '';
  const checkOut = req.params.get('checkOut') ?? '';
  const hasRange = Boolean(checkIn && checkOut && checkOut > checkIn);

  return stays
    .filter(
      (stay) =>
        stay.maxGuests >= guests &&
        (stay.city.toLowerCase().includes(city) ||
          stay.country.toLowerCase().includes(city) ||
          stay.category.toLowerCase().includes(city)),
    )
    .map((stay) =>
      hasRange
        ? { ...stay, availableForDates: isFree(stay.id, { checkIn, checkOut }) }
        : stay,
    );
}

function book(
  req: HttpRequest<unknown>,
  request: BookingRequest,
): Observable<HttpEvent<unknown>> {
  const stay = stays.find((candidate) => candidate.id === request.stayId);
  if (!stay) return fail(req, 404, 'Stay not found');
  if (!isFree(stay.id, request)) {
    return fail(req, 409, 'Those dates have just been taken');
  }
  const booking: Booking = {
    ...request,
    id: `B-${String(nextId++).padStart(3, '0')}`,
    stayTitle: stay.title,
    stayCity: `${stay.city}, ${stay.country}`,
    stayImage: stay.image,
    total: nightsBetween(request) * stay.pricePerNight + stay.cleaningFee,
    status: stay.instantBook ? 'confirmed' : 'pending',
  };
  bookings = [booking, ...bookings];
  return ok(booking);
}

function isFree(stayId: string, range: DateRange): boolean {
  const active = bookings.filter(
    (booking) => booking.stayId === stayId && booking.status !== 'cancelled',
  );
  return ![taken, ...active].some((other) => overlaps(range, other));
}

function rangeFrom(req: HttpRequest<unknown>): DateRange {
  return {
    checkIn: req.params.get('checkIn') ?? '',
    checkOut: req.params.get('checkOut') ?? '',
  };
}

function ok(body: unknown): Observable<HttpEvent<unknown>> {
  return of(new HttpResponse({ status: 200, body })).pipe(delay(LATENCY));
}

function fail(
  req: HttpRequest<unknown>,
  status: number,
  message: string,
): Observable<never> {
  return timer(LATENCY).pipe(
    mergeMap(() =>
      throwError(
        () =>
          new HttpErrorResponse({ status, error: { message }, url: req.url }),
      ),
    ),
  );
}
