import { TableOf } from '@/core/db/types';
import { cellEquals } from '@/shared/utils';
import { Id, Ids, defaultSorter } from 'tinybase/with-schemas';
import { Sort } from './sort';

export function genericReorder(
  from: number,
  to: number,
  setOrder: (idx: number, order: number) => void
) {
  if (from < to) {
    for (let i = from + 1; i < to + 1; i++) {
      setOrder(i, i - 1);
    }
  } else {
    for (let i = to; i < from; i++) {
      setOrder(i, i + 1);
    }
  }
  setOrder(from, to);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getMergedRow(tables: TableOf<any>[], rowId: Id) {
  return tables
    .map(t => t[rowId])
    .reduce((previous, current) => ({ ...previous, ...current }));
}
// replaces tinybase store.getSortedRowIds during projection
export function getSortedRowIds<S extends string>(
  rowIds: Ids | Set<Id>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tables: TableOf<any>[],
  ...sorts: Sort<S>[]
) {
  return [...rowIds].sort((a, b) => {
    const rowA = getMergedRow(tables, a);
    const rowB = getMergedRow(tables, b);
    for (const sort of sorts) {
      if (cellEquals(rowA[sort.by], rowB[sort.by])) continue; // defaultSorter will return 1 even if cells are equals
      const res = defaultSorter(rowA[sort.by], rowB[sort.by]);
      return sort.descending ? res * -1 : res;
    }
    return 0;
  });
}
