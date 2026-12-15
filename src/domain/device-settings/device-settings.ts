import { appConfig } from '@/config';
import { ValueSchema } from 'tinybase/with-schemas';

const themeValues = ['light', 'dark'] as const;
export type Theme = (typeof themeValues)[number];

const timedModeValues = ['dangerous', 'less-dangerous'] as const;
export type TimedSessionMode = (typeof timedModeValues)[number];

const fastWriteModeValues = ['watch', 'run'] as const;
export type FastWriteMode = (typeof fastWriteModeValues)[number];

const deviceSettings = [
  'showDevTools',
  'globalZoom',
  'exportIncludeMetadata',
  'theme',
  'maxLogHistory',
  'internalProxy',
  'defaultTimedDuration',
  'defaultTimedMode',
  'rememberLastRoute',
  'resumeLastSelection',
  'enableFastWrite',
  'fastWriteMode',
  'enableLexicalDebugTree'
] as const;

export type DeviceSetting = (typeof deviceSettings)[number];

export const isDeviceSetting = (key: string) =>
  (deviceSettings as readonly string[]).includes(key);

export const deviceSettingsSchema = {
  showDevTools: { type: 'boolean', default: false },
  globalZoom: { type: 'number', default: 100 },
  exportIncludeMetadata: { type: 'boolean', default: true },
  theme: { enum: themeValues, default: 'dark' },
  maxLogHistory: { type: 'number', default: 500 },
  internalProxy: {
    type: 'string',
    default: appConfig.INTERNAL_HTTP_PROXY || ''
  },
  defaultTimedDuration: { type: 'number', default: 10 },
  defaultTimedMode: {
    enum: timedModeValues,
    default: 'dangerous'
  },
  rememberLastRoute: { type: 'boolean', default: true },
  resumeLastSelection: { type: 'boolean', default: true },
  enableFastWrite: { type: 'boolean', default: false },
  fastWriteMode: { enum: fastWriteModeValues, default: 'watch' },
  enableLexicalDebugTree: { type: 'boolean', default: false }
} as const satisfies Record<DeviceSetting, ValueSchema>;
