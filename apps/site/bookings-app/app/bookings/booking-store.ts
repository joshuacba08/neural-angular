import {
  HttpClient,
  HttpErrorResponse,
  httpResource,
} from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Booking, BookingRequest, BookingStatus } from '../core/models';

export type CreateResult =
  | { ok: true; booking: Booking }
  | { ok: false; message: string };

// #region store
@Service()
export class BookingStore {
  private readonly http = inject(HttpClient);
  private readonly resource = httpResource<Booking[]>(() => '/api/bookings');

  // Public: read-only signals.
  readonly isLoading = this.resource.isLoading;
  readonly error = this.resource.error;
  readonly bookings = computed(() =>
    this.resource.hasValue() ? this.resource.value() : [],
  );
  readonly active = computed(() =>
    this.bookings().filter((booking) => booking.status !== 'cancelled'),
  );

  reload(): void {
    this.resource.reload();
  }
  // #endregion

  // #region create
  async create(request: BookingRequest): Promise<CreateResult> {
    try {
      const booking = await firstValueFrom(
        this.http.post<Booking>('/api/bookings', request),
      );
      this.resource.reload();
      return { ok: true, booking };
    } catch (error) {
      return { ok: false, message: messageFrom(error) };
    }
  }
  // #endregion

  // #region cancel
  /** Shows the cancellation at once and undoes it if the server refuses. */
  async cancel(booking: Booking): Promise<boolean> {
    this.setStatus(booking.id, 'cancelled');
    try {
      await firstValueFrom(this.http.delete(`/api/bookings/${booking.id}`));
      return true;
    } catch {
      this.setStatus(booking.id, booking.status);
      return false;
    }
  }

  private setStatus(id: string, status: BookingStatus): void {
    this.resource.update((bookings) =>
      bookings?.map((booking) =>
        booking.id === id ? { ...booking, status } : booking,
      ),
    );
  }
  // #endregion
}

function messageFrom(error: unknown): string {
  return error instanceof HttpErrorResponse && error.status === 409
    ? 'Those dates have just been taken'
    : 'We could not save your booking. Try again.';
}
