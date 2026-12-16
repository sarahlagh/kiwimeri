import { CellSchema } from 'tinybase';

type Profile = {
  createdAt: number;
};

export const profilesSchema = {
  createdAt: { type: 'number', required: true }
} as const satisfies Record<keyof Profile, CellSchema>;
