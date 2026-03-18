import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import NetInfo from '@react-native-community/netinfo';
import { IdleScreen } from '@/components/IdleScreen';
import { SyncBanner } from '@/components/SyncBanner';
import { useSyncStore, useStaffStore, useIdleStore } from '@/lib/store';
import { signInKiosk, fetchActiveStaff } from '@/lib/auth';
import { syncQueue, getPendingCount } from '@/lib/offline-queue';
import { IDLE_TIMEOUT_MS, STAFF_CACHE_INTERVAL_MS } from '@/lib/constants';
import '../global.css';

SplashScreen.preventAutoHideAsync();

// Hide navigation bar on Android (kiosk mode)
if (Platform.OS === 'android') {
  import('expo-navigation-bar').then((NavigationBar) => {
    NavigationBar.setVisibilityAsync('hidden');
    NavigationBar.setBehaviorAsync('overlay-swipe');
  });
}

export default function RootLayout() {
  const { setStatus, setPendingCount } = useSyncStore();
  const { setStaffList, setLastFetched } = useStaffStore();
  const { isIdle, setIdle } = useIdleStore();
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Keep screen always on (native only — no-op on web)
  useEffect(() => {
    if (Platform.OS !== 'web') {
      import('expo-keep-awake').then((mod) => mod.activateKeepAwakeAsync());
    }
  }, []);

  const [fontsLoaded] = useFonts({
    GeistMono: require('../assets/fonts/GeistMono-Regular.ttf'),
  });

  // Reset idle timer on any interaction
  const resetIdleTimer = useCallback(() => {
    if (isIdle) setIdle(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), IDLE_TIMEOUT_MS);
  }, [isIdle, setIdle]);

  // Authenticate kiosk device on boot, then load staff
  useEffect(() => {
    const init = async () => {
      await signInKiosk();
      setAuthReady(true);

      const staff = await fetchActiveStaff();
      if (staff.length > 0) {
        setStaffList(staff);
        setLastFetched(Date.now());
      }
    };

    init();
    const interval = setInterval(async () => {
      const staff = await fetchActiveStaff();
      if (staff.length > 0) {
        setStaffList(staff);
        setLastFetched(Date.now());
      }
    }, STAFF_CACHE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [setStaffList, setLastFetched]);

  // Network monitoring + sync
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async (state) => {
      if (state.isConnected) {
        setStatus('syncing');
        await syncQueue();
        const pending = await getPendingCount();
        setPendingCount(pending);
        setStatus(pending > 0 ? 'syncing' : 'online');
      } else {
        setStatus('offline');
        const pending = await getPendingCount();
        setPendingCount(pending);
      }
    });
    return () => unsubscribe();
  }, [setStatus, setPendingCount]);

  // Start idle timer
  useEffect(() => {
    idleTimer.current = setTimeout(() => setIdle(true), IDLE_TIMEOUT_MS);
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [setIdle]);

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded || !authReady) return null;

  if (isIdle) {
    return (
      <View className="flex-1" onLayout={onLayoutRootView}>
        <StatusBar hidden />
        <IdleScreen onWake={resetIdleTimer} />
      </View>
    );
  }

  return (
    <View
      className="flex-1 bg-zinc-950"
      onLayout={onLayoutRootView}
      onTouchStart={resetIdleTimer}
    >
      <StatusBar hidden />
      <SyncBanner />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </View>
  );
}
