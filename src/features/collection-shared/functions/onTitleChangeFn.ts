import collectionService from '@/domain/collection/collection.service';
import { Id } from 'tinybase/common/with-schemas';

export default function onTitleChangeFn(id: Id) {
  return (textEdited: string) => {
    collectionService.setItemTitle(id, textEdited);
  };
}
