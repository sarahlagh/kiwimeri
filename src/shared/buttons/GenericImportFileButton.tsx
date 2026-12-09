import { useToastContext } from '@/app/context/ToastContext';
import { APPICONS } from '@/constants';
import { IonButton, IonIcon } from '@ionic/react';
import { IonicReactProps } from '@ionic/react/dist/types/components/IonicReactProps';
import { useLingui } from '@lingui/react/macro';
import React from 'react';

export enum ImportFileRejectReason {
  NotSupported,
  Cancelled
}

export type OnContentReadResponse = {
  confirm: boolean;
  reason?: ImportFileRejectReason;
};

type GenericImportFileButtonProps = {
  label?: string | null;
  icon?: string | null;
  onContentRead?: (
    content: ArrayBuffer,
    file: File
  ) => Promise<OnContentReadResponse>;
  onContentReadAsString?: (
    content: string,
    file: File
  ) => Promise<OnContentReadResponse>;
  onError?: (e: Error) => Promise<void>;
  fill?: 'clear' | 'outline' | 'solid' | 'default' | undefined;
} & IonicReactProps &
  React.HTMLAttributes<HTMLIonButtonElement> &
  React.HTMLAttributes<HTMLIonIconElement>;

async function readFileBlob(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener(
      'load',
      () => {
        if (reader.result === null) {
          reject();
        } else {
          resolve(reader.result as ArrayBuffer);
        }
      },
      false
    );
    reader.readAsArrayBuffer(file);
  });
}

const GenericImportFileButton = ({
  label,
  icon,
  fill,
  color,
  onContentRead,
  onContentReadAsString,
  onError
}: GenericImportFileButtonProps) => {
  const { t } = useLingui();
  const { setToast } = useToastContext();
  const errorMessage = t`An error occurred loading the file`;
  const successMessage = t`Success!`;
  const notSupportedMessage = t`File not supported`;
  const importElementRef = React.useRef(null);

  function importFile() {
    if (importElementRef.current) {
      const current = importElementRef.current as HTMLInputElement;
      current.click();
    }
  }

  // read the selected file
  const onImportFileRead: React.ChangeEventHandler<
    HTMLInputElement
  > = event => {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];

      const readContent = (promise: Promise<OnContentReadResponse>) => {
        return promise
          .then(resp => {
            if (resp.confirm === true) {
              console.log('[import] selected file imported', file.name);
              setToast(successMessage, 'success');
            } else if (resp.reason === ImportFileRejectReason.NotSupported) {
              console.log('[import] selected file is unsupported', file.name);
              setToast(notSupportedMessage, 'warning');
            }
          })
          .catch(async e => {
            console.error('[import] unable to read selected file', e);
            if (onError) {
              await onError(e);
            }
            setToast(errorMessage, 'danger');
          });
      };

      readFileBlob(file).then(async content => {
        console.log('[import] reading selected file...', file.name);
        if (onContentRead) {
          await readContent(onContentRead(content, file));
        } else if (onContentReadAsString) {
          await readContent(
            onContentReadAsString(new TextDecoder().decode(content), file)
          );
        }
      });
    }
  };

  return (
    <IonButton
      expand="block"
      fill={fill}
      color={color}
      onClick={() => {
        importFile();
      }}
    >
      {label !== null && label}
      {icon !== null && <IonIcon icon={icon || APPICONS.import}></IonIcon>}
      <input
        ref={importElementRef}
        onChange={onImportFileRead}
        type="file"
        className="ion-hide"
      />
    </IonButton>
  );
};
export default GenericImportFileButton;
