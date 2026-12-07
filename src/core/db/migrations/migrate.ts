import { appConfig } from '@/config';
import { plt } from '@/core/infra/platform.service';
import { NoSchemas, Store } from 'tinybase/with-schemas';
import {
  between,
  getHasRun,
  getVersionCode,
  setRanNow
} from './migration-utils';
import { MigrationIds as Migration } from './migrations';

export type NoSchemaStore = Store<NoSchemas>;

export async function migrate(
  _store: NoSchemaStore,
  _space: NoSchemaStore,
  _spaceDocContent: NoSchemaStore,
  _spaceArchive: NoSchemaStore
) {
  const storedVersion = _space.getValue('appVersion')?.toString() || '0.2.6';
  const runtimeVersion = appConfig.KIWIMERI_VERSION;
  const baseRuntimeVersion = runtimeVersion.split('~')[0];
  const runtimeCode = getVersionCode(baseRuntimeVersion);
  const profile = plt.getCurrentProfile();

  function hasRun(migrationId: Migration) {
    return getHasRun(_store, profile, migrationId);
  }

  function ack(migrationId: Migration) {
    setRanNow(_store, profile, migrationId, storedVersion, runtimeVersion);
  }

  if (between(runtimeCode, 308, 401) && !hasRun(Migration.GCPostPageRemoval)) {
    console.log(
      '[migration] 1 space migration to run: versions gc post page removal'
    );
    const func = await import('./000-gc-page-versions');
    func.default(_space);
    ack(Migration.GCPostPageRemoval);
  }

  if (between(runtimeCode, 400, 599) && !hasRun(Migration.All050Upgrades)) {
    console.log(
      '[migration] 1 space migration to run: post-refacto 0.5.0 migrations'
    );
    const func1 = await import('./001-all-050-migrations');
    func1.default(_store, _space, _spaceDocContent, _spaceArchive);
    ack(Migration.All050Upgrades);
  }
}
