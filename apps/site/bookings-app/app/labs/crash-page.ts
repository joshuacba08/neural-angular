import { Component } from '@angular/core';

@Component({ selector: 'app-crash-page', template: `` })
export class CrashPage {
  constructor() {
    throw new Error('CrashPage failed on purpose');
  }
}
