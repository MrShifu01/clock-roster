import { create } from 'zustand';
import type { Staff, ActiveAttendance, ClockState } from './types';

// ── Sync Store ──
type SyncStatus = 'online' | 'syncing' | 'offline';

interface SyncState {
  status: SyncStatus;
  pendingCount: number;
  setStatus: (status: SyncStatus) => void;
  setPendingCount: (count: number) => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  status: 'online',
  pendingCount: 0,
  setStatus: (status) => set({ status }),
  setPendingCount: (count) => set({ pendingCount: count }),
}));

// ── Staff Store (cached staff list) ──
interface StaffState {
  staffList: Staff[];
  lastFetched: number | null;
  setStaffList: (staff: Staff[]) => void;
  setLastFetched: (time: number) => void;
}

export const useStaffStore = create<StaffState>((set) => ({
  staffList: [],
  lastFetched: null,
  setStaffList: (staffList) => set({ staffList }),
  setLastFetched: (time) => set({ lastFetched: time }),
}));

// ── Clock Store (active session) ──
interface ClockStore {
  selectedStaff: Staff | null;
  clockState: ClockState;
  activeAttendance: ActiveAttendance | null;
  setSelectedStaff: (staff: Staff | null) => void;
  setClockState: (state: ClockState) => void;
  setActiveAttendance: (attendance: ActiveAttendance | null) => void;
  reset: () => void;
}

export const useClockStore = create<ClockStore>((set) => ({
  selectedStaff: null,
  clockState: 'not_clocked_in',
  activeAttendance: null,
  setSelectedStaff: (staff) => set({ selectedStaff: staff }),
  setClockState: (clockState) => set({ clockState }),
  setActiveAttendance: (attendance) => set({ activeAttendance: attendance }),
  reset: () =>
    set({
      selectedStaff: null,
      clockState: 'not_clocked_in',
      activeAttendance: null,
    }),
}));

// ── Idle Store ──
interface IdleState {
  isIdle: boolean;
  setIdle: (idle: boolean) => void;
}

export const useIdleStore = create<IdleState>((set) => ({
  isIdle: true,
  setIdle: (isIdle) => set({ isIdle }),
}));
