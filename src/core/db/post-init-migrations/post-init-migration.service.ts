import { appConfig } from '@/config';
import { SpaceType, StoreType } from '@/core/db/store-schema';
import { plt } from '@/core/infra/platform.service';
import { callDerivedTablesListeners } from '@/domain/collection/derived-tables-listeners';
import {
  AnnotationTable,
  CollectionTable,
  ProjectionEngine,
  ProjectionTable,
  UserPrefTable
} from '@/domain/collection/projection-engine';
import { Store } from 'tinybase/with-schemas';
import { NoSchemaStore } from '../migrations/migrate';
import {
  between,
  getHasRun,
  getVersionCode,
  setRanNow
} from '../migrations/migration-utils';
import { MigrationIds as Migration } from '../migrations/migrations';
import { spaceDocContent } from '../store';
import { SpaceTables } from '../store-constants';

/** migrations that can be applied after schema */
class PostInitMigrationService {
  private enabled = true;

  public async start(_store: Store<StoreType>, _space: Store<SpaceType>) {
    if (!this.enabled) return;
    const profile = plt.getCurrentProfile();
    const runtimeVersion = appConfig.KIWIMERI_VERSION;
    const baseRuntimeVersion = runtimeVersion.split('~')[0];
    const storedVersion = _space.getValue('appVersion')?.valueOf() || '0.2.6';
    const runtimeCode = getVersionCode(baseRuntimeVersion);
    const spaceCode = getVersionCode(storedVersion);

    function hasRun(migrationId: Migration) {
      return getHasRun(
        _store as unknown as NoSchemaStore,
        profile,
        migrationId
      );
    }

    function ack(migrationId: Migration) {
      setRanNow(
        _store as unknown as NoSchemaStore,
        profile,
        migrationId,
        storedVersion,
        runtimeVersion
      );
    }

    if (baseRuntimeVersion !== storedVersion) {
      console.warn(
        `version mismatch detected: runtime is ${baseRuntimeVersion} (${runtimeCode}), local space is ${storedVersion} (${spaceCode})`
      );
      _space.setValue('appVersion', baseRuntimeVersion);
    }

    if (between(runtimeCode, 402, 404) && !hasRun(Migration.GCOrphanedStates)) {
      console.log('[space] 1 migration to run: gc orphaned states');
      const func = await import('./002-delete-orphaned-states');
      func.default(_space, spaceDocContent);
      ack(Migration.GCOrphanedStates);
    }

    if (
      between(runtimeCode, 404, 501) &&
      !hasRun(Migration.BackfillPlainText)
    ) {
      console.log('[space] 1 migration to run: backfill plaintext');
      callDerivedTablesListeners();
      ack(Migration.BackfillPlainText);
    }

    if (
      between(runtimeCode, 400, 599) &&
      !hasRun(Migration.MigProxyZoomValues)
    ) {
      console.log(
        '[space] 1 migration to run: default value for proxy and zoom'
      );
      if (_space.getValue('internalProxy') === '') {
        _space.delValue('internalProxy');
      }
      if (_space.getValue('globalZoom') < 50) {
        _space.delValue('globalZoom');
      }
      ack(Migration.MigProxyZoomValues);
    }

    if (between(runtimeCode, 400, 599) && !hasRun(Migration.RecalcOrders)) {
      console.log('[space] 1 migration to run: recalc orders');
      const projectionEngine = new ProjectionEngine(
        _space.getTable(SpaceTables.Collection) as CollectionTable,
        _space.getTable(SpaceTables.Annotations) as AnnotationTable,
        _space.getTable(SpaceTables.UserPreference) as UserPrefTable,
        _space.getTable(SpaceTables.ProjectedState) as ProjectionTable
      );
      _space.transaction(() => {
        projectionEngine.__backfillProjectedStates();
      });
      ack(Migration.RecalcOrders);
    }
  }
}

export const postInitMigrationService = new PostInitMigrationService();
