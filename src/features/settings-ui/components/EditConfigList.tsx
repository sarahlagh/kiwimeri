import { APPICONS, tt } from '@/constants';
import { AnySerializableData, SerializableData } from '@/core/db/types';
import IconButton from '@/shared/buttons/IconButton';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonPopover,
  IonSelect,
  IonSelectOption
} from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { ReactNode, useState } from 'react';
import './EditConfigList.scss';

export type ConfigRowType = {
  key: string;
  type: 'string' | 'enum' | 'number' | 'boolean';
  label: string;
  description?: string;
  min?: number;
  max?: number;
  values?: { val: string; label: string }[];
  if?: (state: AnySerializableData) => boolean;
  onChange?: () => Promise<void>;
};

const ConfigValue = ({
  row,
  val,
  disabled,
  onChange,
  children
}: {
  row: ConfigRowType;
  val: SerializableData;
  disabled: boolean;
  onChange: (key: string, val: SerializableData) => void;
  readonly children?: ReactNode;
}) => {
  if (row.type === 'number') {
    return (
      <IonInput
        type="number"
        value={val as number}
        min={row.min}
        max={row.max}
        disabled={disabled}
        label={row.label}
        labelPlacement={'stacked'}
        onIonChange={e => {
          if (e.detail.value) {
            const newValue = parseInt(e.detail.value);
            onChange(row.key, newValue);
          }
        }}
      />
    );
  }
  if (row.type === 'boolean') {
    return (
      <IonCheckbox
        checked={val as boolean}
        disabled={disabled}
        onIonChange={e => {
          const newValue = e.detail.checked;
          onChange(row.key, newValue);
        }}
      >
        {row.label}
        {children}
      </IonCheckbox>
    );
  }
  if (row.type === 'enum' && row.values) {
    const label = row.values.find(v => v.val === val)?.label || '';
    return (
      <IonSelect
        placeholder={label}
        disabled={disabled}
        label={row.label}
        labelPlacement={'start'}
        value={val}
        onIonChange={e => {
          const newValue = e.detail.value as string;
          onChange(row.key, newValue);
        }}
      >
        {row.values.map(opt => (
          <IonSelectOption key={opt.val} value={opt.val}>
            {opt.label}
          </IonSelectOption>
        ))}
      </IonSelect>
    );
  }
  // string
  return (
    <IonInput
      label={row.label}
      labelPlacement={'stacked'}
      value={val as string}
      placeholder={tt('undefined')} // should be i18n from useLingui
      disabled={disabled}
      onIonChange={e => {
        const newValue = e.detail.value as string;
        onChange(row.key, newValue);
      }}
    />
  );
};

const InfoBtn = ({ v }: { v: ConfigRowType }) => {
  const { t } = useLingui();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      {v.description && (
        <>
          <IconButton
            color="primary"
            aria-label={t`information`}
            icon={APPICONS.info}
            onClick={() => setIsOpen(true)}
          />
          <IonPopover
            isOpen={isOpen}
            triggerAction="click"
            onDidDismiss={() => setIsOpen(false)}
          >
            <IonContent className="ion-padding">{v.description}</IonContent>
          </IonPopover>
        </>
      )}{' '}
    </>
  );
};

type EditConfigListProps = {
  rows: ConfigRowType[];
  initialState: AnySerializableData;
  onChange: (key: string, val: SerializableData) => void;
  onClear?: (key: string) => void;
};

export const EditConfigList = ({
  rows,
  initialState,
  onChange,
  onClear
}: EditConfigListProps) => {
  return (
    <IonList>
      {rows.map(v => {
        const disabled = v.if ? v.if(initialState) : false;
        return (
          <IonItem
            key={v.key}
            className={disabled ? 'item-interactive-disabled' : undefined}
          >
            <InfoBtn v={v} />
            <ConfigValue
              row={v}
              val={initialState[v.key]!}
              onChange={(key, val) => {
                onChange(key, val);
                if (v.onChange) v.onChange();
              }}
              disabled={disabled}
            ></ConfigValue>
            {onClear && (
              <IonButton
                slot="end"
                fill="clear"
                onClick={() => {
                  onClear(v.key);
                }}
              >
                <IonIcon icon={APPICONS.resetAction}></IonIcon>
              </IonButton>
            )}
          </IonItem>
        );
      })}
    </IonList>
  );
};
