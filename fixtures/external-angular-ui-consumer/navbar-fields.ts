import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NNavbar, NNavbarItem } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-navbar-fields',
  imports: [NNavbar, NNavbarItem, RouterLink],
  template: `
    <section aria-label="Navbar" style="overflow-x: auto; min-height: 420px">
      <div data-testid="navbar-frame" [style.width.px]="width()">
        <n-navbar ariaLabel="Site" [variant]="variant()" [(open)]="open">
          <a nNavbarBrand routerLink="/">Neural</a>
          <a n-navbar-item routerLink="/">Home</a>
          <a n-navbar-item routerLink="/docs">Docs</a>
          <a n-navbar-item [routerLink]="['/docs', section()]">API</a>
          <a n-navbar-item routerLink="/blog" exact>Blog</a>
          <a
            n-navbar-item
            routerLink="/tasks"
            [queryParams]="{ view: 'mine' }"
            badge="3"
            >Tasks</a
          >
          <a n-navbar-item href="https://example.com/docs">Other site</a>
          <button type="button" nNavbarEnd>Sign in</button>
        </n-navbar>
      </div>
      <output aria-label="Navbar open">{{ open() }}</output>
      <button type="button" (click)="width.set(400)">Narrow navbar</button>
      <button type="button" (click)="section.set('guides')">Move API</button>
      <button type="button" (click)="variant.set('pill')">Pill navbar</button>
      @for (path of paths; track path) {
        <button type="button" (click)="location.go(path)">Go {{ path }}</button>
      }
      <div style="width: 300px; height: 120px">
        <n-navbar ariaLabel="Open from the start" [open]="true">
          <a n-navbar-item routerLink="/">Start</a>
        </n-navbar>
      </div>
      <n-navbar ariaLabel="Views" [collapsible]="false" variant="pill">
        @for (view of views; track view) {
          <button
            type="button"
            n-navbar-item
            [active]="view === current()"
            [disabled]="view === 'Old'"
            (click)="current.set(view)"
          >
            {{ view }}
          </button>
        }
      </n-navbar>
    </section>
  `,
})
export class NavbarFields {
  protected readonly location = inject(Location);
  protected readonly width = signal(900);
  protected readonly open = signal(false);
  protected readonly variant = signal<'line' | 'pill'>('line');
  protected readonly section = signal('api');
  protected readonly current = signal('List');
  protected readonly views = ['List', 'Board', 'Old'];
  protected readonly paths = [
    '/docs/start',
    '/docs/api/button?tab=1#inputs',
    '/docs-old',
    '/docs/guides',
    '/blog/post',
    '/tasks',
    '/tasks?view=mine&page=2',
  ];
}
