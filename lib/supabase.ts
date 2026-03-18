import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';

let SecureStore: typeof import('expo-secure-store') | null = null;
if (Platform.OS !== 'web') {
  SecureStore = require('expo-secure-store');
}

const ExpoSecureStoreAdapter = {
  getItem: (key: string) =>
    SecureStore ? SecureStore.getItemAsync(key) : Promise.resolve(localStorage.getItem(key)),
  setItem: (key: string, value: string) =>
    SecureStore ? SecureStore.setItemAsync(key, value) : Promise.resolve(localStorage.setItem(key, value)),
  removeItem: (key: string) =>
    SecureStore ? SecureStore.deleteItemAsync(key) : Promise.resolve(localStorage.removeItem(key)),
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
