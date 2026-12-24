import { GET_UNKNOWN_ITEM_ROUTE } from '@/app/routes';
import { APPICONS } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { SpaceTables } from '@/core/db/store-constants';
import {
  AppNotificationLevel,
  AppNotificationResult,
  getNotificationColor
} from '@/core/notifications/notifications';
import { notifsSvc } from '@/core/notifications/notifications.service';
import { CollectionItemType } from '@/domain/collection/collection';
import { annotsService } from '@/domain/collection/doc-annotations.service';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { dateToStr } from '@/shared/misc/date-utils';
import CloseableModal from '@/shared/modals/CloseableModal';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import { NoOP } from '@/shared/utils';
import {
  IonAlert,
  IonButton,
  IonButtons,
  IonContent,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList
} from '@ionic/react';
import { msg, ph } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { useNavigate } from 'react-router';

export function getNotificationIcon(level: AppNotificationLevel) {
  switch (level) {
    case 'error':
      return APPICONS.warning;
    case 'warning':
      return APPICONS.warning;
    case 'info':
      return APPICONS.info;
  }
}

function canOpenDocument(notif?: AppNotificationResult) {
  return (
    notif &&
    notif.context &&
    notif.context.rowId &&
    (notif.context.on === SpaceTables.Collection ||
      notif.context.on === SpaceTables.Annotations)
  );
}

export type NotificationsProps = { dismiss: NoOP };

const Notifications = ({ dismiss }: NotificationsProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const isWideEnough = useIsWideEnough();
  const notifications = useQueryResults(
    fetchNotificationsQuery,
    'createdAt',
    true
  );
  const neverLabel = t`never`;
  const noneLabel = t`none`;
  const [activeAlert, setActiveAlert] = useState<{
    notif: AppNotificationResult;
  } | null>(null);

  return (
    <CloseableModal title={msg`Notifications`} dismiss={dismiss}>
      <IonContent>
        <IonList>
          {notifications.map(notif => (
            <IonItemSliding key={notif.id} data-testid={`notif-${notif.id}`}>
              <IonItem
                color={
                  notif.ackAt === undefined
                    ? getNotificationColor(notif.level)
                    : undefined
                }
              >
                <IonIcon
                  slot="start"
                  icon={getNotificationIcon(notif.level)}
                ></IonIcon>
                {notif.message}
                {isWideEnough && (
                  <IonLabel slot="end">
                    {dateToStr('relative', notif.createdAt)}
                  </IonLabel>
                )}
                <IonButtons slot="end">
                  <IonButton
                    id={`info_${notif.id}`}
                    aria-label={t`Show details`}
                    onClick={() => setActiveAlert({ notif })}
                  >
                    <IonIcon icon={APPICONS.info} />
                  </IonButton>
                </IonButtons>
              </IonItem>
              <IonItemOptions side="end">
                <IonItemOption>
                  <IonButtons>
                    {notif.ackAt === undefined && (
                      <IonButton
                        aria-label={t`Mark read`}
                        onClick={() => {
                          notifsSvc.ack(notif.id);
                        }}
                      >
                        <IonIcon icon={APPICONS.checkAction} />
                      </IonButton>
                    )}
                    {notif.ackAt !== undefined && (
                      <IonButton
                        aria-label={t`Mark unread`}
                        onClick={() => {
                          notifsSvc.unAck(notif.id);
                        }}
                      >
                        <IonIcon icon={APPICONS.uncheckAction} />
                      </IonButton>
                    )}
                  </IonButtons>
                </IonItemOption>
              </IonItemOptions>
            </IonItemSliding>
          ))}
        </IonList>
        {activeAlert !== null && (
          <IonAlert
            isOpen={true}
            header={activeAlert?.notif.message || ''}
            message={t`Acknowledged at: ${ph({ ackAt: activeAlert?.notif.ackAt !== undefined ? dateToStr('datetime', activeAlert?.notif.ackAt) : neverLabel })} </br> Context: ${ph({ contextStr: activeAlert?.notif.context ? JSON.stringify(activeAlert.notif.context) : noneLabel })}`}
            onDidDismiss={() => setActiveAlert(null)}
            buttons={[
              ...(canOpenDocument(activeAlert?.notif)
                ? [
                    {
                      text: t`Open document`,
                      handler: function () {
                        const rowId = activeAlert!.notif.context!.rowId!;
                        const on = activeAlert!.notif.context!.on!;
                        if (on === SpaceTables.Collection) {
                          navigate(
                            GET_UNKNOWN_ITEM_ROUTE(
                              rowId,
                              CollectionItemType.document
                            )
                          );
                        } else {
                          const document =
                            annotsService.getAnnotInfo(rowId).parentId;
                          navigate(
                            GET_UNKNOWN_ITEM_ROUTE(
                              document,
                              CollectionItemType.document
                            )
                          );
                        }
                      }
                    }
                  ]
                : []),
              {
                text: t`close`
              }
            ]}
          />
        )}
      </IonContent>
    </CloseableModal>
  );
};
export default Notifications;
