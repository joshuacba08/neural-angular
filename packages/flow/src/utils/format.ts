import { LOCALE_ID, inject } from '@angular/core';

/** Writes measures in the language of the application (`LOCALE_ID`). */
export interface NFlowFormat {
  number(value: number): string;
  duration(milliseconds: number): string;
  bytes(value: number): string;
  cost(usd: number): string;
}

/** Returns the formatters, in an injection context. */
export function injectNFlowFormat(): NFlowFormat {
  const locale = inject(LOCALE_ID);
  const one = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const usd = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
  return {
    number: (value) => one.format(value),
    duration: (ms) => {
      if (ms < 1000) {
        return `${one.format(ms)}ms`;
      }
      if (ms < 60_000) {
        return `${one.format(ms / 1000)}s`;
      }
      const seconds = Math.round(ms / 1000);
      return `${one.format(Math.floor(seconds / 60))}m ${seconds % 60}s`;
    },
    bytes: (value) => {
      if (value < 1024) {
        return `${one.format(value)} B`;
      }
      return value < 1024 * 1024
        ? `${one.format(value / 1024)} KB`
        : `${one.format(value / (1024 * 1024))} MB`;
    },
    cost: (value) => `$${usd.format(value)}`,
  };
}
