import { DOCUMENT, inject, Service } from '@angular/core';
import type { Booking } from '../core/models';

// #region export
@Service()
export class CalendarExport {
  private readonly document = inject(DOCUMENT);

  download(booking: Booking): void {
    const file = new Blob([toCalendar(booking)], { type: 'text/calendar' });
    const url = URL.createObjectURL(file);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = `${booking.id}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
// #endregion

export function toCalendar(booking: Booking): string {
  const day = (iso: string) => iso.replaceAll('-', '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Neural Angular//Bookings study app//EN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@bookings.example`,
    `DTSTAMP:${day(booking.checkIn)}T000000Z`,
    `DTSTART;VALUE=DATE:${day(booking.checkIn)}`,
    `DTEND;VALUE=DATE:${day(booking.checkOut)}`,
    `SUMMARY:${booking.stayTitle}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
