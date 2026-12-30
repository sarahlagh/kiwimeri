import { APPICONS, ROOT_COLLECTION } from '@/constants';
import { MetaField, metaSchemaDefault, WithId } from '@/core/db/types';
import { CollectionItemSettings } from '@/domain/collection/collection-settings';
import { CellSchema, Id } from 'tinybase/with-schemas';
import { LastActivityAt } from './derived-item-state';
import { ContentAddition } from './document-content';

export enum CollectionItemType {
  notebook = 'n',
  folder = 'f',
  document = 'd'
}
export const itemTypes = ['n', 'f', 'd'] as const;
export type CollectionItemTypeValues = (typeof itemTypes)[number];

export type BaseRow = {
  parentId: string;
  createdAt: number;
  updatedAt: number;
  order?: number;
  order_meta?: MetaField;
  conflictId?: string;
};

export type CollectionItemRow = BaseRow & {
  // parentId: string;
  parentId_meta: MetaField;
  type: CollectionItemTypeValues;
  title: string;
  title_meta: MetaField;
  tags?: string[];
  tags_meta?: MetaField;
  settings?: CollectionItemSettings;
  settings_meta?: MetaField;
  // createdAt: number;
  // updatedAt: number;
  // conflictId?: string;
  // order?: number;
  // order_meta?: MetaField;
};

export const collectionSchema = {
  title: { type: 'string', required: true },
  title_meta: { type: 'object', default: metaSchemaDefault },
  parentId: { type: 'string', required: true },
  parentId_meta: { type: 'object', default: metaSchemaDefault },
  type: { enum: itemTypes, required: true },
  tags: { type: 'array' },
  tags_meta: { type: 'object' },
  createdAt: { type: 'number', required: true },
  updatedAt: { type: 'number', required: true },
  conflictId: { type: 'string' },
  order: { type: 'number' },
  order_meta: { type: 'object' },
  settings: { type: 'object' },
  settings_meta: { type: 'object' }
} as const satisfies Record<keyof CollectionItemRow, CellSchema>;

////////////////////

export type BaseCollectionItem = CollectionItemRow & Partial<ContentAddition>;
export type CollectionItem = WithId<BaseCollectionItem>;

export type CollectionItemFieldEnum = keyof Required<BaseCollectionItem>;

export type CollectionItemUpdatableFieldEnum = keyof Required<
  Pick<
    BaseCollectionItem,
    'parentId' | 'title' | 'content' | 'tags' | 'order' | 'settings'
  >
>;

export const CollectionItemUpdatableFields: CollectionItemUpdatableFieldEnum[] =
  ['parentId', 'title', 'content', 'tags', 'order', 'settings'];

export const CollectionItemUpdateChangeFields: CollectionItemUpdatableFieldEnum[] =
  ['title', 'content', 'tags', 'settings'];

export const CollectionItemResetConflictFields: CollectionItemUpdatableFieldEnum[] =
  ['parentId', 'title', 'content', 'tags'];

export const CollectionItemHistorizableFields: CollectionItemUpdatableFieldEnum[] =
  ['content'];

export type CollectionItemResult = Pick<
  CollectionItem,
  | 'parentId'
  | 'title'
  | 'type'
  | 'tags'
  | 'createdAt'
  | 'updatedAt'
  | 'order'
  | 'settings'
  | 'conflictId'
> &
  LastActivityAt &
  Required<Pick<CollectionItem, 'id'>> & {
    previewText?: string;
  };

export const CollectionItemUpdatableConflictFields: CollectionItemUpdatableFieldEnum[] =
  ['content'] as const;

export const CollectionItemUpdatableNonConflictFields: CollectionItemUpdatableFieldEnum[] =
  CollectionItemUpdatableFields.filter(
    f => !CollectionItemUpdatableConflictFields.includes(f)
  );

export type CollectionItemUpdate = Pick<
  CollectionItem,
  'content' | 'content_meta' | 'tags_meta' | 'order_meta' | 'settings_meta'
> &
  CollectionItemResult;

export type ItemWithPreview = CollectionItemResult & {
  preview: string;
};

export type SortableCollectionItem = Pick<CollectionItem, 'order'> &
  Required<Pick<CollectionItem, 'id'>>;

export type CollectionItemSnapshotData = Pick<
  CollectionItem,
  | 'parentId'
  | 'parentId_meta'
  | 'title'
  | 'title_meta'
  | 'content_meta'
  | 'tags'
  | 'tags_meta'
  | 'order'
  | 'order_meta'
  | 'settings'
  | 'settings_meta'
  | 'createdAt'
  | 'updatedAt'
> &
  Partial<Pick<CollectionItem, 'order' | 'order_meta'>>;

type isTypeArg =
  | Pick<CollectionItem, 'type'>
  | Pick<CollectionItemResult, 'type'>
  | string
  | null;

const isA = (type: CollectionItemTypeValues, item?: isTypeArg) => {
  if (item && typeof item !== 'string') {
    return item.type === type;
  }
  return item === type;
};

export const isParent = (item?: isTypeArg) =>
  isA(CollectionItemType.folder, item) ||
  isA(CollectionItemType.notebook, item);

export const isFolder = (item?: isTypeArg) =>
  isA(CollectionItemType.folder, item);

export const isNotebook = (item?: isTypeArg) =>
  isA(CollectionItemType.notebook, item);

export const isDocument = (item?: isTypeArg) =>
  isA(CollectionItemType.document, item);

export const isRoot = (itemId?: Id) => itemId === ROOT_COLLECTION;

export const APPICONS_PER_TYPE = new Map<CollectionItemTypeValues, string>();
APPICONS_PER_TYPE.set(CollectionItemType.document, APPICONS.document);
APPICONS_PER_TYPE.set(CollectionItemType.folder, APPICONS.folder);
APPICONS_PER_TYPE.set(CollectionItemType.notebook, APPICONS.notebook);
