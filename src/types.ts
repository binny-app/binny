export type BinKind = 'garbage' | 'recycling';

/** One collection calendar, e.g. "Cranbrook — Garbage, Zone A". */
export interface Schedule {
  id: string;
  city: string;
  kind: BinKind;
  zone: string;
  /** Pickup days as local dates, YYYY-MM-DD, ascending. */
  dates: string[];
}

export const SLOT_COUNT = 6;

export const KIND_EMOJI: Record<BinKind, string> = { garbage: '🗑️', recycling: '♻️' };
export const KIND_LABEL: Record<BinKind, string> = { garbage: 'Garbage', recycling: 'Recycling' };
