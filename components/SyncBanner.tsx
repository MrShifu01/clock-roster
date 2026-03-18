import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSyncStore } from '@/lib/store';

export function SyncBanner() {
  const { status, pendingCount } = useSyncStore();

  if (status === 'online') return null;

  if (status === 'offline') {
    return (
      <View className="bg-danger/90 py-2 px-4 flex-row items-center justify-center gap-2">
        <Ionicons name="cloud-offline-outline" size={18} color="white" />
        <Text className="text-white font-bold text-sm">
          OFFLINE {pendingCount > 0 ? `— ${pendingCount} pending` : ''}
        </Text>
      </View>
    );
  }

  // syncing
  return (
    <View className="bg-warning/90 py-2 px-4 flex-row items-center justify-center gap-2">
      <Ionicons name="sync-outline" size={18} color="white" />
      <Text className="text-white font-bold text-sm">Syncing...</Text>
    </View>
  );
}
