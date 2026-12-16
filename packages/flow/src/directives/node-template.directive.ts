import { Directive, TemplateRef, inject, input } from '@angular/core';
import type { NFlowNodeTemplateContext } from '../tokens.js';

/** Registers an Angular template as a renderer for a node type. */
@Directive({
  selector: 'ng-template[nFlowNodeTemplate]',
  standalone: true,
})
export class NFlowNodeTemplateDirective<TData = Record<string, unknown>> {
  /** Node type name this template applies to, or `'default'` / `'*'` as fallback. */
  readonly nFlowNodeTemplate = input<string>('default');

  readonly templateRef = inject<TemplateRef<NFlowNodeTemplateContext<TData>>>(
    TemplateRef,
  );
}
