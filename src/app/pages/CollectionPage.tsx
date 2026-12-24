import { useCurrentFolder, useRouteContext } from '@/app/context/RouteContext';
import { APPICONS } from '@/constants';
import { CollectionItemBrowserList } from '@/features/collection-browser';
import { DocumentEditorHandle } from '@/features/document-editor';
import useItemTitle from '@/shared/hooks/useItemTitle';
import { onTitleChangeFn } from '@/shared/misc/onTitleChangeFn';
import LazyComponent from '@/shared/modals/LazyComponent';
import { IonButton, IonIcon } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { lazy, useRef, useState } from 'react';
import _PageTemplate from './_PageTemplate';

const DocumentEditor = lazy(() =>
  import('@/features/document-editor').then(m => ({
    default: m.DocumentEditor
  }))
);

const CollectionPage = () => {
  const { t } = useLingui();
  const editorRef = useRef<DocumentEditorHandle | null>(null);
  const routeCtx = useRouteContext();
  const folderId = useCurrentFolder()!;
  const docId = routeCtx.document || folderId;

  const [showDocumentActions, setShowDocumentActions] = useState(false);

  const title = useItemTitle(docId);
  const onTitleChange = onTitleChangeFn(docId);

  if (!routeCtx.document) {
    return (
      <_PageTemplate title={title}>
        <CollectionItemBrowserList parentId={folderId} />
      </_PageTemplate>
    );
  }
  return (
    <_PageTemplate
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
      <LazyComponent>
        <DocumentEditor
          ref={editorRef}
          docId={docId}
          showActions={showDocumentActions}
          setShowActions={setShowDocumentActions}
        />
      </LazyComponent>
    </_PageTemplate>
  );
};

export default CollectionPage;
