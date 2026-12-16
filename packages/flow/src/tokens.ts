import {
  ElementRef,
  InjectionToken,
  Signal,
  Type,
  inject,
} from '@angular/core';
import type { NFlowNode } from '@neuralangular/angular-flow/core';

export interface NFlowNodeContext<TData = Record<string, unknown>> {
  readonly id: string;
  readonly node: Signal<NFlowNode<TData>>;
  readonly data: Signal<TData>;
  readonly selected: Signal<boolean>;
  readonly dragging: Signal<boolean>;
}

export interface NFlowNodeTemplateContext<TData = Record<string, unknown>> {
  readonly $implicit: NFlowNode<TData>;
  readonly node: NFlowNode<TData>;
  readonly data: TData;
  readonly selected: boolean;
  readonly dragging: boolean;
}

export type NFlowNodeTypes = Readonly<Record<string, Type<unknown>>>;

export const N_FLOW_NODE_CONTEXT = new InjectionToken<
  NFlowNodeContext<unknown>
>('N_FLOW_NODE_CONTEXT');

export interface NFlowNodeHostRef {
  readonly nodeId: string;
  readonly elementRef: ElementRef<HTMLElement>;
  readonly layoutVersion: Signal<number>;
}

/** @internal */
export const N_FLOW_NODE_HOST = new InjectionToken<NFlowNodeHostRef>(
  'N_FLOW_NODE_HOST',
);

/**
 * Injects the reactive node context inside a custom Angular node component.
 */
export function injectNFlowNode<
  TData = Record<string, unknown>,
>(): NFlowNodeContext<TData> {
  return inject(N_FLOW_NODE_CONTEXT) as NFlowNodeContext<TData>;
}
