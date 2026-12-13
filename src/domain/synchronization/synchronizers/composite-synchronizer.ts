import { AnyData } from '@/core/db/types';
import { schedule } from '@/core/tasks/scheduler.service';
import { TaskNames } from '@/core/tasks/tasks-registry';
import { CloudStorageDriver } from '@/domain/synchronization/drivers/abstract.driver';
import { driverFactory } from '@/domain/synchronization/drivers/driver-factory';
import { ConnectedRemote } from '@/domain/synchronization/replica-state';
import { CloudStorageSynchronizer } from './abstract-synchronizer';
import { CollectionSynchronizer } from './collection-synchronizer';
import { StatsSynchronizer } from './stats-synchronizer';

// TODO warn user on stats errors
export class CompositeSynchronizer extends CloudStorageSynchronizer {
  protected collectionSynchronizer: CollectionSynchronizer;
  protected statsSynchronizer: StatsSynchronizer;
  protected driver: CloudStorageDriver;
  protected statsEnabled = true; // TODO configure

  constructor(protected remote: ConnectedRemote) {
    super();
    this.driver = driverFactory(remote.driver);
    this.collectionSynchronizer = new CollectionSynchronizer(
      remote,
      this.driver
    );
    this.statsSynchronizer = new StatsSynchronizer(remote, this.driver);
  }

  public configure(conf: AnyData, proxy?: string, useHttp?: boolean) {
    this.driver.configure(conf, proxy, useHttp);
  }

  public async connect(): Promise<{
    config?: AnyData | null;
    connected: boolean;
  }> {
    if (this.statsEnabled) {
      // sends a separate ping, needed to actually get the stats.json
      // could try to optimize by sending a single request with driver
      setTimeout(async () => await this.statsSynchronizer.connect());
    }
    return this.collectionSynchronizer.connect();
  }

  public async sync() {
    schedule.flushByName(TaskNames.FAST_WRITE);
    if (this.statsEnabled) {
      setTimeout(async () => await this.statsSynchronizer.sync());
    }
    return this.collectionSynchronizer.sync();
  }

  public async push(force = false) {
    schedule.flushByName(TaskNames.FAST_WRITE);
    if (this.statsEnabled && force) {
      setTimeout(async () => await this.statsSynchronizer.push(force));
    }
    return this.collectionSynchronizer.push(force);
  }

  public async pull(force = false) {
    schedule.flushByName(TaskNames.FAST_WRITE);
    if (this.statsEnabled && force) {
      setTimeout(async () => await this.statsSynchronizer.pull(force));
    }
    return this.collectionSynchronizer.pull(force);
  }

  public async destroy() {
    return this.driver.close();
  }
}
