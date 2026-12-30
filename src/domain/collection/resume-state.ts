import { CellSchema, Id } from 'tinybase/with-schemas';

export type SerializedSelectedNode = {
  blockIndex: number;
  leafIndex: number;
  offset: number;
  type: string;
};
export type SerializedSelection = {
  focus: SerializedSelectedNode;
  format: number;
};

export type DocumentResumeState = {
  lastSelection: SerializedSelection | null;
  lastSelectedNoteId: Id | null;
};

export type NotebookResumeState = {
  lastFolder?: Id;
  lastDocument?: Id;
};

export type RootResumeState = NotebookResumeState & {
  lastFolder: Id; // always on
  browserMode?: number;
};

export type CollectionResumeStateRow = Partial<
  DocumentResumeState & RootResumeState
>;

export const resumeStateSchema = {
  // document
  lastSelection: { type: 'object' },
  lastSelectedNoteId: { type: 'string' },
  // root
  lastFolder: { type: 'string' },
  lastDocument: { type: 'string' },
  browserMode: { type: 'number' }
} as const satisfies Record<keyof CollectionResumeStateRow, CellSchema>;

export const browserModes = [
  'browser',
  'lastActivityAt',
  'lastOpenedAt'
] as const;
