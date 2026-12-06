import { metaSchemaDefault, WithId } from '@/core/db/types';
import { CellSchema } from 'tinybase/with-schemas';
import { LocalChangeRow } from '../synchronization/local-changes';
import { BaseRow } from './collection';
import { ContentAddition } from './document-content';

export type DocAnnotationType = 'note'; // only one for now, to expand

export type DocAnnotationRow = BaseRow & {
  type: DocAnnotationType;
  // parentId: string;
  // createdAt: number;
  // updatedAt: number;
  // order?: number;
  // order_meta?: MetaField;
  // conflictId?: string;
};

export const docAnnotationSchema = {
  parentId: { type: 'string', required: true },
  type: { enum: ['note'], default: 'note' }, // later have an enum
  createdAt: { type: 'number', required: true },
  updatedAt: { type: 'number', required: true },
  order: { type: 'number', default: -1 },
  order_meta: { type: 'object', default: metaSchemaDefault },
  conflictId: { type: 'string' }
} as const satisfies Record<keyof DocAnnotationRow, CellSchema>;

export type BaseDocAnnotation = DocAnnotationRow & ContentAddition;
export type DocAnnotation = WithId<BaseDocAnnotation>;

type DocAnnotationUpdate = Pick<BaseDocAnnotation, 'content' | 'order'>;
export type DocAnnotationLocalChange = LocalChangeRow<DocAnnotationUpdate>;

export type DocAnnotationUpdatableFieldEnum =
  keyof Required<DocAnnotationUpdate>;

export const DocAnnotationUpdatableFields: DocAnnotationUpdatableFieldEnum[] = [
  'content',
  'order'
];
export const DocAnnotationUpdatableConflictFields: DocAnnotationUpdatableFieldEnum[] =
  ['content'];
