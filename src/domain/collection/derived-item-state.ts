import { SpaceTables } from '@/core/db/store-constants';
import { SpaceTableId } from '@/core/db/store-schema';
import { CellSchema, Id } from 'tinybase/with-schemas';
import { CollectionItemSettings } from './collection-settings';

export type LastActivityAt = {
  lastActivityAt: number;
};

export type ProjectedItemStateRow = LastActivityAt & {
  fullPath: string[];
  nearestNotebookId: string;
  effectiveSettings: CollectionItemSettings;
  inheritedFrom: Id;
};
export const projectedItemStateSchema = {
  fullPath: { type: 'array', required: true },
  nearestNotebookId: { type: 'string', required: true },
  lastActivityAt: { type: 'number', required: true },
  effectiveSettings: { type: 'object', required: true },
  inheritedFrom: { type: 'string', required: true }
} as const satisfies Record<keyof ProjectedItemStateRow, CellSchema>;

export type ItemViewRow = {
  lastOpenedAt?: number;
  previewText?: string;
};
export const collectionItemViewSchema = {
  lastOpenedAt: { type: 'number' },
  previewText: { type: 'string' }
} as const satisfies Record<keyof ItemViewRow, CellSchema>;

export type AnnotViewRow = {
  previewText: string;
};
export const annotationsViewSchema = {
  previewText: { type: 'string', required: true }
} as const satisfies Record<keyof AnnotViewRow, CellSchema>;

export function getViewTable(on: SpaceTableId) {
  if (on === SpaceTables.Collection) return SpaceTables.CollectionItemView;
  if (on === SpaceTables.Annotations) return SpaceTables.AnnotationView;
  return undefined;
}
