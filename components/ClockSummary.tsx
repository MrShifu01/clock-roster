import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { durationMinutes, formatDuration } from '@/lib/time';

interface ClockSummaryProps {
  staffName: string;
  clockIn: string;
  clockOut: string;
  breakStart: string | null;
  breakOut: string | null;
  scheduledShift: string | null;
}

export function ClockSummary({
  staffName,
  clockIn,
  clockOut,
  breakStart,
  breakOut,
  scheduledShift,
}: ClockSummaryProps) {
  const totalMinutes = durationMinutes(clockIn, clockOut);
  const breakMinutes =
    breakStart && breakOut ? durationMinutes(breakStart, breakOut) : 0;
  const netMinutes = totalMinutes - breakMinutes;

  return (
    <View className="bg-zinc-800 rounded-3xl p-8 mx-6 items-center border border-zinc-700">
      <View className="w-16 h-16 rounded-full bg-success/20 items-center justify-center mb-4">
        <Ionicons name="checkmark-circle" size={40} color="#059669" />
      </View>

      <Text className="text-zinc-100 text-2xl font-bold mb-1">Clocked Out</Text>
      <Text className="text-zinc-400 text-base mb-6">{staffName}</Text>

      <View className="w-full gap-4">
        <SummaryRow label="Shift Duration" value={formatDuration(totalMinutes)} icon="time-outline" />
        <SummaryRow label="Break" value={breakMinutes > 0 ? formatDuration(breakMinutes) : 'None'} icon="cafe-outline" />
        <SummaryRow label="Net Hours" value={formatDuration(netMinutes)} icon="trending-up-outline" highlight />
        {scheduledShift && (
          <SummaryRow label="Scheduled" value={scheduledShift} icon="calendar-outline" />
        )}
      </View>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  icon,
  highlight,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  highlight?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between py-2 border-b border-zinc-700">
      <View className="flex-row items-center gap-3">
        <Ionicons name={icon} size={20} color="#71717a" />
        <Text className="text-zinc-400 text-base">{label}</Text>
      </View>
      <Text className={`text-lg font-bold ${highlight ? 'text-teal' : 'text-zinc-100'}`}>
        {value}
      </Text>
    </View>
  );
}
