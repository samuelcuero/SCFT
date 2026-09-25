import { create } from 'zustand';

interface AppState {
  selectedVehicleId: string | null;
  sidebarOpen: boolean;
  setSelectedVehicleId: (id: string | null) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  selectedVehicleId: null,
  sidebarOpen: true,
  setSelectedVehicleId: (id) => set({ selectedVehicleId: id }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
