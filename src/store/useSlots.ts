import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SLOT_COUNT } from '../types';
import type { CustomPickup } from '../data/custom';

interface SlotsState {
  /** Schedule id per home-screen slot; null = empty "Add" slot. Filled slots come first. */
  slots: (string | null)[];
  /** Self haul / contractor pickup day, if the user set one. */
  custom: CustomPickup | null;
  setCustom: (c: CustomPickup | null) => void;
  setSlot: (index: number, scheduleId: string) => void;
  /** Removes a slot and shifts the ones after it up, like Nudge's cards. */
  removeSlot: (index: number) => void;
}

export const useSlots = create<SlotsState>()(
  persist(
    (set) => ({
      slots: Array(SLOT_COUNT).fill(null),
      custom: null,
      setCustom: (custom) => set({ custom }),
      setSlot: (index, scheduleId) =>
        set((s) => {
          const slots = [...s.slots];
          slots[index] = scheduleId;
          return { slots };
        }),
      removeSlot: (index) =>
        set((s) => {
          const kept = s.slots.filter((id, i) => i !== index && id !== null);
          return { slots: [...kept, ...Array(SLOT_COUNT - kept.length).fill(null)] };
        }),
    }),
    { name: '@binny_slots', storage: createJSONStorage(() => AsyncStorage) }
  )
);

/** Adds schedule ids to the first free slots, skipping any already there. */
export function addBins(ids: string[]) {
  const { slots, setSlot } = useSlots.getState();
  const current = [...slots];
  for (const id of ids) {
    if (current.includes(id)) continue;
    const free = current.indexOf(null);
    if (free === -1) break;
    current[free] = id;
    setSlot(free, id);
  }
}
