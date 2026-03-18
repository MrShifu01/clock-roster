import { useState, useEffect, useCallback } from 'react';
import { View, Text } from 'react-native';
import { StaffGrid } from '@/components/StaffGrid';
import { NumPad } from '@/components/NumPad';
import { ActionButton } from '@/components/ActionButton';
import { ClockSummary } from '@/components/ClockSummary';
import { useStaffStore, useClockStore } from '@/lib/store';
import { verifyPin } from '@/lib/auth';
import {
  clockIn,
  clockOut,
  startBreak,
  endBreak,
  getActiveAttendance,
} from '@/lib/attendance';
import { formatElapsed, elapsedSince } from '@/lib/time';
import { SUMMARY_DISPLAY_MS } from '@/lib/constants';
import type { Staff } from '@/lib/types';

type Screen = 'grid' | 'pin' | 'action' | 'summary';

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0];
}

export default function ClockScreen() {
  const { staffList } = useStaffStore();
  const {
    selectedStaff,
    setSelectedStaff,
    clockState,
    setClockState,
    activeAttendance,
    setActiveAttendance,
    reset,
  } = useClockStore();

  const [screen, setScreen] = useState<Screen>('grid');
  const [pinError, setPinError] = useState('');
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState('00:00:00');
  const [summaryData, setSummaryData] = useState<{
    clockIn: string;
    clockOut: string;
    breakStart: string | null;
    breakOut: string | null;
    scheduledShift: string | null;
    name: string;
  } | null>(null);

  // Elapsed time ticker
  useEffect(() => {
    if (screen !== 'action' || !activeAttendance) return;
    const interval = setInterval(() => {
      setElapsed(formatElapsed(elapsedSince(activeAttendance.clock_in)));
    }, 1000);
    return () => clearInterval(interval);
  }, [screen, activeAttendance]);

  // Summary auto-dismiss
  useEffect(() => {
    if (screen !== 'summary') return;
    const timer = setTimeout(() => {
      setSummaryData(null);
      reset();
      setScreen('grid');
    }, SUMMARY_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [screen, reset]);

  const handleSelectStaff = useCallback((staff: Staff) => {
    setSelectedStaff(staff);
    setPinError('');
    setScreen('pin');
  }, [setSelectedStaff]);

  const handlePinComplete = useCallback(
    async (pin: string) => {
      if (!selectedStaff) return;

      const valid = await verifyPin(selectedStaff.id, pin);
      if (!valid) {
        setPinError('Wrong PIN. Try again.');
        return;
      }

      // Check if already clocked in today
      const existing = await getActiveAttendance(selectedStaff.id);
      if (existing) {
        setActiveAttendance(existing);
        setClockState(existing.break_start && !existing.break_out ? 'on_break' : 'clocked_in');
      } else {
        setClockState('not_clocked_in');
        setActiveAttendance(null);
      }

      setScreen('action');
    },
    [selectedStaff, setActiveAttendance, setClockState]
  );

  const handleClockIn = useCallback(async () => {
    if (!selectedStaff) return;
    setLoading(true);
    const result = await clockIn(selectedStaff.id);
    if (result.attendance) {
      setActiveAttendance(result.attendance);
      setClockState('clocked_in');
    }
    setLoading(false);
  }, [selectedStaff, setActiveAttendance, setClockState]);

  const handleStartBreak = useCallback(async () => {
    if (!activeAttendance) return;
    setLoading(true);
    await startBreak(activeAttendance.id);
    setActiveAttendance({
      ...activeAttendance,
      break_start: new Date().toISOString(),
    });
    setClockState('on_break');
    setLoading(false);
  }, [activeAttendance, setActiveAttendance, setClockState]);

  const handleEndBreak = useCallback(async () => {
    if (!activeAttendance) return;
    setLoading(true);
    await endBreak(activeAttendance.id);
    setActiveAttendance({
      ...activeAttendance,
      break_out: new Date().toISOString(),
    });
    setClockState('clocked_in');
    setLoading(false);
  }, [activeAttendance, setActiveAttendance, setClockState]);

  const handleClockOut = useCallback(async () => {
    if (!activeAttendance || !selectedStaff) return;
    setLoading(true);
    const clockOutTime = new Date().toISOString();
    await clockOut(activeAttendance.id, activeAttendance.scheduled_shift);

    setSummaryData({
      clockIn: activeAttendance.clock_in,
      clockOut: clockOutTime,
      breakStart: activeAttendance.break_start,
      breakOut: activeAttendance.break_out,
      scheduledShift: activeAttendance.scheduled_shift,
      name: selectedStaff.full_name,
    });
    setLoading(false);
    setScreen('summary');
  }, [activeAttendance, selectedStaff]);

  const handleCancel = useCallback(() => {
    reset();
    setPinError('');
    setScreen('grid');
  }, [reset]);

  // ── GRID ──
  if (screen === 'grid') {
    return <StaffGrid staff={staffList} onSelect={handleSelectStaff} />;
  }

  // ── PIN ──
  if (screen === 'pin' && selectedStaff) {
    return (
      <NumPad
        title={getFirstName(selectedStaff.full_name)}
        subtitle="Enter your 4-digit PIN"
        onComplete={handlePinComplete}
        onCancel={handleCancel}
        error={pinError}
      />
    );
  }

  // ── SUMMARY ──
  if (screen === 'summary' && summaryData) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center">
        <ClockSummary {...summaryData} staffName={summaryData.name} />
      </View>
    );
  }

  // ── ACTION ──
  const firstName = selectedStaff ? getFirstName(selectedStaff.full_name) : '';

  return (
    <View className="flex-1 bg-zinc-950 items-center justify-center px-6">
      <Text className="text-zinc-100 text-3xl font-bold mb-2">{firstName}</Text>

      {clockState === 'not_clocked_in' ? (
        <>
          {activeAttendance?.scheduled_shift && (
            <Text className="text-zinc-400 text-lg mb-8">
              Scheduled: {activeAttendance.scheduled_shift}
            </Text>
          )}
          <View className="w-full max-w-[400px]">
            <ActionButton label="CLOCK IN" variant="green" onPress={handleClockIn} loading={loading} large />
          </View>
        </>
      ) : clockState === 'on_break' ? (
        <>
          <Text className="text-warning text-lg mb-2">On Break</Text>
          <Text className="text-zinc-100 text-6xl font-bold font-geist-mono mb-8">{elapsed}</Text>
          <View className="w-full max-w-[400px]">
            <ActionButton label="END BREAK" variant="teal" onPress={handleEndBreak} loading={loading} large />
          </View>
        </>
      ) : (
        <>
          <Text className="text-teal text-lg mb-2">Clocked In</Text>
          <Text className="text-zinc-100 text-6xl font-bold font-geist-mono mb-8">{elapsed}</Text>
          {activeAttendance?.scheduled_shift && (
            <Text className="text-zinc-500 text-base mb-6">
              Shift: {activeAttendance.scheduled_shift}
            </Text>
          )}
          <View className="w-full max-w-[400px] gap-4">
            {!activeAttendance?.break_start && (
              <ActionButton label="START BREAK" variant="yellow" onPress={handleStartBreak} loading={loading} />
            )}
            <ActionButton label="CLOCK OUT" variant="red" onPress={handleClockOut} loading={loading} />
          </View>
        </>
      )}

      <View className="mt-6">
        <ActionButton label="← Back" variant="zinc" onPress={handleCancel} />
      </View>
    </View>
  );
}
