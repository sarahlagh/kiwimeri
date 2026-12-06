import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import {
  UserPreference,
  UserPreferenceKey,
  UserPreferenceValue,
  userPreferenceDefinitions
} from './user-preferences';

const UP = SpaceTables.UserPreference;

class UserPreferenceService {
  public get<P extends UserPreferenceKey>(pref: P): UserPreferenceValue<P> {
    const value = space.getCell(UP, pref, 'value');
    if (value === undefined) {
      return userPreferenceDefinitions[pref].default as UserPreferenceValue<P>;
    }
    return value._v as UserPreferenceValue<P>;
  }

  public getDefault<P extends UserPreferenceKey>(
    pref: P
  ): UserPreferenceValue<P> {
    return userPreferenceDefinitions[pref].default as UserPreferenceValue<P>;
  }

  public set<P extends UserPreferenceKey>(
    prefKey: P,
    value: UserPreferenceValue<P> | null,
    updatedAt = Date.now()
  ) {
    let finalValue;
    if (value === null) {
      finalValue = userPreferenceDefinitions[prefKey].default;
    } else {
      finalValue = value;
    }
    space.setPartialRow(UP, prefKey, {
      value: { _v: finalValue },
      updatedAt
    });
  }

  public setArray(
    prefs: {
      key: UserPreferenceKey;
      value: string | number | boolean | null;
    }[]
  ) {
    space.transaction(() => {
      prefs.forEach(p => this.set(p.key, p.value));
    });
  }

  public del<P extends UserPreferenceKey>(pref: P) {
    space.delRow(UP, pref);
  }

  public save(prefs: UserPreference[]) {
    space.transaction(() => {
      prefs.forEach(pref =>
        userPrefs.set(pref.id, pref.value._v, pref.updatedAt)
      );
    });
  }
}

export const userPrefs = new UserPreferenceService();
