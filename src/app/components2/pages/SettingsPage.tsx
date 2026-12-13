import { IonContent } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { lazy, Suspense } from 'react';
import PageTemplate from '../PageTemplate';

const Settings = lazy(() =>
  import('@/features/settings-ui').then(m => ({
    default: m.Settings
  }))
);

const SettingsPage = () => {
  const { t } = useLingui();
  return (
    <PageTemplate title={t`Settings`}>
      <IonContent>
        <Suspense>
          <Settings />
        </Suspense>
      </IonContent>
    </PageTemplate>
  );
};

export default SettingsPage;
