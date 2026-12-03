import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { AnyObject, Id } from 'tinybase/with-schemas';
import {
  UserPreferenceRow,
  UserPreferenceValue
} from '../user-preferences/user-preferences';
import { isParent } from './collection';
import { CollectionItemSort, EffectiveSettings } from './collection-settings';
import { ProjectionEngine, UserPrefTable } from './projection-engine';

const settingsListeners: Id[] = [];

const UP = SpaceTables.UserPreference;
const C = SpaceTables.Collection;

function recalcAllEffectiveSettings(rowId: Id, newCell: AnyObject) {
  const userPrefs = space.getTable(UP) as UserPrefTable;
  userPrefs[rowId].value = newCell as UserPreferenceRow['value'];
  const projectionEngine = new ProjectionEngine(
    undefined,
    undefined,
    userPrefs
  );
  projectionEngine.__backfillProjectedStates();
}

function recalcEffectiveSettingsForRow(rowId: Id, oldSort: CollectionItemSort) {
  const projectionEngine = new ProjectionEngine();
  projectionEngine.__recalcSiblingsOrder(rowId, oldSort);
}

function addSettingsListener() {
  // problem: if effectiveSettings changed via listeners on default prefs, this one might not fire?
  settingsListeners.push(
    space.addCellListener(
      SpaceTables.ProjectedState,
      null,
      'effectiveSettings',
      (_store, tableId, rowId, cellId, newCell, oldCell) => {
        const type = space.getCell(C, rowId, 'type');
        if (!isParent({ type })) return;
        if (!newCell) return;
        const value = newCell as EffectiveSettings;
        const sortBy = value.sort.by;
        const oldSort = (oldCell as EffectiveSettings)?.sort;
        if (oldSort?.by === sortBy) {
          return;
        }
        console.log('[settings] (sort:by) changed', type, rowId, sortBy);
        if (sortBy === 'order') {
          recalcEffectiveSettingsForRow(rowId, oldSort);
        }
      },
      true
    )
  );
}

function addUserPrefDefaultSortListener() {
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
        recalcAllEffectiveSettings(rowId, newCell);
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
        recalcAllEffectiveSettings(rowId, newCell);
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
        recalcAllEffectiveSettings(rowId, newCell);
      },
      true
    )
  );
}

export function startCollectionSettingsListeners() {
  addSettingsListener();
  addUserPrefDefaultSortListener();
}

export function stopCollectionSettingsListeners() {
  settingsListeners.forEach(l => {
    space.delListener(l);
  });
  settingsListeners.length = 0;
}
