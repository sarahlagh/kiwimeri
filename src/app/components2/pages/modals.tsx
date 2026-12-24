import { APPICONS } from '@/constants';
import IconButton from '@/shared/buttons/IconButton';
import Loading from '@/shared/components/Loading';
import { IonHeader, IonTitle, IonToolbar } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { lazy, ReactNode, Suspense, useState } from 'react';

const Settings = lazy(() =>
  import('@/features/settings-ui').then(m => ({ default: m.Settings }))
);

const SynchronizationSettings = lazy(() =>
  import('@/features/synchronization-ui').then(m => ({
    default: m.SynchronizationSettings
  }))
);

const WritingSession = lazy(() =>
  import('@/features/timed-writing').then(m => ({
    default: m.WritingSession
  }))
);

const DevTools = lazy(() =>
  import('@/features/dev-tools').then(m => ({
    default: m.DevTools
  }))
);

function CloseableModal({
  title,
  onDismiss,
  canBeDismissed = true,
  children
}: {
  title: string;
  canBeDismissed?: boolean;
  onDismiss: () => void;
  readonly children?: ReactNode;
}) {
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{title}</IonTitle>
          <IconButton
            disabled={!canBeDismissed}
            slot={'end'}
            icon={APPICONS.closeAction}
            onClick={onDismiss}
          />
        </IonToolbar>
      </IonHeader>
      {children}
    </>
  );
}

export function ViewSettings({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useLingui();
  return (
    <CloseableModal title={t`Settings`} onDismiss={onDismiss}>
      <Suspense fallback={<Loading top="50%" />}>
        <Settings />
      </Suspense>
    </CloseableModal>
  );
}

export function ViewSync({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useLingui();
  return (
    <CloseableModal title={t`Synchronization & Backup`} onDismiss={onDismiss}>
      <Suspense fallback={<Loading top="50%" />}>
        <SynchronizationSettings />
      </Suspense>
    </CloseableModal>
  );
}

export function ViewTimedWriting({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useLingui();
  const [canBeDismissed, setCanBeDismissed] = useState(true);
  return (
    <CloseableModal
      title={t`Timed Writing Session`}
      onDismiss={onDismiss}
      canBeDismissed={canBeDismissed}
    >
      <Suspense fallback={<Loading top="50%" />}>
        <WritingSession setCanBeDismissed={setCanBeDismissed} />
      </Suspense>
    </CloseableModal>
  );
}

export function ViewDevTools({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useLingui();
  return (
    <CloseableModal title={t`Dev Tools`} onDismiss={onDismiss}>
      <Suspense fallback={<Loading top="50%" />}>
        <DevTools />
      </Suspense>
    </CloseableModal>
  );
}
