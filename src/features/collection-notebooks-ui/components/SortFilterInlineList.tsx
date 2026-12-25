import {
  CollectionItemSort,
  CollectionItemSortType
} from '@/domain/collection/collection-settings';
import { settingsService } from '@/domain/collection/collection-settings.service';
import { SortFilter } from '@/features/search';
import useSpaceDefaultSettings from '@/shared/hooks/useSpaceDefaultSettings';
import { ReactNode } from 'react';

type SortFilterInlineListProps = {
  sortEnabled?: boolean;
  searchEnabled?: boolean;
  searchText?: string;
  onSearch?: (val: string) => void;
} & {
  readonly children?: ReactNode;
};

const choices: CollectionItemSortType[] = [
  'createdAt',
  'lastActivityAt',
  'title',
  'order'
];

const SortFilterInlineList = ({
  sortEnabled = true,
  searchEnabled = false,
  searchText,
  onSearch,
  children
}: SortFilterInlineListProps) => {
  const sort = useSpaceDefaultSettings().sort;

  return (
    <SortFilter
      toggleSearchAutoFocus={false}
      currentSort={sort}
      choices={choices}
      sortEnabled={sortEnabled}
      onSortChange={(sort?: CollectionItemSort) => {
        if (sort) {
          settingsService.setSpaceDefaultSort(sort);
        }
      }}
      searchEnabled={searchEnabled}
      searchText={searchText}
      onSearch={onSearch}
    >
      {children}
    </SortFilter>
  );
};
export default SortFilterInlineList;
