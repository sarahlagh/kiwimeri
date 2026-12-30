import { useCurrentFolder, useRouteContext } from '@/app/context/RouteContext';
import { APPICONS } from '@/constants';
import {
  CollectionItemBrowserList,
  ListWithBrowserBreadcrumb
} from '@/features/collection-browser';
import { onTitleChangeFn, useItemTitle } from '@/features/collection-shared';
import { DocumentEditorHandle } from '@/features/document-editor';
import { useHasLocalConflicts } from '@/features/synchronization-ui';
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
  const titleItemId = routeCtx.document || folderId;
  const hasConflicts = useHasLocalConflicts();

  const [showDocumentActions, setShowDocumentActions] = useState(false);

  const itemTitle = useItemTitle(titleItemId);
  const onTitleChange = onTitleChangeFn(titleItemId);

  const title = hasConflicts ? t`Conflicts` : itemTitle;

  if (!routeCtx.document) {
    return (
      <_PageTemplate title={title}>
        <ListWithBrowserBreadcrumb
          folderId={folderId}
          documentId={routeCtx.document}
          showRoot={false}
          showTopLabel={hasConflicts ? false : true}
        >
          <CollectionItemBrowserList parentId={folderId} />
        </ListWithBrowserBreadcrumb>
      </_PageTemplate>
    );
  }
  return (
    <_PageTemplate
      title={itemTitle}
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
          docId={titleItemId}
          showActions={showDocumentActions}
          setShowActions={setShowDocumentActions}
        />
      </LazyComponent>
    </_PageTemplate>
  );
};

export default CollectionPage;
