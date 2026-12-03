import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SLOT_COUNT } from '../types';

interface SlotsState {
  /** Schedule id per home-screen slot; null = empty "Add" slot. Filled slots come first. */
  slots: (string | null)[];
  setSlot: (index: number, scheduleId: string) => void;
  /** Removes a slot and shifts the ones after it up, like Nudge's cards. */
  removeSlot: (index: number) => void;
}

export const useSlots = create<SlotsState>()(
  persist(
    (set) => ({
      slots: Array(SLOT_COUNT).fill(null),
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
