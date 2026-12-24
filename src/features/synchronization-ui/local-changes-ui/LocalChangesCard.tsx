import { GET_UNKNOWN_ITEM_ROUTE } from '@/app/routes';
import { APPICONS } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { SpaceTables } from '@/core/db/store-constants';
import {
  APPICONS_PER_TYPE,
  CollectionItemType,
  CollectionItemTypeValues
} from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { annotsService } from '@/domain/collection/doc-annotations.service';
import { LocalChangeResult } from '@/domain/synchronization/local-changes';
import localChangesService from '@/domain/synchronization/local-changes.service';
import {
  UserPreferenceKey,
  userPreferenceDefinitions
} from '@/domain/user-preferences/user-preferences';
import DeleteButton from '@/shared/buttons/DeleteButton';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { dateToStr } from '@/shared/misc/date-utils';
import AreYouSureAlert from '@/shared/modals/AreYouSureAlert';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonText
} from '@ionic/react';
import { ph } from '@lingui/core/macro';
import { Trans, useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import MainSyncButton from '../components/MainSyncButton';
import useLatestUpdatedAt from '../hooks/useLatestUpdatedAt';
import usePrimaryLastRemoteChange from '../hooks/usePrimaryLastRemoteChange';
import './LocalChangesCard.scss';
import { closeLatestUpdateMetrics, initLatestUpdateMetrics } from './metrics';
import fetchLocalChangesQuery from './queries/fetchLocalChangesQuery';

function onRouteEnter() {
  fetchLocalChangesQuery.initQuery();
  initLatestUpdateMetrics();
}
function onRouteLeave() {
  fetchLocalChangesQuery.close();
  closeLatestUpdateMetrics();
}

const LocalChangesCard = () => {
  const { t, i18n } = useLingui();
  const navigate = useNavigate();
  const isWideEnough = useIsWideEnough();
  const localChanges = useQueryResults(fetchLocalChangesQuery);
  const lastLocalChange = useLatestUpdatedAt();
  const lastRemoteChange = usePrimaryLastRemoteChange();
  const weightLocal = lastRemoteChange >= lastLocalChange ? 'normal' : 'bold';
  const weightRemote = lastRemoteChange < lastLocalChange ? 'normal' : 'bold';

  const [activeAlert, setActiveAlert] = useState<{
    lc: LocalChangeResult;
  } | null>(null);

  useEffect(() => {
    onRouteEnter();
    return () => {
      onRouteLeave();
    };
  }, []);

  return (
    <IonCard>
      <IonCardHeader className="header-with-button-left">
        <IonCardTitle>
          <IonLabel>
            <Trans>
              Local Changes ({ph({ nbOfChanges: localChanges.length })})
            </Trans>
          </IonLabel>
          <MainSyncButton />
        </IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        <IonItem lines="none">
          <IonLabel slot="start" style={{ fontWeight: weightLocal }}>
            {lastLocalChange > 0 ? (
              <Trans>
                Local:&nbsp;{' '}
                {ph({
                  lastLocalChange: dateToStr('datetime', lastLocalChange)
                })}
              </Trans>
            ) : (
              <Trans>
                Local:&nbsp;
                <i>never</i>
              </Trans>
            )}
          </IonLabel>

          <IonLabel slot="end" style={{ fontWeight: weightRemote }}>
            {lastRemoteChange > 0 ? (
              <Trans>
                Remote:&nbsp;{' '}
                {ph({
                  lastRemoteChange: dateToStr('datetime', lastRemoteChange)
                })}
              </Trans>
            ) : (
              <Trans>
                Remote:&nbsp;
                <i>never</i>
              </Trans>
            )}
          </IonLabel>
        </IonItem>

        {localChanges.length > 0 && (
          <>
            <IonList style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {localChanges.map(lc => {
                let preview = '';
                let type: CollectionItemTypeValues =
                  CollectionItemType.document;
                let route: string | undefined = undefined;
                let itemExists = true;
                if (lc.on === SpaceTables.Collection) {
                  type = collectionService.getItemType(lc.itemId);
                  route = GET_UNKNOWN_ITEM_ROUTE(lc.itemId, type);
                  itemExists = collectionService.itemExists(lc.itemId);
                  preview = itemExists
                    ? collectionService.getDocumentPreview(lc.itemId)
                    : '';
                } else if (lc.on === SpaceTables.Annotations) {
                  const document = annotsService.getAnnotInfo(
                    lc.itemId
                  ).parentId;
                  type = CollectionItemType.document;
                  route = GET_UNKNOWN_ITEM_ROUTE(
                    document,
                    CollectionItemType.document
                  );
                  itemExists = annotsService.exists(lc.itemId);
                  preview = annotsService.getPreview(lc.itemId);
                }
                return (
                  <IonItemSliding key={lc.id}>
                    <IonItem
                      button
                      data-testid={`lc-key-${lc.id}`}
                      onClick={() => {
                        if (route) navigate(route);
                      }}
                    >
                      {!itemExists && (
                        <>
                          <IonIcon
                            slot="start"
                            color="warning"
                            icon={APPICONS.warning}
                          ></IonIcon>
                          {lc.on === SpaceTables.Collection && (
                            <IonText>
                              <Trans>deleted item</Trans>
                            </IonText>
                          )}
                          {lc.on === SpaceTables.Annotations && (
                            <IonText>
                              <Trans>deleted comment</Trans>
                            </IonText>
                          )}
                        </>
                      )}

                      {itemExists && lc.on === SpaceTables.Collection && (
                        <>
                          <IonIcon
                            slot="start"
                            icon={APPICONS_PER_TYPE.get(type)}
                          ></IonIcon>
                          <IonText>
                            <b>
                              {collectionService
                                .getItemTitle(lc.itemId)
                                .substring(0, 15)}
                            </b>
                            {isWideEnough && (
                              <>
                                <br />
                                <i>
                                  <sub>{preview}</sub>
                                </i>
                              </>
                            )}
                          </IonText>
                        </>
                      )}

                      {itemExists && lc.on === SpaceTables.Annotations && (
                        <>
                          <IonIcon
                            slot="start"
                            icon={APPICONS.annotation}
                          ></IonIcon>
                          <IonText>
                            {isWideEnough ? (
                              <i>{preview}</i>
                            ) : (
                              <i>{preview.substring(0, 15)}</i>
                            )}
                          </IonText>
                        </>
                      )}

                      {itemExists && lc.on === SpaceTables.UserPreference && (
                        <>
                          <IonIcon
                            slot="start"
                            icon={APPICONS.settingsPage}
                          ></IonIcon>
                          <IonText>
                            <i>
                              <Trans>Space setting modified: &nbsp;</Trans>
                              {i18n._(
                                userPreferenceDefinitions[
                                  lc.itemId as UserPreferenceKey
                                ].label
                              )}
                            </i>
                          </IonText>
                        </>
                      )}

                      {isWideEnough && (
                        <>
                          {/* TODO translate field */}
                          <IonText slot="end">{lc.field || ''}</IonText>
                          <IonText slot="end">
                            {dateToStr('datetime', lc.createdAt)}
                          </IonText>
                        </>
                      )}
                    </IonItem>
                    <IonItemOptions>
                      <IonItemOption
                        color="danger"
                        id={`lc-actions-${lc.id}`}
                        disabled={!localChangesService.canChangeBeReset(lc.id)}
                        onClick={() => setActiveAlert({ lc })}
                      >
                        <IonIcon
                          slot="icon-only"
                          icon={APPICONS.deleteAction}
                        ></IonIcon>
                      </IonItemOption>
                    </IonItemOptions>
                  </IonItemSliding>
                );
              })}
            </IonList>
            <IonItem lines="none">
              <DeleteButton
                color="danger"
                message={t`This will reset all values that can be reset.`}
                disabled={localChanges.every(
                  lc => !localChangesService.canChangeBeReset(lc.id)
                )}
                onConfirm={() => {
                  localChangesService.resetAll();
                }}
              >
                <Trans>Reset All</Trans>
              </DeleteButton>
            </IonItem>
            <AreYouSureAlert
              isOpen={!!activeAlert}
              message={t`This will reset this change`}
              onClose={confirmed => {
                if (activeAlert && confirmed) {
                  localChangesService.reset(activeAlert.lc.id);
                }
                setActiveAlert(null);
              }}
            />
          </>
        )}
      </IonCardContent>
    </IonCard>
  );
};
export default LocalChangesCard;
