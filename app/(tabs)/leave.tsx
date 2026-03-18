import { useState, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStaffStore } from '@/lib/store';
import { submitLeaveRequest } from '@/lib/attendance';
import { formatDate } from '@/lib/time';
import { LEAVE_TYPES } from '@/lib/constants';
import { ActionButton } from '@/components/ActionButton';
import type { Staff, LeaveType } from '@/lib/types';

const Haptics = Platform.OS !== 'web' ? require('expo-haptics') : null;

type Screen = 'list' | 'form' | 'confirm';

export default function LeaveScreen() {
  const { staffList } = useStaffStore();
  const [screen, setScreen] = useState<Screen>('list');
  const [selected, setSelected] = useState<Staff | null>(null);
  const [leaveType, setLeaveType] = useState<LeaveType | null>(null);
  const [startDate, setStartDate] = useState(formatDate());
  const [endDate, setEndDate] = useState(formatDate());
  const [days, setDays] = useState('1');
  const [loading, setLoading] = useState(false);

  const handleSelect = useCallback((staff: Staff) => {
    setSelected(staff);
    setLeaveType(null);
    setStartDate(formatDate());
    setEndDate(formatDate());
    setDays('1');
    setScreen('form');
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!selected || !leaveType) return;
    setLoading(true);
    await submitLeaveRequest({
      staffId: selected.id,
      leaveType,
      startDate,
      endDate,
      days: parseFloat(days) || 1,
      reason: '',
    });
    setLoading(false);
    setScreen('confirm');
  }, [selected, leaveType, startDate, endDate, days]);

  const resetForm = useCallback(() => {
    setScreen('list');
    setSelected(null);
    setLeaveType(null);
    setDays('1');
  }, []);

  // ── Staff list ──
  if (screen === 'list') {
    return (
      <ScrollView className="flex-1 bg-zinc-950 px-4 pt-4">
        <Text className="text-zinc-100 text-xl font-bold mb-4 text-center">
          Select your name
        </Text>
        {staffList.map((staff) => (
          <Pressable
            key={staff.id}
            onPress={async () => {
              await Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              handleSelect(staff);
            }}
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

  // ── Confirmation ──
  if (screen === 'confirm') {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center px-8">
        <View className="bg-zinc-800 rounded-3xl p-8 items-center border border-zinc-700 w-full max-w-[400px]">
          <View className="w-16 h-16 rounded-full bg-success/20 items-center justify-center mb-4">
            <Ionicons name="checkmark-circle" size={40} color="#059669" />
          </View>
          <Text className="text-zinc-100 text-2xl font-bold mb-2">Request Submitted</Text>
          <Text className="text-zinc-400 text-base text-center mb-6">
            Your manager will review this leave request.
          </Text>
          <View className="w-full gap-3 mb-6">
            <DetailRow label="Type" value={leaveType ?? ''} />
            <DetailRow label="From" value={startDate} />
            <DetailRow label="To" value={endDate} />
            <DetailRow label="Days" value={days} />
          </View>
          <ActionButton label="Done" variant="teal" onPress={resetForm} />
        </View>
      </View>
    );
  }

  // ── Leave form ──
  return (
    <ScrollView className="flex-1 bg-zinc-950 px-4 pt-4">
      <Pressable onPress={resetForm} className="mb-4">
        <Text className="text-teal text-lg">← Back</Text>
      </Pressable>

      <Text className="text-zinc-100 text-2xl font-bold mb-1">Leave Request</Text>
      <Text className="text-zinc-500 text-base mb-6">{selected?.full_name}</Text>

      {/* Leave type selector */}
      <Text className="text-zinc-400 text-sm font-semibold mb-3 uppercase tracking-wider">
        Leave Type
      </Text>
      <View className="flex-row flex-wrap gap-3 mb-8">
        {LEAVE_TYPES.map((type) => {
          const isSelected = leaveType === type.key;
          return (
            <Pressable
              key={type.key}
              onPress={async () => {
                await Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setLeaveType(type.key);
              }}
              className={`flex-1 min-w-[140px] h-24 rounded-2xl items-center justify-center border ${
                isSelected
                  ? 'bg-teal/20 border-teal'
                  : 'bg-zinc-800 border-zinc-700 active:bg-zinc-700'
              }`}
            >
              <Ionicons name={type.icon} size={28} color={isSelected ? '#14b8a6' : '#71717a'} />
              <Text className={`text-base font-semibold mt-1 ${isSelected ? 'text-teal' : 'text-zinc-300'}`}>
                {type.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Date + days inputs */}
      <Text className="text-zinc-400 text-sm font-semibold mb-3 uppercase tracking-wider">Dates</Text>
      <View className="flex-row gap-4 mb-4">
        <View className="flex-1">
          <Text className="text-zinc-500 text-sm mb-1">Start Date</Text>
          <TextInput
            value={startDate}
            onChangeText={setStartDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#52525b"
            className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-4 text-zinc-100 text-lg"
          />
        </View>
        <View className="flex-1">
          <Text className="text-zinc-500 text-sm mb-1">End Date</Text>
          <TextInput
            value={endDate}
            onChangeText={setEndDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#52525b"
            className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-4 text-zinc-100 text-lg"
          />
        </View>
      </View>
      <View className="mb-8">
        <Text className="text-zinc-500 text-sm mb-1">Number of Days</Text>
        <TextInput
          value={days}
          onChangeText={setDays}
          keyboardType="numeric"
          placeholder="1"
          placeholderTextColor="#52525b"
          className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-4 text-zinc-100 text-lg w-32"
        />
      </View>

      {/* Submit */}
      <ActionButton
        label="Submit Request"
        variant="teal"
        onPress={handleSubmit}
        loading={loading}
        disabled={!leaveType}
        large
      />
      <View className="h-12" />
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between py-2 border-b border-zinc-700">
      <Text className="text-zinc-400">{label}</Text>
      <Text className="text-zinc-100 font-semibold capitalize">{value}</Text>
    </View>
  );
}
