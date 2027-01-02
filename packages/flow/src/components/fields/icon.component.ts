import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  getShapePath,
  type NFlowShapeDefinition,
} from '@neuralangular/angular-flow/core';

/** Lines and shapes of a small drawing. */
export interface FlowIcon {
  readonly viewBox: string;
  readonly paths: readonly {
    readonly d: string;
    readonly fill?: boolean;
    readonly dashes?: string;
    readonly width?: number;
  }[];
}

const SIZE = { width: 30, height: 24 };

/** The drawing of a shape, with its own proportions. */
export function createShapeIcon(definition: NFlowShapeDefinition): FlowIcon {
  const own = definition.size ?? SIZE;
  // It is drawn bigger, so the corners look as they do in a node.
  const scale = Math.min(SIZE.width / own.width, SIZE.height / own.height) * 3;
  const size = { width: own.width * scale, height: own.height * scale };
  const { path, details } = getShapePath(definition, size);
  const x = (SIZE.width * 3 - size.width) / 2;
  const y = (SIZE.height * 3 - size.height) / 2;
  return {
    viewBox: `${-x - 5} ${-y - 5} ${SIZE.width * 3 + 10} ${SIZE.height * 3 + 10}`,
    paths: [
      { d: path, width: 4.5 },
      ...(details ? [{ d: details, width: 4.5 }] : []),
    ],
  };
}

@Component({
  selector: 'n-flow-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nf-icon', 'aria-hidden': 'true' },
  template: `
    <svg [attr.viewBox]="icon().viewBox" width="100%" height="100%">
      @for (path of icon().paths; track $index) {
        <path
          [attr.d]="path.d"
          [attr.fill]="path.fill ? 'currentColor' : 'none'"
          stroke="currentColor"
          [attr.stroke-width]="path.width ?? 1.6"
          [attr.stroke-dasharray]="path.dashes"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      }
    </svg>
  `,
})
export class FlowIconComponent {
  readonly icon = input.required<FlowIcon>();
}
