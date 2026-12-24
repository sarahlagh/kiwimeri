import { useSearchQuery } from '@/app/context/RouteContext';
import { GET_UNKNOWN_ITEM_ROUTE } from '@/app/routes';
import { APPICONS } from '@/constants';
import { plt } from '@/core/infra/platform.service';
import { APPICONS_PER_TYPE } from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { NoOP } from '@/shared/utils';
import {
  InputCustomEvent,
  IonBadge,
  IonBreadcrumb,
  IonBreadcrumbs,
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList
} from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { searchService } from '../services/search.service';
import {
  DeepSearchOptions,
  DeepSearchResult,
  SearchOptions
} from '../services/types';

const DEEP_SEARCH_RESULTS_HIGHLIGHT_KEY = 'kiwimeri-deep-search-results';
const CONTENT_LABEL_ID_PREFIX = 'global-search-result-content-';
const TITLE_LABEL_ID_PREFIX = 'global-search-result-title-';

const searchOptions = {
  searchInTitle: true
};

type SearchResultProps = {
  searchResult: DeepSearchResult;
  searchOptions: DeepSearchOptions & SearchOptions;
};

function highlightResults(searchResults: DeepSearchResult[]) {
  if (plt.hasHighlightSupport()) {
    const createRange = (
      node: ChildNode,
      firstMatch: {
        startOffset: number;
        endOffset: number;
      }
    ) => {
      const range = new Range();
      range.setStart(node, firstMatch.startOffset);
      range.setEnd(node, firstMatch.endOffset);
      ranges.push(range);
    };
    const ranges: Range[] = [];
    for (const searchResult of searchResults) {
      if (searchResult.firstTitleMatch) {
        const el = document.getElementById(
          TITLE_LABEL_ID_PREFIX + searchResult.id
        );
        if (el && el.lastChild) {
          createRange(el.lastChild, searchResult.firstTitleMatch);
        }
      }
      if (searchResult.firstContentMatch) {
        const el = document.getElementById(
          CONTENT_LABEL_ID_PREFIX + searchResult.id
        );
        if (el && el.lastChild?.firstChild) {
          createRange(el.lastChild.firstChild, searchResult.firstContentMatch);
        }
      }
    }
    const highlight = new Highlight(...ranges);
    CSS.highlights.set(DEEP_SEARCH_RESULTS_HIGHLIGHT_KEY, highlight);
  }
}

const SearchResult = ({ searchResult }: SearchResultProps) => {
  const textBreadcrumb = searchResult.breadcrumb.map(id => ({
    id,
    title: collectionService.getItemTitle(id)
  }));
  textBreadcrumb.shift(); // remove the notebook
  return (
    <>
      <IonIcon
        slot="start"
        icon={APPICONS_PER_TYPE.get(searchResult.type)}
      ></IonIcon>
      <IonLabel id={CONTENT_LABEL_ID_PREFIX + searchResult.id}>
        <h3>
          <IonBreadcrumbs maxItems={3}>
            <IonBreadcrumb></IonBreadcrumb>
            {textBreadcrumb.map((bd, idx) => {
              // middle
              if (idx < textBreadcrumb.length - 1) {
                return <IonBreadcrumb key={bd.id}>{bd.title}</IonBreadcrumb>;
              }
              // end
              return (
                <IonBreadcrumb key={bd.id}>
                  <IonLabel id={TITLE_LABEL_ID_PREFIX + searchResult.id}>
                    {bd.title}
                  </IonLabel>
                </IonBreadcrumb>
              );
            })}
          </IonBreadcrumbs>
        </h3>
        <p>{searchResult.preview}</p>
      </IonLabel>
      <IonBadge slot="end">{searchResult.nbContentMatches}</IonBadge>
    </>
  );
};

const DeepSearch = ({ dismiss }: { dismiss: NoOP }) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const query = useSearchQuery();
  const [searchText, setSearchText] = useState<string>(query || '');
  const [searchResults, setSearchResults] = useState<DeepSearchResult[]>(
    searchService.deepSearch(query || '', searchOptions)
  );

  useEffect(() => {
    highlightResults(searchResults);
  }, [searchResults]);

  return (
    <IonContent>
      {/* input panel */}
      <IonList>
        <IonItem lines="none">
          <IonInput
            aria-label={t`Search input`}
            placeholder={t`Enter your search`}
            value={searchText}
            onIonChange={(e: InputCustomEvent) => {
              if (typeof e.detail.value === 'string') {
                setSearchText(e.detail.value || '');
                setSearchResults(
                  searchService.deepSearch(e.detail.value || '', searchOptions)
                );
              }
            }}
          >
            <IonIcon
              slot="start"
              icon={APPICONS.search}
              aria-hidden="true"
            ></IonIcon>
            <IonButton
              fill="clear"
              slot="end"
              aria-label="Show/hide"
              onClick={() => {
                setSearchText('');
                setSearchResults([]);
              }}
            >
              <IonIcon
                slot="icon-only"
                icon={APPICONS.resetAction}
                aria-hidden="true"
              ></IonIcon>
            </IonButton>
          </IonInput>
        </IonItem>
      </IonList>

      {/* result panel */}
      <IonList
        style={{
          maxHeight: 'calc(100% - 64px)',
          overflowY: 'auto',
          padding: '0 8px'
        }}
      >
        {searchResults.map(searchResult => (
          <IonItem
            lines="none"
            key={searchResult.id}
            button
            onClick={() => {
              navigate(
                GET_UNKNOWN_ITEM_ROUTE(
                  searchResult.id,
                  searchResult.type,
                  searchText
                )
              );
              dismiss();
            }}
          >
            <SearchResult
              searchResult={searchResult}
              searchOptions={searchOptions}
            />
          </IonItem>
        ))}
      </IonList>
    </IonContent>
  );
};

export default DeepSearch;
