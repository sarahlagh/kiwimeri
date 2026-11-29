import { NoSchemaStore } from './migrate';

enum _SpaceTables {
  Collection = 'collection',
  ProjectedState = 'collection_projected_state',
  UserPreference = 'user_preference'
}

const C = _SpaceTables.Collection;
const P = _SpaceTables.ProjectedState;
const UP = _SpaceTables.UserPreference;

export default function Migration(_space: NoSchemaStore) {
  const collection = _space.getTable(C);
  const projected = _space.getTable(P);

  _space.transaction(() => {
    _space.getRowIds(P).forEach(rowId => {
      if (!collection[rowId]) {
        _space.delRow(P, rowId);
        return;
      }
      // backfill lastActivityAt
      if (
        collection[rowId].updatedAt &&
        projected[rowId].lastActivityAt === undefined
      ) {
        _space.setCell(P, rowId, 'lastActivityAt', collection[rowId].updatedAt);
      }

      // update sort values
      if (collection[rowId].settings) {
        const settings = collection[rowId].settings as {
          sort?: { by: string; descending: boolean };
        };
        if (settings.sort?.by === 'updatedAt') {
          settings.sort!.by = 'lastActivityAt';
          _space.setCell(C, rowId, 'settings', settings);
        }
      }

      // set nearestNotebookId
      if (
        projected[rowId].shortPath &&
        projected[rowId].nearestNotebookId === undefined
      ) {
        _space.setCell(
          P,
          rowId,
          'nearestNotebookId',
          (projected[rowId].shortPath as string[])[0]
        );
      }
    });

    // update defaultSortBy - KO since 001-refacto-migration!
    const defaultSortBy = _space.getCell(UP, 'defaultSortBy', 'value') as {
      _v: string;
    };
    if (defaultSortBy?._v === 'updated' || defaultSortBy?._v === 'updatedAt') {
      _space.setCell(UP, 'defaultSortBy', 'value', { _v: 'lastActivityAt' });
    }
    if (defaultSortBy?._v === 'created') {
      _space.setCell(UP, 'defaultSortBy', 'value', { _v: 'createdAt' });
    }
  });
}
