import {
  CollectionItemType,
  CollectionItemTypeValues
} from '@/domain/collection/collection';
import {
  CollectionItemSort,
  CollectionItemSortType
} from '@/domain/collection/collection-settings';
import { settingsService } from '@/domain/collection/collection-settings.service';
import collectionService from '@/domain/collection/collection.service';
import { ReactNode } from 'react';
import { Id } from 'tinybase/with-schemas';
import useFolderEffectiveSort from '../hooks/useFolderEffectiveSort';
import SortFilter from './SortFilter';

type SortFilterInlineListProps = {
  id: Id;
  sortEnabled?: boolean;
  searchEnabled?: boolean;
  searchText?: string;
  onSearch?: (val: string) => void;
} & {
  readonly children?: ReactNode;
};

const buildChoices = (type: CollectionItemTypeValues) => {
  const choices: CollectionItemSortType[] = ['createdAt', 'lastActivityAt'];
  if (type === CollectionItemType.document) {
    choices.push('previewText');
  } else {
    choices.push('title');
  }
  choices.push('order');
  return choices;
};

const SortFilterInlineList = ({
  id,
  sortEnabled = true,
  searchEnabled = false,
  searchText,
  onSearch,
  children
}: SortFilterInlineListProps) => {
  const type = collectionService.getItemType(id);
  const choices = buildChoices(type);
  const sort = useFolderEffectiveSort(id);

  return (
    <SortFilter
      toggleSearchAutoFocus={false}
      currentSort={sort}
      choices={choices}
      sortEnabled={sortEnabled}
      onSortChange={(sort?: CollectionItemSort) => {
        if (sort) {
          settingsService.setFolderSort(id, sort);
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
