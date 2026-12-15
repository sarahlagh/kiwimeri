import { appConfig } from '@/config';
import { space } from '@/core/db/store';
import { SpaceValueType } from '@/core/db/store-schema';
import { plt } from '@/core/infra/platform.service';
import { DeviceSetting, isDeviceSetting, Theme } from './device-settings';

class DeviceSettingService {
  public get<S extends DeviceSetting>(setting: S): SpaceValueType<S> {
    return space.getValue(setting);
  }

  public set<S extends DeviceSetting>(setting: S, value: SpaceValueType<S>) {
    space.setValue(setting, value!);
  }

  public clear<S extends DeviceSetting>(setting: S) {
    space.delValue(setting);
  }

  public setTheme(theme: Theme) {
    space.setValue('theme', theme);
  }

  public getInternalProxy() {
    return space.getValue('internalProxy') || appConfig.INTERNAL_HTTP_PROXY;
  }

  public isSyncEnabled() {
    return !plt.isWeb() || deviceSettings.getInternalProxy()?.length || 0 > 0;
  }

  public isFastWriteEnabled() {
    return space.getValue('enableFastWrite');
  }

  public isFastWriteWatchMode() {
    return space.getValue('fastWriteMode') === 'watch';
  }

  public getAll() {
    const values = space.getValues() as { [k: string]: unknown };
    Object.keys(values).forEach(key => {
      if (!isDeviceSetting(key)) {
        delete values[key];
      }
    });
    return values;
  }
}

export const deviceSettings = new DeviceSettingService();
