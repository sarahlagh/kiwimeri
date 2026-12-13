import { useRouteContext } from '@/app/context/RouteContext';
import { APPICONS, APPMSG } from '@/constants';
import { useCurrentNotebook } from '@/features/collection-notebooks-ui';
import { DocumentEditorHandle } from '@/features/document-editor';
import Loading from '@/shared/components/Loading';
import useItemTitle from '@/shared/hooks/useItemTitle';
import { onTitleChangeFn } from '@/shared/misc/onTitleChangeFn';
import { IonButton, IonContent, IonIcon, IonNote } from '@ionic/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { lazy, Suspense, useRef, useState } from 'react';
import PageTemplate from '../PageTemplate';

const DocumentEditor = lazy(() =>
  import('@/features/document-editor').then(m => ({
    default: m.DocumentEditor
  }))
);

const CollectionPage = () => {
  const { t, i18n } = useLingui();
  const editorRef = useRef<DocumentEditorHandle | null>(null);
  const routeCtx = useRouteContext();
  const notebook = useCurrentNotebook();
  const docId = routeCtx.document || notebook;

  const [showDocumentActions, setShowDocumentActions] = useState(false);

  const title = useItemTitle(docId);
  const onTitleChange = onTitleChangeFn(docId);

  if (!routeCtx.document) {
    return (
      <PageTemplate title={i18n._(APPMSG.homeTitle)}>
        <IonContent className="content-v-center">
          <IonNote>
            <Trans>No document selected</Trans>
          </IonNote>
        </IonContent>
      </PageTemplate>
    );
  }
  return (
    <PageTemplate
      title={title}
      titleEditable={true}
      onTitleEdited={onTitleChange}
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
      <Suspense fallback={<Loading top="50%" />}>
        <DocumentEditor
          ref={editorRef}
          docId={docId}
          showActions={showDocumentActions}
          setShowActions={setShowDocumentActions}
        />
      </Suspense>
    </PageTemplate>
  );
};

export default CollectionPage;
