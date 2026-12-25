import { META_JSON } from '@/constants';
import {
  CollectionItemResult,
  CollectionItemType,
  CollectionItemTypeValues
} from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import notebooksService from '@/domain/collection/notebooks.service';
import formatConverter from '@/domain/format-conversion/format-converter.service';
import { strToU8, zip } from 'fflate';
import {
  RootZipMetadata,
  ZipExportOptions,
  ZipFileTree,
  ZipMetadata
} from '../model/model-export';
import { IMPORT_EXPORT_SCHEMA_VERSION } from './metadata-validation';

const schemaVersion = IMPORT_EXPORT_SCHEMA_VERSION;

class ExportService {
  private readonly opts: ZipExportOptions = {
    includeMetadata: true
  };
  private readonly maxLength = 50;

  private getDocumentContentFormatted(storedJson: string) {
    return formatConverter.toMarkdown(storedJson);
  }

  private getParentMeta(
    id: string,
    type?: CollectionItemTypeValues,
    withFiles = false
  ): ZipMetadata {
    const item = collectionService.getItem(id);
    return {
      type,
      format: 'markdown',
      title: item.title,
      tags: item.tags,
      order: item.order,
      settings: item.settings?.sort ? { sort: item.settings.sort } : undefined,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      files: withFiles ? {} : undefined
    };
  }

  private getFileMeta(item: CollectionItemResult): ZipMetadata {
    return {
      type: item.type,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      tags: item.tags,
      title: item.title,
      order: item.order
    };
  }

  private fillDirectoryStructure(
    folderId: string,
    fileTree: ZipFileTree,
    opts: ZipExportOptions,
    folderType?: CollectionItemTypeValues
  ) {
    const meta = new Map<string, RootZipMetadata>();
    const items = collectionService.getBrowsableCollectionItems(folderId);

    // create text files
    items
      .filter(item => item.type === CollectionItemType.document)
      .forEach((item, idx) => {
        const title = item.title.substring(0, this.maxLength);
        let itemKey = `${title}.md`;
        if (fileTree[itemKey]) {
          itemKey = `${title} (${idx}).md`;
        }
        const docResp = this.getSingleDocumentContent(item.id);
        fileTree[itemKey] = [strToU8(docResp)];
        if (opts.includeMetadata) {
          const metaId = item.parentId;
          if (!meta.has(metaId)) {
            const parentMeta = this.getParentMeta(folderId, folderType, true);
            meta.set(metaId, { ...parentMeta, schemaVersion });
          }
          meta.get(metaId)!.files![itemKey] = this.getFileMeta(item);
        }
      });

    // create dirs
    items
      .filter(
        item =>
          item.type === CollectionItemType.folder ||
          item.type === CollectionItemType.notebook
      )
      .forEach((item, idx) => {
        let itemKey = item.title.substring(0, this.maxLength);
        if (fileTree[itemKey]) {
          itemKey = `${item.title} (${idx})`;
        }
        fileTree[itemKey] = {};
        this.fillDirectoryStructure(
          item.id,
          fileTree[itemKey],
          opts,
          CollectionItemType.folder
        );
      });

    const metaId = folderId;
    if (!meta.has(metaId)) {
      const parentMeta = this.getParentMeta(folderId, folderType);
      meta.set(metaId, { ...parentMeta, schemaVersion });
    }

    if (opts.includeMetadata && meta.has(metaId)) {
      fileTree[META_JSON] = [
        // pretty print meta json
        strToU8(JSON.stringify(meta.get(metaId), null, 2))
      ];
    }

    return fileTree;
  }

  // TODO use fflate to stream zip
  // TODO or just use zipSync
  public async toZip(
    fileTree: ZipFileTree
  ): Promise<Uint8Array<ArrayBufferLike>> {
    return new Promise((resolve, reject) => {
      zip(fileTree, { level: 0 }, (err, data) => {
        if (err) {
          console.error('error zipping data', err);
          return reject(err);
        }
        return resolve(data);
      });
    });
  }

  public getSingleDocumentContent(id: string): string {
    const json = collectionService.getDocumentContent(id) || '';
    return this.getDocumentContentFormatted(json);
  }

  public getFolderContent(id: string, opts?: ZipExportOptions) {
    if (!opts) {
      opts = this.opts;
    } else {
      opts = { ...this.opts, ...opts };
    }
    return this.fillDirectoryStructure(id, {}, opts);
  }

  public getSpaceContent(opts?: ZipExportOptions) {
    if (!opts) {
      opts = this.opts;
    } else {
      opts = { ...this.opts, ...opts };
    }
    const fileTree: ZipFileTree = {};
    // fill-in notebooks separately
    // to avoid a top-level meta.json file
    const notebooks = notebooksService.getNotebooks();
    notebooks.forEach((notebook, idx) => {
      let key = notebook.title;
      if (fileTree[key]) {
        key = `${notebook.title} (${idx})`;
      }
      fileTree[key] = this.fillDirectoryStructure(notebook.id, {}, opts);
    });
    return fileTree;
  }
}

const exportService = new ExportService();
export default exportService;
