import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

interface UIStore {
  layout: number[];
  lastNonCollapsedLayout: number[];
  setLayout: (layout: number[]) => void;
}

export const useUIStore = create<UIStore>()(
  persist(
    immer((set) => ({
      layout: [23, 25, 52],
      lastNonCollapsedLayout: [23, 25, 52],
      setLayout: (layout) =>
        set((state) => {
          state.layout = layout;
          // Only update lastNonCollapsedLayout if the first panel is at least minSize (10)
          if (layout[0] >= 10) {
            state.lastNonCollapsedLayout = layout;
          }
        }),
    })),
    {
      name: "ui-storage",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);
