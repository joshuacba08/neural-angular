import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  type Type,
} from '@angular/core';
import {
  NFlowHandleComponent,
  NFlowNodeToolbarComponent,
  injectNFlow,
  injectNFlowMessages,
  injectNFlowNode,
} from '@neuralangular/angular-flow';
import {
  findRecordField,
  formatRecordField,
  getRecordLayout,
  parseRecordField,
  type NFlowRecordField,
  type NFlowRecordRow,
  type NFlowRecordSection,
} from '@neuralangular/angular-flow/core';

export interface NFlowRecordNodeData extends Record<string, unknown> {
  title?: string;
}

const ICONS = {
  edit: 'M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3 3 13M9 4.7 11.3 7',
  up: 'M8 13V3M4 7l4-4 4 4',
  down: 'M8 3v10M4 9l4 4 4-4',
  add: 'M8 3v10M3 8h10',
  remove: 'M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5',
};

/** Time between the two presses that open the text of a field. */
const DOUBLE_PRESS_MS = 400;

interface Tool {
  readonly id: string;
  readonly label: string;
  /** Drawing, or a few letters. */
  readonly icon?: string;
  readonly text?: string;
  /** Whether it is on, in the ones that stay on. */
  readonly on?: boolean;
  readonly disabled?: boolean;
  readonly run: () => void;
}

/**
 * Renders a node of type `entity` or `class`: a table with its fields, or a
 * class with its fields and its methods. Each of them has its own handles.
 */
@Component({
  selector: 'n-flow-record-node',
  standalone: true,
  imports: [NFlowHandleComponent, NFlowNodeToolbarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-record',
    // An image of the flow is without the selection, and only the context knows it.
    '[class.nf-record--selected]': 'isActive() && ctx.selected()',
    '[class.nf-record--class]': '!!record()?.methods',
  },
  template: `
    @if (layout(); as layout) {
      <div
        class="header"
        [style.height.px]="layout.header"
        (pointerdown)="onPress($event, null)"
      >
        @if (editing() === 'name') {
          <input
            #text
            autocomplete="off"
            [attr.aria-label]="t.recordName"
            [value]="nameText()"
            (keydown)="onTextKeyDown($event, text.value)"
            (blur)="commit(text.value)"
          />
        } @else {
          @if (record()?.stereotype; as stereotype) {
            <small>«{{ stereotype }}»</small>
          }
          <strong [class.abstract]="record()?.abstract" [title]="title()">{{
            title()
          }}</strong>
        }
        <n-flow-handle
          type="target"
          position="left"
          [isConnectable]="canConnect()"
          [label]="title()"
        />
        <n-flow-handle
          type="source"
          position="right"
          [isConnectable]="canConnect()"
          [label]="title()"
        />
      </div>
      @for (section of sections(); track section.id) {
        <div
          class="section"
          [attr.role]="canEdit() ? 'listbox' : 'list'"
          [attr.aria-label]="section.label + ': ' + title()"
        >
          @for (row of section.rows; track row.field.id) {
            @let field = row.field;
            <div class="row" role="presentation">
              @if (editing() === field.id) {
                <input
                  #text
                  autocomplete="off"
                  [attr.aria-label]="t.fieldText"
                  [value]="format(field)"
                  (keydown)="onTextKeyDown($event, text.value)"
                  (blur)="commit(text.value)"
                />
              } @else {
                <div
                  class="field"
                  [class.field--picked]="picked()?.id === field.id"
                  [attr.data-field]="field.id"
                  [attr.role]="canEdit() ? 'option' : 'listitem'"
                  [attr.aria-selected]="
                    canEdit() ? picked()?.id === field.id : null
                  "
                  [attr.aria-label]="describe(field)"
                  [attr.tabindex]="
                    canEdit() && isActive()
                      ? field.id === tabStop()
                        ? 0
                        : -1
                      : null
                  "
                  [title]="describe(field)"
                  (pointerdown)="onPress($event, field.id)"
                  (focus)="onRowFocus(field.id)"
                  (keydown)="onRowKeyDown($event, row)"
                >
                  @if (record()?.methods) {
                    <span
                      class="name"
                      [class.static]="field.static"
                      [class.abstract]="field.abstract"
                      >{{ format(field) }}</span
                    >
                  } @else {
                    <span class="key">{{ keyText(field) }}</span>
                    <span class="name" [class.name--key]="field.key">{{
                      field.name
                    }}</span>
                    <span class="type"
                      >{{ field.type }}{{ field.optional ? '?' : '' }}</span
                    >
                  }
                </div>
              }
              <n-flow-handle
                type="target"
                position="left"
                [id]="field.id"
                [isConnectable]="canConnect()"
                [label]="title() + '.' + field.name"
              />
              <n-flow-handle
                type="source"
                position="right"
                [id]="field.id"
                [isConnectable]="canConnect()"
                [label]="title() + '.' + field.name"
              />
            </div>
          }
        </div>
      }
      @if (canEdit() && isActive()) {
        <n-flow-node-toolbar
          [attr.aria-label]="picked()?.name ?? title()"
          [offset]="12"
        >
          @for (tool of tools(); track tool.id) {
            <button
              type="button"
              [attr.data-tool]="tool.id"
              [attr.aria-label]="tool.label"
              [title]="tool.label"
              [attr.aria-pressed]="tool.on ?? null"
              [attr.aria-disabled]="tool.disabled || null"
              (click)="use(tool)"
            >
              @if (tool.icon) {
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path [attr.d]="tool.icon" />
                </svg>
              } @else {
                <span aria-hidden="true">{{ tool.text }}</span>
              }
            </button>
          }
        </n-flow-node-toolbar>
      }
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      border-radius: 8px;
      /* A border would move the rows. */
      outline: 1px solid var(--nf-border-strong);
      background: var(--nf-surface);
      box-shadow: var(--nf-shadow);
      color: var(--nf-text);
      font: 12.5px/1.3 var(--nf-font);
    }
    :host(.nf-record--selected) {
      outline-color: var(--nf-primary-bright);
      box-shadow:
        0 0 0 3px color-mix(in srgb, var(--nf-primary) 28%, transparent),
        var(--nf-shadow);
    }
    .header {
      position: relative;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 0 12px;
      border-radius: 8px 8px 0 0;
      background: color-mix(in srgb, var(--nf-primary) 14%, var(--nf-surface));
    }
    small {
      font-size: 11px;
      line-height: 14px;
      color: var(--nf-text-muted);
    }
    strong {
      max-width: 100%;
      overflow: hidden;
      font-size: 13px;
      line-height: 18px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .section {
      /* A border would move the rows. */
      box-shadow: inset 0 1px var(--nf-border-strong);
    }
    :host(.nf-record--class) .section {
      padding: 5px 0;
    }
    .row {
      position: relative;
      height: 26px;
    }
    .field {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 8px;
      height: 100%;
      padding: 0 11px;
    }
    .field:not(.field--picked):hover {
      background: rgb(var(--nf-ink) / 0.05);
    }
    .field--picked {
      background: color-mix(in srgb, var(--nf-primary) 20%, transparent);
    }
    .field:focus-visible {
      outline: 2px solid var(--nf-primary-bright);
      outline-offset: -2px;
    }
    .field span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .key {
      flex: none;
      width: 32px;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: var(--nf-primary-bright);
    }
    .name {
      flex: 1 1 auto;
    }
    .name--key {
      font-weight: 600;
    }
    .type {
      flex: 0 1 auto;
      font-size: 11.5px;
      color: var(--nf-text-muted);
    }
    .static {
      text-decoration: underline;
    }
    .abstract {
      font-style: italic;
    }
    input {
      box-sizing: border-box;
      width: 100%;
      height: 26px;
      padding: 0 10px;
      border: 0;
      border-radius: 4px;
      outline: 2px solid var(--nf-primary-bright);
      outline-offset: -2px;
      background: var(--nf-surface-raised);
      color: inherit;
      font: inherit;
    }
    /* The dots show where people are, or the diagram would be full of them. */
    .nf-handle {
      opacity: 0;
      transition: opacity 120ms ease;
    }
    .header:hover > .nf-handle,
    .row:hover > .nf-handle,
    .row:focus-within > .nf-handle,
    .nf-handle--connecting-origin,
    .nf-handle--magnetic-valid,
    .nf-handle--magnetic-invalid {
      opacity: 1;
    }
    @media (pointer: coarse) {
      :host(.nf-record--selected) .nf-handle {
        opacity: 1;
      }
      button {
        min-width: 36px;
        min-height: 36px;
      }
      input {
        font-size: 16px;
      }
    }
    button {
      display: inline-grid;
      place-items: center;
      min-width: 28px;
      height: 28px;
      padding: 0 4px;
      border: 1px solid transparent;
      border-radius: 7px;
      background: none;
      color: var(--nf-text);
      font: 700 10.5px/1 var(--nf-font);
      cursor: pointer;
    }
    button:hover {
      background: rgb(var(--nf-ink) / 0.07);
    }
    button[aria-pressed='true'] {
      border-color: var(--nf-primary-bright);
      background: color-mix(in srgb, var(--nf-primary) 20%, transparent);
    }
    button[aria-disabled='true'] {
      background: none;
      opacity: 0.4;
      cursor: default;
    }
    button:focus-visible {
      outline: 2px solid var(--nf-primary-bright);
      outline-offset: 1px;
    }
    svg {
      width: 16px;
      height: 16px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @media (forced-colors: active) {
      :host(.nf-record--selected) {
        outline: 2px solid Highlight;
      }
      .field--picked,
      button[aria-pressed='true'] {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .nf-handle {
        transition: none;
      }
    }
  `,
})
export class NFlowRecordNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowRecordNodeData>();
  protected readonly t = injectNFlowMessages();
  private readonly store = injectNFlow();
  private readonly injector = inject(Injector);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly textField = viewChild<ElementRef<HTMLInputElement>>('text');

  protected readonly format = formatRecordField;
  /** Id of the field with its text open, or `name` for the one of the node. */
  protected readonly editing = signal<string | 'name' | null>(null);
  private readonly pickedId = signal<string | null>(null);
  private isFirstPress = false;
  private lastPress: { id: string | null; at: number } | null = null;

  /** From the store, because the input changes later than what a key has just done. */
  private readonly node = computed(
    () => this.store.nodesById().get(this.ctx.id) ?? this.ctx.node(),
  );
  protected readonly record = computed(() => this.node().record);
  protected readonly layout = computed(() => getRecordLayout(this.node()));
  protected readonly title = computed(() => {
    const title = this.node().data['title'];
    return typeof title === 'string' && title ? title : this.ctx.id;
  });
  protected readonly isActive = computed(() => !!this.node().selected);
  protected readonly canEdit = computed(
    () => this.store.interactive() && !this.store.isLocked(this.node()),
  );
  protected readonly canConnect = computed(
    () => this.node().connectable !== false,
  );

  protected readonly sections = computed(() => {
    const rows = this.layout()?.rows ?? [];
    const section = (id: NFlowRecordSection, label: string) => ({
      id,
      label,
      rows: rows.filter((row) => row.section === id),
    });
    return [
      section('fields', this.t.fields),
      ...(this.record()?.methods ? [section('methods', this.t.methods)] : []),
    ];
  });

  /** Field that the toolbar changes. Without one, it changes the node. */
  protected readonly picked = computed(() =>
    this.isActive() && this.canEdit()
      ? (findRecordField(this.node(), this.pickedId()) ?? null)
      : null,
  );

  protected readonly tabStop = computed(
    () => this.picked()?.id ?? this.layout()?.rows[0]?.field.id ?? null,
  );

  protected readonly nameText = computed(() => {
    const stereotype = this.record()?.stereotype;
    return stereotype ? `«${stereotype}» ${this.title()}` : this.title();
  });

  protected readonly tools = computed<readonly Tool[]>(() => {
    const { t } = this;
    const record = this.record();
    const isClass = !!record?.methods;
    const field = this.picked();
    const add = (section: NFlowRecordSection): Tool => ({
      id: `add-${section}`,
      label: section === 'fields' ? t.addField : t.addMethod,
      icon: section === 'fields' && !isClass ? ICONS.add : undefined,
      text: section === 'fields' ? '+ x' : '+ x()',
      run: () => this.add(section),
    });
    if (!field) {
      return [
        {
          id: 'edit',
          label: t.rename,
          icon: ICONS.edit,
          run: () => this.edit('name'),
        },
        add('fields'),
        ...(isClass
          ? [
              add('methods'),
              {
                id: 'abstract',
                label: t.abstractMember,
                text: 'abs',
                on: !!record?.abstract,
                run: () =>
                  this.store.updateNodes([this.ctx.id], (node) => ({
                    record: node.record && {
                      ...node.record,
                      abstract: !node.record.abstract,
                    },
                  })),
              },
            ]
          : []),
      ];
    }
    const list = this.sectionOf(field.id);
    const index = list.findIndex(({ id }) => id === field.id);
    const toggle = (
      id: string,
      label: string,
      text: string,
      on: boolean,
      changes: Partial<NFlowRecordField>,
    ): Tool => ({
      id,
      label,
      text,
      on,
      run: () => this.update(field.id, changes),
    });
    const isPrimary = field.key === 'primary' || field.key === 'both';
    const isForeign = field.key === 'foreign' || field.key === 'both';
    const key = (
      primary: boolean,
      foreign: boolean,
    ): Partial<NFlowRecordField> => ({
      key: primary
        ? foreign
          ? 'both'
          : 'primary'
        : foreign
          ? 'foreign'
          : undefined,
    });
    return [
      {
        id: 'edit',
        label: t.editField,
        icon: ICONS.edit,
        run: () => this.edit(field.id),
      },
      {
        id: 'up',
        label: t.moveBefore,
        icon: ICONS.up,
        disabled: index === 0,
        run: () => this.move(-1),
      },
      {
        id: 'down',
        label: t.moveAfter,
        icon: ICONS.down,
        disabled: index === list.length - 1,
        run: () => this.move(1),
      },
      ...(isClass
        ? [
            toggle('static', t.staticMember, 'static', !!field.static, {
              static: !field.static,
            }),
            toggle('abstract', t.abstractMember, 'abs', !!field.abstract, {
              abstract: !field.abstract,
            }),
          ]
        : [
            toggle(
              'primary',
              t.primaryKey,
              'PK',
              isPrimary,
              key(!isPrimary, isForeign),
            ),
            toggle(
              'foreign',
              t.foreignKey,
              'FK',
              isForeign,
              key(isPrimary, !isForeign),
            ),
            toggle('optional', t.optionalField, '?', !!field.optional, {
              optional: !field.optional,
            }),
          ]),
      add(this.isMethod(field.id) ? 'methods' : 'fields'),
      {
        id: 'remove',
        label: t.deleteField,
        icon: ICONS.remove,
        run: () => this.remove(),
      },
    ];
  });

  protected keyText({ key }: NFlowRecordField): string {
    return key ? { primary: 'PK', foreign: 'FK', both: 'PK FK' }[key] : '';
  }

  protected describe(field: NFlowRecordField): string {
    const { t } = this;
    return [
      formatRecordField(field),
      field.key === 'primary' || field.key === 'both' ? t.primaryKey : '',
      field.key === 'foreign' || field.key === 'both' ? t.foreignKey : '',
      field.optional ? t.optionalField : '',
      field.static ? t.staticMember : '',
      field.abstract ? t.abstractMember : '',
    ]
      .filter(Boolean)
      .join(', ');
  }

  private isMethod(id: string): boolean {
    return !!this.record()?.methods?.some((field) => field.id === id);
  }

  private sectionOf(id: string): readonly NFlowRecordField[] {
    return (
      (this.isMethod(id) ? this.record()?.methods : this.record()?.fields) ?? []
    );
  }

  protected use(tool: Tool): void {
    if (!tool.disabled) {
      tool.run();
    }
  }

  // Pointer

  protected onPress(event: PointerEvent, id: string | null): void {
    const target = event.target as Element;
    if (
      event.button !== 0 ||
      !this.canEdit() ||
      target.closest('input, .nf-handle')
    ) {
      return;
    }
    const last = this.lastPress;
    this.lastPress = { id, at: event.timeStamp };
    // The first press is for the node, so Delete takes away what people chose.
    if (!this.isActive() || event.shiftKey || event.ctrlKey || event.metaKey) {
      this.pickedId.set(null);
      // The browser can give the focus to the row right after this.
      this.isFirstPress = true;
      setTimeout(() => (this.isFirstPress = false));
      return;
    }
    if (last && last.id === id && event.timeStamp - last.at < DOUBLE_PRESS_MS) {
      // Without this, the browser takes the focus out of the field.
      event.preventDefault();
      event.stopPropagation();
      this.edit(id ?? 'name');
      return;
    }
    this.pickedId.set(id);
    if (id) {
      this.focusRow(id);
    }
  }

  protected onRowFocus(id: string): void {
    if (this.isActive() && !this.isFirstPress) {
      this.pickedId.set(id);
    }
  }

  // Keyboard

  protected onRowKeyDown(
    event: KeyboardEvent,
    { field }: NFlowRecordRow,
  ): void {
    // While people connect, the keys are for the canvas.
    if (
      !this.picked() ||
      this.store.connectionState() ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (step) {
      if (event.altKey) {
        this.move(step < 0 ? -1 : 1);
      } else {
        const rows = this.layout()?.rows ?? [];
        const index = rows.findIndex((row) => row.field.id === field.id);
        const next = rows[index + step];
        if (next) {
          this.pickedId.set(next.field.id);
          this.focusRow(next.field.id);
        }
      }
    } else if (event.altKey) {
      return;
    } else if (event.key === 'F2' || event.key === 'Enter') {
      this.edit(field.id);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      // Without this, the key would delete the node with all its fields.
      this.remove();
    } else if (event.key.toLowerCase() === 'c') {
      this.store.startKeyboardConnection(field.id);
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  protected onTextKeyDown(event: KeyboardEvent, text: string): void {
    if (
      event.isComposing ||
      (event.key !== 'Enter' && event.key !== 'Escape')
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const id = this.editing();
    if (event.key === 'Enter') {
      this.commit(text);
    } else {
      this.editing.set(null);
    }
    if (id === 'name') {
      this.host
        .closest<HTMLElement>('.nf-flow')
        ?.focus({ preventScroll: true });
    } else if (id) {
      this.focusRow(id);
    }
  }

  // Changes

  private edit(id: string): void {
    this.pickedId.set(id === 'name' ? null : id);
    this.editing.set(id);
    this.afterRender(() => this.textField()?.nativeElement.select());
  }

  protected commit(text: string): void {
    const id = this.editing();
    if (!id) {
      return;
    }
    this.editing.set(null);
    if (id === 'name') {
      this.rename(text);
      return;
    }
    const changes = parseRecordField(text);
    if (changes) {
      this.update(id, changes);
    }
  }

  private rename(text: string): void {
    const isClass = !!this.record()?.methods;
    const match = isClass
      ? /^\s*(?:«|<<)([^»>]*)(?:»|>>)(.*)$/.exec(text)
      : null;
    const title = (match ? match[2] : text).trim();
    const stereotype = match?.[1].trim() || undefined;
    if (
      !title ||
      (title === this.title() && stereotype === this.record()?.stereotype)
    ) {
      return;
    }
    this.store.updateNodes([this.ctx.id], (node) => ({
      data: { ...node.data, title },
      ...(isClass && node.record
        ? { record: { ...node.record, stereotype } }
        : {}),
    }));
  }

  private update(id: string, changes: Partial<NFlowRecordField>): void {
    this.store.changeRecord(this.ctx.id, { type: 'update', id, changes });
  }

  private move(by: -1 | 1): void {
    const id = this.picked()?.id;
    if (id) {
      const hadFocus = this.host.querySelector('.field:focus');
      this.store.changeRecord(this.ctx.id, { type: 'move', id, by });
      if (hadFocus) {
        this.focusRow(id);
      }
    }
  }

  private add(section: NFlowRecordSection): void {
    const record = this.record();
    if (!record) {
      return;
    }
    let count = (record[section]?.length ?? 0) + 1;
    while (findRecordField(this.node(), `${section}-${count}`)) count++;
    const id = `${section}-${count}`;
    const isClass = !!record.methods;
    const added = this.store.changeRecord(this.ctx.id, {
      type: 'add',
      section,
      after: this.picked()?.id,
      field: {
        id,
        name:
          section === 'fields'
            ? this.t.newField(count)
            : this.t.newMethod(count),
        ...(isClass
          ? { visibility: section === 'fields' ? 'private' : 'public' }
          : {}),
        ...(section === 'methods' ? { parameters: '' } : {}),
      },
    });
    if (added) {
      this.edit(id);
    }
  }

  private remove(): void {
    const id = this.picked()?.id;
    if (!id) {
      return;
    }
    const rows = this.layout()?.rows ?? [];
    const index = rows.findIndex(({ field }) => field.id === id);
    const next = (rows[index + 1] ?? rows[index - 1])?.field.id ?? null;
    this.store.changeRecord(this.ctx.id, { type: 'remove', id });
    this.pickedId.set(next);
    if (next) {
      this.focusRow(next);
    } else {
      this.host
        .closest<HTMLElement>('.nf-flow')
        ?.focus({ preventScroll: true });
    }
  }

  private focusRow(id: string): void {
    this.afterRender(() =>
      [...this.host.querySelectorAll<HTMLElement>('[data-field]')]
        .find((row) => row.dataset['field'] === id)
        ?.focus({ preventScroll: true }),
    );
  }

  private afterRender(action: () => void): void {
    afterNextRender(action, { injector: this.injector });
  }
}

/** Tables and classes for the `nodeTypes` input of the flow. */
export const N_FLOW_RECORD_TYPES: Readonly<
  Record<'entity' | 'class', Type<unknown>>
> = {
  entity: NFlowRecordNodeComponent,
  class: NFlowRecordNodeComponent,
};
