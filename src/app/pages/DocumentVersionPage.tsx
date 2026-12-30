import { useRouteContext } from '@/app/context/RouteContext';
import { GET_DOCUMENT_ROUTE, VERSION_ROUTE } from '@/app/routes';
import { APPICONS } from '@/constants';
import { historyService } from '@/domain/history/history.service';
import { useItemTitle } from '@/features/collection-shared';
import LazyComponent from '@/shared/modals/LazyComponent';
import { IonButton, IonIcon } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { lazy, useState } from 'react';
import { Navigate } from 'react-router';
import NotFoundPage from './NotFoundPage';
import _PageTemplate from './_PageTemplate';

const DocumentVersionViewer = lazy(() =>
  import('@/features/collection-history-ui').then(m => ({
    default: m.DocumentVersionViewer
  }))
);

const DocumentVersionPage = () => {
  const { t } = useLingui();
  const routeCtx = useRouteContext();
  const [showDocumentActions, setShowDocumentActions] = useState(false);
  const docId = routeCtx.document;
  const parentFolder = routeCtx.folder!;
  const docVersion = routeCtx.docVersion;

  const title = useItemTitle(docId || '');

  if (routeCtx.route !== VERSION_ROUTE && docId) {
    // TODO shouldn't be needed - check why
    return <Navigate to={GET_DOCUMENT_ROUTE(parentFolder, docId)} />;
  }
  if (!docId || !docVersion || !historyService.versionExists(docVersion)) {
    return <NotFoundPage />;
  }
  return (
    <_PageTemplate
      title={title}
      headerColor={'tertiary'}
      headerEnd={
        <IonButton
          aria-label={t`show actions`}
          onClick={() => {
            setShowDocumentActions(!showDocumentActions);
          }}
        >
          <IonIcon icon={APPICONS.itemActions}></IonIcon>
        </IonButton>
      }
    >
      <LazyComponent>
        <DocumentVersionViewer
          docId={docId}
          docVersion={docVersion}
          showActions={showDocumentActions}
          setShowActions={setShowDocumentActions}
          folder={parentFolder}
        />
      </LazyComponent>
    </_PageTemplate>
  );
};

export default DocumentVersionPage;
