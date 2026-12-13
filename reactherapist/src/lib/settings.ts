import { useCollection } from './db';
import type { Settings } from './types';

export const defaultSettings: Settings = {
  id: 'public',
  therapistName: 'Luisianna Silva',
  crp: 'CRP 11/00881',
  clinicName: 'Lousir Psi',
  phone: '(85) 98814-8330',
  whatsapp: '5585988148330',
  email: 'contato@lousirpsi.com.br',
  address: 'Av. Dom Luís, 714 — Sala 407, Fortaleza/CE',
  sessionPrice: 180,
  sessionDuration: 50,
  workDays: [1, 2, 3, 4, 5],
  workStart: 8,
  workEnd: 20,
  pixKey: '',
  pixName: 'Luisianna Silva',
  pixCity: 'Fortaleza',
  paymentLink: '',
};

export function useSettings(): Settings {
  const { items } = useCollection('settings');
  return { ...defaultSettings, ...(items.find((s) => s.id === 'public') ?? {}) };
}
