import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface LocationData {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
}

interface AppState {
  // Location
  location: LocationData | null;
  locationPermissionGranted: boolean;

  // Theme (synced with ThemeProvider)
  themeMode: 'light' | 'dark' | 'system';

  // Notification
  unreadNotificationCount: number;

  // Onboarding
  hasSeenOnboarding: boolean;

  // Network
  isOnline: boolean;

  // Actions
  setLocation: (location: LocationData | null) => void;
  setLocationPermission: (granted: boolean) => void;
  setThemeMode: (mode: 'light' | 'dark' | 'system') => void;
  setUnreadNotificationCount: (count: number) => void;
  setHasSeenOnboarding: (seen: boolean) => void;
  setOnline: (online: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      location: null,
      locationPermissionGranted: false,
      themeMode: 'system',
      unreadNotificationCount: 0,
      hasSeenOnboarding: false,
      isOnline: true,

      setLocation: (location) => set({ location }),
      setLocationPermission: (locationPermissionGranted) => set({ locationPermissionGranted }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setUnreadNotificationCount: (unreadNotificationCount) => set({ unreadNotificationCount }),
      setHasSeenOnboarding: (hasSeenOnboarding) => set({ hasSeenOnboarding }),
      setOnline: (isOnline) => set({ isOnline }),
    }),
    {
      name: 'app-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        location: state.location,
        locationPermissionGranted: state.locationPermissionGranted,
        themeMode: state.themeMode,
        hasSeenOnboarding: state.hasSeenOnboarding,
      }),
    },
  ),
);
