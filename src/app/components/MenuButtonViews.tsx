import { APPICONS } from '@/constants';
import IconButton from '@/shared/buttons/IconButton';
import LazyComponent from '@/shared/modals/LazyComponent';
import { NoOP } from '@/shared/utils';
import { IonHeader, IonTitle, IonToolbar } from '@ionic/react';
import { MessageDescriptor } from '@lingui/core';
import { useLingui } from '@lingui/react/macro';
import { lazy, ReactNode, useState } from 'react';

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

const DeepSearch = lazy(() =>
  import('@/features/search').then(m => ({
    default: m.DeepSearch
  }))
);

const DevTools = lazy(() =>
  import('@/features/dev-tools').then(m => ({
    default: m.DevTools
  }))
);

export type ViewProps = {
  title: MessageDescriptor;
  dismiss: () => void;
  canMoveLeft: boolean;
  onMoveLeft: NoOP;
  canMoveRight: boolean;
  onMoveRight: NoOP;
};

function CloseableModal({
  title,
  dismiss: onDismiss,
  canMoveLeft,
  onMoveLeft,
  canMoveRight,
  onMoveRight,
  canBeDismissed = true,
  children
}: {
  canBeDismissed?: boolean;
  readonly children?: ReactNode;
} & ViewProps) {
  const { i18n, t } = useLingui();
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IconButton
            disabled={!canMoveLeft}
            slot={'start'}
            icon={APPICONS.left}
            onClick={onMoveLeft}
            aria-label={t`slide left`}
          />
          <IonTitle>{i18n._(title)}</IonTitle>
          <IconButton
            disabled={!canMoveRight}
            slot={'end'}
            icon={APPICONS.right}
            onClick={onMoveRight}
            aria-label={t`slide right`}
          />
          <IconButton
            disabled={!canBeDismissed}
            slot={'end'}
            icon={APPICONS.closeAction}
            onClick={onDismiss}
            aria-label={t`close`}
          />
        </IonToolbar>
      </IonHeader>
      {children}
    </>
  );
}

export function ViewSettings(props: ViewProps) {
  return (
    <CloseableModal {...props}>
      <LazyComponent>
        <Settings />
      </LazyComponent>
    </CloseableModal>
  );
}

export function ViewSync(props: ViewProps) {
  return (
    <CloseableModal {...props}>
      <LazyComponent>
        <SynchronizationSettings />
      </LazyComponent>
    </CloseableModal>
  );
}

export function ViewTimedWriting(props: ViewProps) {
  const [canBeDismissed, setCanBeDismissed] = useState(true);
  return (
    <CloseableModal
      {...props}
      canBeDismissed={canBeDismissed}
      canMoveLeft={canBeDismissed && props.canMoveLeft}
      canMoveRight={canBeDismissed && props.canMoveRight}
    >
      <LazyComponent>
        <WritingSession setCanBeDismissed={setCanBeDismissed} />
      </LazyComponent>
    </CloseableModal>
  );
}

export function ViewDeepSearch(props: ViewProps) {
  return (
    <CloseableModal {...props}>
      <LazyComponent>
        <DeepSearch dismiss={props.dismiss} />
      </LazyComponent>
    </CloseableModal>
  );
}

export function ViewDevTools(props: ViewProps) {
  return (
    <CloseableModal {...props}>
      <LazyComponent>
        <DevTools />
      </LazyComponent>
    </CloseableModal>
  );
}
