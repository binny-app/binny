import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SLOT_COUNT } from '../types';

interface SlotsState {
  /** Schedule id per home-screen slot; null = empty "Add" slot. */
  slots: (string | null)[];
  setSlot: (index: number, scheduleId: string | null) => void;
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
    }),
    { name: '@binny_slots', storage: createJSONStorage(() => AsyncStorage) }
  )
);
