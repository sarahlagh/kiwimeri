import { CellSchema } from 'tinybase/with-schemas';

export type Migration = {
  profile: string;
  migrationId: string;
  ranAt: number;
  fromVersion: string;
  targetVersion: string;
};

export const migrationsSchema = {
  profile: { type: 'string', required: true },
  migrationId: { type: 'string', required: true },
  ranAt: { type: 'number', required: true },
  fromVersion: { type: 'string', required: true },
  targetVersion: { type: 'string', required: true }
} as const satisfies Record<keyof Migration, CellSchema>;

export enum MigrationIds {
  // pre-schema
  GCPostPageRemoval = 'GCPostPageRemoval',
  All050Upgrades = 'All050Upgrades',
  // post-schema
  GCOrphanedStates = 'GCOrphanedStates',
  BackfillPlainText = 'BackfillPlainText',
  MigProxyZoomValues = 'MigProxyZoomValues',
  RecalcOrders = 'RecalcOrders'
}
