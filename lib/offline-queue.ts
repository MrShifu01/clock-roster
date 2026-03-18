import { Platform } from 'react-native';
import { supabase } from './supabase';
import NetInfo from '@react-native-community/netinfo';

const DB_NAME = 'clock_roster_queue.db';

export interface QueuedItem {
  id: number;
  table_name: string;
  operation: string;
  payload: string;
  filter_column: string | null;
  filter_value: string | null;
  created_at: string;
  synced: number;
}

let db: any = null;

async function getDb() {
  if (Platform.OS === 'web') return null;
  if (!db) {
    const SQLite = await import('expo-sqlite');
    db = await SQLite.openDatabaseAsync(DB_NAME);
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        table_name TEXT NOT NULL,
        operation TEXT NOT NULL DEFAULT 'insert',
        payload TEXT NOT NULL,
        filter_column TEXT,
        filter_value TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        synced INTEGER NOT NULL DEFAULT 0
      );
    `);
  }
  return db;
}

export async function enqueueInsert(tableName: string, data: Record<string, unknown>): Promise<void> {
  const database = await getDb();
  if (!database) return;
  await database.runAsync(
    'INSERT INTO offline_queue (table_name, operation, payload) VALUES (?, ?, ?)',
    tableName,
    'insert',
    JSON.stringify(data)
  );
}

export async function enqueueUpdate(
  tableName: string,
  data: Record<string, unknown>,
  filterColumn: string,
  filterValue: string
): Promise<void> {
  const database = await getDb();
  if (!database) return;
  await database.runAsync(
    'INSERT INTO offline_queue (table_name, operation, payload, filter_column, filter_value) VALUES (?, ?, ?, ?, ?)',
    tableName,
    'update',
    JSON.stringify(data),
    filterColumn,
    filterValue
  );
}

export async function syncQueue(): Promise<{ synced: number; failed: number }> {
  const database = await getDb();
  if (!database) return { synced: 0, failed: 0 };
  const pending = await database.getAllAsync<QueuedItem>(
    'SELECT * FROM offline_queue WHERE synced = 0 ORDER BY id ASC'
  );

  let synced = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      const payload = JSON.parse(item.payload);

      if (item.operation === 'insert') {
        const { error } = await supabase.from(item.table_name).insert(payload);
        if (error) throw error;
      } else if (item.operation === 'update' && item.filter_column && item.filter_value) {
        const { error } = await supabase
          .from(item.table_name)
          .update(payload)
          .eq(item.filter_column, item.filter_value);
        if (error) throw error;
      }

      await database.runAsync('UPDATE offline_queue SET synced = 1 WHERE id = ?', item.id);
      synced++;
    } catch {
      failed++;
    }
  }

  return { synced, failed };
}

export async function getPendingCount(): Promise<number> {
  const database = await getDb();
  if (!database) return 0;
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM offline_queue WHERE synced = 0'
  );
  return result?.count ?? 0;
}

export async function isOnline(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return state.isConnected === true;
}

/** Insert: try Supabase first, fall back to offline queue */
export async function safeInsert(
  tableName: string,
  data: Record<string, unknown>
): Promise<{ offline: boolean; error?: string; data?: any }> {
  const online = await isOnline();

  if (online) {
    const { data: result, error } = await supabase.from(tableName).insert(data).select().single();
    if (!error) return { offline: false, data: result };
  }

  await enqueueInsert(tableName, data);
  return { offline: true };
}

/** Update: try Supabase first, fall back to offline queue */
export async function safeUpdate(
  tableName: string,
  data: Record<string, unknown>,
  filterColumn: string,
  filterValue: string
): Promise<{ offline: boolean; error?: string }> {
  const online = await isOnline();

  if (online) {
    const { error } = await supabase
      .from(tableName)
      .update(data)
      .eq(filterColumn, filterValue);
    if (!error) return { offline: false };
  }

  await enqueueUpdate(tableName, data, filterColumn, filterValue);
  return { offline: true };
}
