import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { AnyObject, Id } from 'tinybase/with-schemas';
import {
  UserPreferenceRow,
  UserPreferenceValue
} from '../user-preferences/user-preferences';
import { ProjectionEngine, UserPrefTable } from './projection-engine';

const settingsListeners: Id[] = [];

const UP = SpaceTables.UserPreference;

function addUserPrefDefaultSortListener() {
  // TODO optimize, only recalc those with inheritedFrom === 'root'
  function recalcProjectedStates(rowId: Id, newCell: AnyObject) {
    const userPrefs = space.getTable(UP) as UserPrefTable;
    userPrefs[rowId].value = newCell as UserPreferenceRow['value'];
    const projectionEngine = new ProjectionEngine(
      undefined,
      undefined,
      userPrefs
    );
    projectionEngine.__backfillProjectedStates();
  }

  settingsListeners.push(
    space.addCellListener(
      SpaceTables.UserPreference,
      'defaultSortBy',
      'value',
      (_store, tableId, rowId, cellId, newCell, oldCell) => {
        if (!newCell) return; // TODO remove if support pref reset
        const value = newCell as UserPreferenceRow['value'];
        const sortBy = value._v as UserPreferenceValue<'defaultSortBy'>;
        if (oldCell && (oldCell as UserPreferenceRow['value'])._v === sortBy) {
          return;
        }
        console.log('space defaultSortBy changed', rowId, sortBy);
        recalcProjectedStates(rowId, newCell);
      },
      true
    )
  );
  settingsListeners.push(
    space.addCellListener(
      SpaceTables.UserPreference,
      'defaultSortDesc',
      'value',
      (_store, tableId, rowId, cellId, newCell, oldCell) => {
        if (!newCell) return; // TODO remove if support pref reset
        const value = newCell as UserPreferenceRow['value'];
        const sortDesc = value._v as UserPreferenceValue<'defaultSortDesc'>;
        if (
          oldCell &&
          (oldCell as UserPreferenceRow['value'])._v === sortDesc
        ) {
          return;
        }
        console.log('space defaultSortDesc changed', rowId, sortDesc);
        recalcProjectedStates(rowId, newCell);
      },
      true
    )
  );
  settingsListeners.push(
    space.addCellListener(
      SpaceTables.UserPreference,
      'statsEnabled',
      'value',
      (_store, tableId, rowId, cellId, newCell, oldCell) => {
        if (!newCell) return; // TODO remove if support pref reset
        const value = newCell as UserPreferenceRow['value'];
        const statsEnabled = value._v as UserPreferenceValue<'statsEnabled'>;
        if (
          oldCell &&
          (oldCell as UserPreferenceRow['value'])._v === statsEnabled
        ) {
          return;
        }
        console.log('space statsEnabled changed', rowId, statsEnabled);
        recalcProjectedStates(rowId, newCell);
      },
      true
    )
  );
}

export function startCollectionSettingsListeners() {
  addUserPrefDefaultSortListener();
}

export function stopCollectionSettingsListeners() {
  settingsListeners.forEach(l => {
    space.delListener(l);
  });
  settingsListeners.length = 0;
}
