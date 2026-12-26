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

const LATENCY = 350;

const stays: Stay[] = [
  {
    id: 'alfama-loft',
    title: 'Alfama rooftop loft',
    city: 'Lisbon',
    country: 'Portugal',
    summary: 'Top floor with a terrace over the river and the old town.',
    pricePerNight: 118,
    maxGuests: 3,
    rating: 4.8,
    instantBook: true,
  },
  {
    id: 'belem-garden',
    title: 'Belém garden flat',
    city: 'Lisbon',
    country: 'Portugal',
    summary: 'Ground floor, private garden, five minutes from the tram.',
    pricePerNight: 96,
    maxGuests: 4,
    rating: 4.6,
    instantBook: false,
  },
  {
    id: 'gracia-studio',
    title: 'Gràcia studio',
    city: 'Barcelona',
    country: 'Spain',
    summary: 'Small and bright, on a square with cafés and a market.',
    pricePerNight: 89,
    maxGuests: 2,
    rating: 4.5,
    instantBook: true,
  },
  {
    id: 'born-duplex',
    title: 'Born duplex',
    city: 'Barcelona',
    country: 'Spain',
    summary: 'Two bedrooms and a long table, next to Santa Caterina.',
    pricePerNight: 164,
    maxGuests: 6,
    rating: 4.9,
    instantBook: false,
  },
  {
    id: 'palermo-house',
    title: 'Palermo townhouse',
    city: 'Buenos Aires',
    country: 'Argentina',
    summary: 'Patio, grill, and room for the whole family.',
    pricePerNight: 132,
    maxGuests: 8,
    rating: 4.7,
    instantBook: true,
  },
  {
    id: 'cusco-patio',
    title: 'San Blas patio room',
    city: 'Cusco',
    country: 'Peru',
    summary: 'Quiet room on a stone patio, uphill from the main square.',
    pricePerNight: 54,
    maxGuests: 2,
    rating: 4.8,
    instantBook: true,
  },
];

/** Every stay is taken from day 7 to day 10, so a clash is easy to try. */
const taken: DateRange = { checkIn: isoDay(7), checkOut: isoDay(10) };

let bookings: Booking[] = [];
let nextId = 1;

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
  return stays.filter(
    (stay) =>
      stay.maxGuests >= guests && stay.city.toLowerCase().includes(city),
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
    total: nightsBetween(request) * stay.pricePerNight,
    status: stay.instantBook ? 'confirmed' : 'pending',
  };
  bookings = [...bookings, booking];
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
