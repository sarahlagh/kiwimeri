import { APPICONS } from '@/constants';
import { SpaceTables } from '@/core/db/store-constants';
import { annotsService } from '@/domain/collection/doc-annotations.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import DebugFastWriteButton from '@/shared/buttons/DebugFastWriteButton';
import { dateToStr } from '@/shared/misc/date-utils';
import AreYouSureAlert from '@/shared/modals/AreYouSureAlert';
import { IonButton, IonButtons, IonIcon } from '@ionic/react';
import { ph } from '@lingui/core/macro';
import { Trans, useLingui } from '@lingui/react/macro';
import { useState } from 'react';

type NoteActionsProps = { docId: string; noteId: string };

const NoteActions = ({ docId, noteId }: NoteActionsProps) => {
  const { t } = useLingui();
  const [isOpen, setIsOpen] = useState(false);
  const [expand, setExpand] = useState(false);
  const [showCreatedAt, setShowCreatedAt] = useState(true);
  const { createdAt, updatedAt } = annotsService.getAnnotInfo(noteId);
  return (
    <>
      {expand && (
        <div className="note-info">
          {showCreatedAt && (
            <p>
              <Trans>
                Created at:{' '}
                {ph({ relativeCreatedAt: dateToStr('relative', createdAt) })}
              </Trans>{' '}
            </p>
          )}
          {!showCreatedAt && (
            <p>
              <Trans>
                Updated at:{' '}
                {ph({ relativeUpdatedAt: dateToStr('relative', updatedAt) })}
              </Trans>
            </p>
          )}
        </div>
      )}
      <div className={'note-actions'}>
        <IonButtons>
          <IonButton
            aria-label={t`Toggle actions`}
            onClick={() => setExpand(!expand)}
          >
            <IonIcon icon={APPICONS.itemActions}></IonIcon>
          </IonButton>
          {expand && (
            <>
              <IonButton
                aria-label={t`Delete note`}
                onClick={() => setIsOpen(true)}
              >
                <IonIcon icon={APPICONS.deleteAction}></IonIcon>
              </IonButton>
              <AreYouSureAlert
                isOpen={isOpen}
                onClose={confirmed => {
                  if (confirmed) {
                    annotsService.delete(noteId);
                    resumeService.setLastSelectedNote(docId, null);
                  }
                  setIsOpen(false);
                }}
              />
              <IonButton
                aria-label={t`Switch info`}
                onClick={() => {
                  setShowCreatedAt(!showCreatedAt);
                }}
              >
                <IonIcon icon={APPICONS.info}></IonIcon>
              </IonButton>
              {deviceSettings.isFastWriteEnabled() &&
                deviceSettings.isFastWriteWatchMode() && (
                  <DebugFastWriteButton
                    on={SpaceTables.Annotations}
                    id={noteId}
                  />
                )}
            </>
          )}
        </IonButtons>
      </div>
    </>
  );
};

export default NoteActions;
