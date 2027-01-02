import type { NFlowEdge } from '@neuralangular/angular-flow/core';

/** Names of `N_FLOW_RELATIONS`. */
export type NFlowRelation =
  | 'one-to-one'
  | 'one-to-many'
  | 'optional-to-many'
  | 'many-to-many'
  | 'association'
  | 'inheritance'
  | 'realization'
  | 'aggregation'
  | 'composition'
  | 'dependency'
  | 'message';

/**
 * Look of the edges between tables, between classes, and of the messages of
 * BPMN: `{ id, source, target, ...N_FLOW_RELATIONS['one-to-many'] }`. The
 * parent of an `inheritance` is its target, and the whole of a `composition`
 * or an `aggregation` is its source.
 */
export const N_FLOW_RELATIONS: Readonly<
  Record<
    NFlowRelation,
    Pick<NFlowEdge, 'markerStart' | 'markerEnd' | 'strokeDash'>
  >
> = {
  'one-to-one': { markerStart: 'one', markerEnd: 'one' },
  'one-to-many': { markerStart: 'one', markerEnd: 'zeroormany' },
  'optional-to-many': { markerStart: 'zeroorone', markerEnd: 'zeroormany' },
  'many-to-many': { markerStart: 'zeroormany', markerEnd: 'zeroormany' },
  association: { markerStart: 'none', markerEnd: 'none' },
  inheritance: { markerStart: 'none', markerEnd: 'triangle' },
  realization: {
    markerStart: 'none',
    markerEnd: 'triangle',
    strokeDash: 'dashed',
  },
  aggregation: { markerStart: 'diamondopen', markerEnd: 'none' },
  composition: { markerStart: 'diamond', markerEnd: 'none' },
  dependency: { markerStart: 'none', markerEnd: 'arrow', strokeDash: 'dashed' },
  message: {
    markerStart: 'circleopen',
    markerEnd: 'triangle',
    strokeDash: 'dashed',
  },
};
