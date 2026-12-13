import Loading from '@/shared/components/Loading';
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
      <Suspense fallback={<Loading top="50%" />}>
        <Settings />
      </Suspense>
    </PageTemplate>
  );
};

export default SettingsPage;
