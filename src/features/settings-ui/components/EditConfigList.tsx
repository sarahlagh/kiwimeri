import { APPICONS } from '@/constants';
import { AnySerializableData, SerializableData } from '@/core/db/types';
import { useMediaQueryMatch } from '@/shared/hooks/useMediaQueryMatch';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPopover,
  IonSelect,
  IonSelectOption
} from '@ionic/react';
import { useState } from 'react';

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
  small,
  onChange
}: {
  row: ConfigRowType;
  val: SerializableData;
  disabled: boolean;
  small: boolean;
  onChange: (key: string, val: SerializableData) => void;
}) => {
  if (row.type === 'number') {
    return (
      <IonInput
        type="number"
        value={val as number}
        min={row.min}
        max={row.max}
        disabled={disabled}
        label={small ? row.label : undefined}
        labelPlacement={small ? 'stacked' : undefined}
        onIonChange={e => {
          if (e.detail.value) {
            const newValue = parseInt(e.detail.value);
            onChange(row.key, newValue);
          }
        }}
      ></IonInput>
    );
  }
  if (row.type === 'boolean') {
    return (
      <IonCheckbox
        checked={val as boolean}
        disabled={disabled}
        labelPlacement={small ? 'start' : undefined}
        onIonChange={e => {
          const newValue = e.detail.checked;
          onChange(row.key, newValue);
        }}
      >
        {small ? row.label : ''}
      </IonCheckbox>
    );
  }
  if (row.type === 'enum' && row.values) {
    const label = row.values.find(v => v.val === val)?.label || '';
    return (
      <IonSelect
        placeholder={label}
        disabled={disabled}
        label={small ? row.label : undefined}
        labelPlacement={small ? 'stacked' : undefined}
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
      value={val as string}
      disabled={disabled}
      onIonChange={e => {
        const newValue = e.detail.value as string;
        onChange(row.key, newValue);
      }}
    />
  );
};

const InfoBtn = ({ v }: { v: ConfigRowType }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      {v.description && (
        <>
          <IonButton
            id={`trigger-${v.key}`}
            fill="clear"
            onClick={() => setIsOpen(true)}
          >
            <IonIcon icon={APPICONS.info}></IonIcon>
          </IonButton>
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
  const isNotSmall = useMediaQueryMatch('sm');
  return (
    <IonList>
      {rows.map(v => {
        const disabled = v.if ? v.if(initialState) : false;
        return (
          <IonItem
            key={v.key}
            className={disabled ? 'item-interactive-disabled' : undefined}
          >
            <IonLabel
              className="ion-hide-sm-down"
              slot="start"
              style={{ lineHeight: '30px', maxHeight: '30px', display: 'flex' }}
            >
              {v.label}
              <InfoBtn key={v.key} v={v} />
            </IonLabel>
            <ConfigValue
              key={v.key}
              row={v}
              val={initialState[v.key]!}
              small={!isNotSmall}
              onChange={(key, val) => {
                onChange(key, val);
                if (v.onChange) v.onChange();
              }}
              disabled={disabled}
            />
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
