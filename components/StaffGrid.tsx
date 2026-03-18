import { View, Text, Pressable, ScrollView, Platform } from 'react-native';
import type { Staff } from '@/lib/types';

const Haptics = Platform.OS !== 'web' ? require('expo-haptics') : null;

interface StaffGridProps {
  staff: Staff[];
  onSelect: (staff: Staff) => void;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  }
  return fullName.charAt(0).toUpperCase();
}

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0];
}

const AVATAR_COLORS = [
  'bg-teal-dark', 'bg-teal', 'bg-info', 'bg-success',
  'bg-warning', 'bg-zinc-600', 'bg-zinc-700',
];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function StaffGrid({ staff, onSelect }: StaffGridProps) {
  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16 }}
    >
      <Text className="text-zinc-100 text-xl font-bold mb-4 text-center">
        Tap your name to clock in
      </Text>
      <View className="flex-row flex-wrap justify-center gap-4">
        {staff.map((member) => (
          <Pressable
            key={member.id}
            onPress={async () => {
              await Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onSelect(member);
            }}
            className="w-[140px] h-[140px] bg-zinc-800 rounded-2xl items-center justify-center active:bg-zinc-700 border border-zinc-700"
          >
            <View
              className={`w-16 h-16 rounded-full items-center justify-center mb-2 ${avatarColor(member.full_name)}`}
            >
              <Text className="text-white text-xl font-bold">
                {getInitials(member.full_name)}
              </Text>
            </View>
            <Text className="text-zinc-100 text-base font-semibold" numberOfLines={1}>
              {getFirstName(member.full_name)}
            </Text>
            <Text className="text-zinc-500 text-xs">{member.position}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
