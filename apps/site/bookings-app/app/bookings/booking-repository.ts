import {
  HttpClient,
  httpResource,
  type HttpResourceRef,
} from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Booking, BookingRequest } from '../core/models';

// #region repository
@Service()
export class BookingRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/bookings';

  /** Declarative read resource — owned by the repository, consumed by stores. */
  listResource(): HttpResourceRef<Booking[] | undefined> {
    return httpResource<Booking[]>(() => this.baseUrl);
  }

  /** Imperative write — never use a resource for mutations. */
  create(request: BookingRequest): Promise<Booking> {
    return firstValueFrom(this.http.post<Booking>(this.baseUrl, request));
  }

  cancel(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/${id}`));
  }
}
// #endregion
