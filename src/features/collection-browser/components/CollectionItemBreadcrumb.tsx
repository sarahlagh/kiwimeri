import { APPICONS, ROOT_COLLECTION } from '@/constants';
import collectionService from '@/domain/collection/collection.service';
import IconButton from '@/shared/buttons/IconButton';
import {
  IonBreadcrumb,
  IonBreadcrumbs,
  IonButton,
  IonButtons,
  IonIcon
} from '@ionic/react';
import { ReactNode, useMemo, useState } from 'react';

type CollectionItemBreadcrumbProps = {
  folderId: string;
  onGoBack?: () => void;
  canGoBack?: boolean;
  onGoForward?: () => void;
  canGoForward?: boolean;
  onClick?: (item: string) => void;
  minBreadcrumb?: number;
  showRoot?: boolean;
} & {
  readonly left?: ReactNode;
};

const CollectionItemBreadcrumb = ({
  folderId,
  onGoBack,
  canGoBack,
  onGoForward,
  canGoForward,
  onClick,
  minBreadcrumb = 2,
  showRoot = false,
  left
}: CollectionItemBreadcrumbProps) => {
  // TODO if rename folder, component not rerendered
  const [maxBreadcrumbs, setMaxBreadcrumbs] = useState<number | undefined>(4);

  const breadcrumb = useMemo(
    () =>
      collectionService
        .getBreadcrumb(folderId)
        .filter(id => collectionService.itemExists(id)),
    [folderId]
  );

  if (breadcrumb.length < minBreadcrumb) {
    return <></>;
  }

  return (
    <>
      {onGoBack && (
        <IconButton
          disabled={!canGoBack}
          icon={APPICONS.left}
          onClick={onGoBack}
        />
      )}
      <IonBreadcrumbs
        style={{
          margin: '0',
          marginLeft: onGoBack ? '0' : '18px',
          marginRight: onGoForward && canGoForward ? '0' : '18px',
          overflowX: 'auto',
          flexWrap: 'nowrap',
          padding: '0'
        }}
        maxItems={maxBreadcrumbs}
        itemsBeforeCollapse={1}
        itemsAfterCollapse={2}
        onIonCollapsedClick={e => {
          e.stopImmediatePropagation();
          setMaxBreadcrumbs(undefined);
        }}
      >
        {showRoot && (
          <IonBreadcrumb>
            <IconButton
              icon={APPICONS.library}
              onClick={() => {
                if (onClick) onClick(ROOT_COLLECTION);
              }}
            />
          </IonBreadcrumb>
        )}
        {breadcrumb.map((itemId, idx) => (
          <IonBreadcrumb key={itemId}>
            <IonButton
              fill="clear"
              color={itemId === folderId ? 'dark' : 'medium'}
              onClick={() => {
                if (onClick) onClick(itemId);
              }}
            >
              {!showRoot && idx === 0 ? (
                <IonIcon icon={APPICONS.home} />
              ) : (
                <>{collectionService.getItemTitle(itemId)}</>
              )}
            </IonButton>
          </IonBreadcrumb>
        ))}
      </IonBreadcrumbs>
      <IonButtons style={{ marginLeft: 'auto' }}>
        {onGoForward && canGoForward && (
          <IconButton icon={APPICONS.right} onClick={onGoForward} />
        )}

        {left}
      </IonButtons>
    </>
  );
};

export default CollectionItemBreadcrumb;
