import { Component, computed, signal } from '@angular/core';
import {
  NAvatar,
  NBottomNav,
  NBottomNavItem,
  NButton,
  NCheckbox,
  NChip,
  NColorPicker,
  NDataView,
  NDatePicker,
  NInputNumber,
  NKnob,
  NListbox,
  NNavbar,
  NNavbarItem,
  NOrderList,
  NPaginator,
  NPassword,
  NProgress,
  NProgressRing,
  NRadioGroup,
  NRating,
  NSelectButton,
  NSidebar,
  NSidebarItem,
  NSlider,
  NSpeedDial,
  NStatCard,
  NStatusDot,
  NStep,
  NStepper,
  NSwitch,
  NTabItem,
  NTabs,
  NToggleButton,
  NTreeTable,
} from '@neuralangular/angular-ui';

/** Each component in one of two states. The tests compare their pictures. */
@Component({
  selector: 'app-high-contrast-fields',
  imports: [
    NAvatar,
    NBottomNav,
    NBottomNavItem,
    NButton,
    NCheckbox,
    NChip,
    NColorPicker,
    NDataView,
    NDatePicker,
    NInputNumber,
    NKnob,
    NListbox,
    NNavbar,
    NNavbarItem,
    NOrderList,
    NPaginator,
    NPassword,
    NProgress,
    NProgressRing,
    NRadioGroup,
    NRating,
    NSelectButton,
    NSidebar,
    NSidebarItem,
    NSlider,
    NSpeedDial,
    NStatCard,
    NStatusDot,
    NStep,
    NStepper,
    NSwitch,
    NTabItem,
    NTabs,
    NToggleButton,
    NTreeTable,
  ],
  styles: `
    [data-hc] {
      box-sizing: border-box;
      max-width: 340px;
      padding: 12px;
    }
  `,
  template: `
    <section aria-label="High contrast">
      <button type="button" (click)="on.set(!on())">HC change</button>
      <div data-hc="avatar">
        <n-avatar name="Ana Ruiz" [status]="on() ? 'online' : 'offline'" />
      </div>
      <div data-hc="status">
        <n-status-dot [status]="on() ? 'online' : 'offline'" />
      </div>
      <div data-hc="progress">
        <n-progress ariaLabel="HC progress" [value]="amount()" />
      </div>
      <div data-hc="segments">
        <n-progress
          ariaLabel="HC steps"
          [totalSteps]="5"
          [step]="on() ? 4 : 1"
        />
      </div>
      <div data-hc="ring">
        <n-progress-ring [value]="amount()" [showValue]="false" />
      </div>
      <div data-hc="stat">
        <n-stat-card label="HC stat" value="1" [progress]="amount()" />
      </div>
      <div data-hc="password">
        <n-password
          label="HC password"
          showStrength
          [value]="on() ? 'Str0ng-Passw0rd!' : 'abc'"
        />
      </div>
      <div data-hc="stepper">
        <n-stepper [activeStep]="on() ? 1 : 0">
          <n-step label="One" icon="zap" activeIcon="zap" completedIcon="zap" />
          <n-step label="Two" icon="zap" activeIcon="zap" completedIcon="zap" />
          <n-step
            label="Three"
            icon="zap"
            activeIcon="zap"
            completedIcon="zap"
          />
        </n-stepper>
      </div>
      <div data-hc="treetable">
        <n-tree-table
          title="HC rows"
          selectionMode="single"
          [showControls]="false"
          [columns]="columns"
          [value]="rows"
          [selection]="on() ? ['a'] : ['b']"
        />
      </div>
      <div data-hc="button"><n-button [selected]="on()">Pin</n-button></div>
      <div data-hc="tonal">
        <n-button variant="tonal" [selected]="on()">Pin</n-button>
      </div>
      <div data-hc="toggle">
        <n-toggle-button onLabel="Mute" offLabel="Mute" [checked]="on()" />
      </div>
      <div data-hc="chip">
        <n-chip mode="filter" [selected]="on()">Video</n-chip>
      </div>
      <div data-hc="segmented">
        <n-select-button
          ariaLabel="HC size"
          [options]="names"
          [value]="name()"
        />
      </div>
      <div data-hc="tabs">
        <n-tabs ariaLabel="HC tabs" [value]="name()">
          <n-tab-item value="Small" label="Small" /><n-tab-item
            value="Large"
            label="Large"
          />
        </n-tabs>
      </div>
      <div data-hc="pills">
        <n-tabs ariaLabel="HC pills" variant="pill" [value]="name()">
          <n-tab-item value="Small" label="Small" /><n-tab-item
            value="Large"
            label="Large"
          />
        </n-tabs>
      </div>
      <div data-hc="switch">
        <n-switch ariaLabel="HC switch" [checked]="on()" />
      </div>
      <div data-hc="checkbox">
        <n-checkbox label="HC checkbox" [checked]="on()" />
      </div>
      <div data-hc="radio">
        <n-radio-group label="HC radio" [options]="options" [value]="name()" />
      </div>
      <div data-hc="listbox">
        <n-listbox ariaLabel="HC list" [options]="names" [value]="name()" />
      </div>
      <div data-hc="slider">
        <n-slider
          ariaLabel="HC slider"
          [showValue]="false"
          [value]="amount()"
        />
      </div>
      <div data-hc="knob"><n-knob label="HC knob" [value]="amount()" /></div>
      <div data-hc="rating">
        <n-rating ariaLabel="HC rating" [value]="on() ? 4 : 1" />
      </div>
      <div data-hc="color">
        <n-color-picker
          [swatches]="colors"
          [value]="on() ? '34A853' : '4285F4'"
        />
      </div>
      <div data-hc="calendar">
        <n-datepicker label="HC date" [value]="on() ? later : day" />
      </div>
      <div data-hc="pages">
        <n-paginator
          ariaLabel="HC pages"
          [totalRecords]="30"
          [rows]="10"
          [first]="on() ? 10 : 0"
          [showCurrentPageReport]="false"
        />
      </div>
      <div data-hc="sidebar">
        <n-sidebar ariaLabel="HC menu"
          ><n-sidebar-item label="Home" icon="zap" [active]="on()"
        /></n-sidebar>
      </div>
      <div data-hc="bottomnav">
        <n-bottom-nav ariaLabel="HC bottom"
          ><n-bottom-nav-item label="Home" icon="zap" [active]="on()"
        /></n-bottom-nav>
      </div>
      <div data-hc="navbar">
        <n-navbar ariaLabel="HC navbar" [collapsible]="false"
          ><button type="button" n-navbar-item [active]="on()">Home</button>
        </n-navbar>
      </div>
      <div data-hc="order">
        <n-order-list
          header="HC order"
          field="label"
          dataKey="value"
          [value]="options"
          [selection]="on() ? [options[0]] : []"
        />
      </div>
      <div data-hc="view">
        <n-data-view
          showToolbar
          [data]="names"
          [layout]="on() ? 'grid' : 'list'"
        />
      </div>
      <div data-hc="number">
        <n-input-number label="HC number" [value]="2" />
      </div>
      <div data-hc="speeddial"><n-speed-dial ariaLabel="HC actions" /></div>
    </section>
  `,
})
export class HighContrastFields {
  protected readonly on = signal(false);
  protected readonly amount = computed(() => (this.on() ? 80 : 20));
  protected readonly name = computed(() => (this.on() ? 'Large' : 'Small'));
  protected readonly names = ['Small', 'Large'];
  protected readonly options = [
    { label: 'Small', value: 'Small' },
    { label: 'Large', value: 'Large' },
  ];
  protected readonly colors = ['4285F4', '34A853'];
  protected readonly day = new Date(2026, 4, 12);
  protected readonly later = new Date(2026, 4, 20);
  protected readonly columns = [{ field: 'name', header: 'Name' }];
  protected readonly rows = [
    { key: 'a', data: { name: 'First' } },
    { key: 'b', data: { name: 'Second' } },
  ];
}
