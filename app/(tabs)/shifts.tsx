import { useState, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStaffStore } from '@/lib/store';
import { fetchSchedules, fetchLeaveEntitlements } from '@/lib/attendance';
import { currentWeekStart, nextWeekStart, todayDayIndex } from '@/lib/time';
import { DAYS_OF_WEEK, DAY_LABELS } from '@/lib/constants';
import type { Staff, Schedule, LeaveEntitlement } from '@/lib/types';

const Haptics = Platform.OS !== 'web' ? require('expo-haptics') : null;

type Screen = 'list' | 'schedule';

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0];
}

export default function ShiftsScreen() {
  const { staffList } = useStaffStore();
  const [screen, setScreen] = useState<Screen>('list');
  const [selected, setSelected] = useState<Staff | null>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [entitlements, setEntitlements] = useState<LeaveEntitlement | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSelect = useCallback(async (staff: Staff) => {
    await Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelected(staff);
    setLoading(true);
    setScreen('schedule');

    const weeks = [currentWeekStart(), nextWeekStart()];
    const [schedData, leaveData] = await Promise.all([
      fetchSchedules(staff.id, weeks),
      fetchLeaveEntitlements(staff.id),
    ]);
    setSchedules(schedData);
    setEntitlements(leaveData);
    setLoading(false);
  }, []);

  if (screen === 'list') {
    return (
      <ScrollView className="flex-1 bg-zinc-950 px-4 pt-4">
        <Text className="text-zinc-100 text-xl font-bold mb-4 text-center">
          Select your name
        </Text>
        {staffList.map((staff) => (
          <Pressable
            key={staff.id}
            onPress={() => handleSelect(staff)}
            className="bg-zinc-800 rounded-xl p-5 mb-3 flex-row items-center justify-between active:bg-zinc-700 border border-zinc-700"
          >
            <View>
              <Text className="text-zinc-100 text-lg font-semibold">
                {staff.full_name}
              </Text>
              <Text className="text-zinc-500 text-sm">{staff.position}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#71717a" />
          </Pressable>
        ))}
        <View className="h-8" />
      </ScrollView>
    );
  }

  // ── Schedule view ──
  const todayIdx = todayDayIndex();

  return (
    <ScrollView className="flex-1 bg-zinc-950 px-4 pt-4">
      <Pressable onPress={() => { setScreen('list'); setSelected(null); }} className="mb-4">
        <Text className="text-teal text-lg">← Back</Text>
      </Pressable>

      <Text className="text-zinc-100 text-2xl font-bold mb-1">
        {getFirstName(selected?.full_name ?? '')}'s Roster
      </Text>
      <Text className="text-zinc-500 text-base mb-6">{selected?.position}</Text>

      {loading ? (
        <Text className="text-zinc-500 text-center py-8">Loading roster...</Text>
      ) : schedules.length === 0 ? (
        <Text className="text-zinc-500 text-center py-8">No roster found for this period</Text>
      ) : (
        schedules.map((schedule, weekIdx) => (
          <View key={schedule.id} className="mb-8">
            <Text className="text-zinc-400 text-sm font-semibold mb-3 uppercase tracking-wider">
              {weekIdx === 0 ? 'This Week' : 'Next Week'} — {schedule.week_starting}
            </Text>
            <View className="flex-row gap-2">
              {DAYS_OF_WEEK.map((day, dayIdx) => {
                const shift = schedule[day];
                const isToday = weekIdx === 0 && dayIdx === todayIdx;
                const isOff = !shift || shift === 'OFF' || shift === 'off';

                return (
                  <View
                    key={day}
                    className={`flex-1 rounded-xl p-3 items-center border ${
                      isToday ? 'bg-teal/20 border-teal' : 'bg-zinc-800 border-zinc-700'
                    }`}
                  >
                    <Text className={`text-xs font-bold mb-1 ${isToday ? 'text-teal' : 'text-zinc-400'}`}>
                      {DAY_LABELS[dayIdx]}
                    </Text>
                    <Text
                      className={`text-sm font-semibold ${
                        isOff ? 'text-zinc-600' : isToday ? 'text-zinc-100' : 'text-zinc-300'
                      }`}
                      numberOfLines={1}
                    >
                      {isOff ? 'OFF' : shift}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ))
      )}

      {/* Leave balance */}
      {entitlements && (
        <View className="mb-8">
          <Text className="text-zinc-400 text-sm font-semibold mb-3 uppercase tracking-wider">
            Leave Balance ({entitlements.year})
          </Text>
          <View className="bg-zinc-800 rounded-xl p-4 border border-zinc-700 gap-3">
            <LeaveRow
              label="Annual"
              used={entitlements.annual_taken}
              total={entitlements.annual_entitlement}
            />
            <LeaveRow
              label="Sick"
              used={entitlements.sick_taken}
              total={entitlements.sick_entitlement}
            />
            <LeaveRow
              label="Family"
              used={entitlements.family_taken}
              total={entitlements.family_entitlement}
            />
          </View>
        </View>
      )}

      <View className="h-8" />
    </ScrollView>
  );
}

function LeaveRow({ label, used, total }: { label: string; used: number; total: number }) {
  const remaining = total - used;
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-zinc-400 text-base">{label}</Text>
      <Text className={`text-base font-bold ${remaining > 0 ? 'text-teal' : 'text-danger'}`}>
        {remaining} / {total} days
      </Text>
    </View>
  );
}
