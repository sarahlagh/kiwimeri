/* eslint-disable @typescript-eslint/no-explicit-any */
/** shared constants between e2e-app-init and the e2e tests */

import { Id } from 'tinybase/with-schemas';

type AddNotebookAction = {
  code: 'add-notebook';
  data: {
    parentId: Id;
    id: Id;
  };
};

type AddFolderAction = {
  code: 'add-folder';
  data: {
    parentId: Id;
    id: Id;
  };
};

type AddDocumentAction = {
  code: 'add-document';
  data: {
    parentId: Id;
    id: Id;
  };
};

type SetRootLastFolderAction = {
  code: 'set-root-last-folder';
  data: {
    id: Id;
  };
};

type SetRootLastDocumentAction = {
  code: 'set-root-last-document';
  data: {
    id: Id;
  };
};

type SetDeviceSetting = {
  code: 'set-device-setting';
  data: {
    key: any;
    value: any;
  };
};

export type E2EFixtureActions =
  | AddNotebookAction
  | AddFolderAction
  | AddDocumentAction
  | SetRootLastFolderAction
  | SetRootLastDocumentAction
  | SetDeviceSetting;
