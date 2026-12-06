import type {
  ActivitySession,
  ChatMessage,
  FocusLockState,
  Habit,
  HabitCompletion,
  JournalEntry,
  UserProfile,
} from '../types';

const DB_NAME = 'levelup_daily_db';
const DB_VERSION = 1;

const STORES = {
  profile: 'profile',
  habits: 'habits',
  completions: 'completions',
  sessions: 'sessions',
  focusLock: 'focusLock',
  journal: 'journal',
  chat: 'chat',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.profile)) {
        db.createObjectStore(STORES.profile, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.habits)) {
        db.createObjectStore(STORES.habits, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.completions)) {
        db.createObjectStore(STORES.completions, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.sessions)) {
        db.createObjectStore(STORES.sessions, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.focusLock)) {
        db.createObjectStore(STORES.focusLock, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.journal)) {
        db.createObjectStore(STORES.journal, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.chat)) {
        db.createObjectStore(STORES.chat, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });

  return dbPromise;
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

async function getByKey<T>(storeName: string, key: string): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function putRecord<T>(storeName: string, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteRecord(storeName: string, key: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function clearStore(storeName: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const DEFAULT_PROFILE: UserProfile = {
  id: 'user',
  name: '',
  goals: ['study', 'fitness'],
  freeTimeMinutes: 30,
  onboarded: false,
  totalXp: 0,
  highestRankIndex: 0,
  highestLevel: 1,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

export const DEFAULT_FOCUS_LOCK: FocusLockState = {
  id: 'active',
  active: false,
  blockedApps: ['TikTok', 'Instagram', 'YouTube Shorts'],
  customApps: [],
  strictMode: false,
  muteNotifications: true,
  fullscreenOnStart: true,
  scheduledStartAt: null,
  startedAt: null,
  endsAt: null,
  durationSeconds: 25 * 60,
};

export interface PersistedAppState {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  sessions: ActivitySession[];
  focusLock: FocusLockState;
  journal: JournalEntry[];
  chat: ChatMessage[];
}

export async function loadAllPersistedState(): Promise<PersistedAppState> {
  const [profile, habits, completions, sessions, focusLock, journal, chat] = await Promise.all([
    getByKey<UserProfile>(STORES.profile, 'user'),
    getAllFromStore<Habit>(STORES.habits),
    getAllFromStore<HabitCompletion>(STORES.completions),
    getAllFromStore<ActivitySession>(STORES.sessions),
    getByKey<FocusLockState>(STORES.focusLock, 'active'),
    getAllFromStore<JournalEntry>(STORES.journal),
    getAllFromStore<ChatMessage>(STORES.chat),
  ]);

  return {
    profile: profile ?? { ...DEFAULT_PROFILE, createdAt: Date.now(), updatedAt: Date.now() },
    habits: habits.sort((a, b) => a.createdAt - b.createdAt),
    completions: completions.sort((a, b) => a.completedAt - b.completedAt),
    sessions: sessions.sort((a, b) => b.completedAt - a.completedAt),
    focusLock: focusLock
      ? { ...DEFAULT_FOCUS_LOCK, ...focusLock }
      : { ...DEFAULT_FOCUS_LOCK },
    journal: journal.sort((a, b) => b.createdAt - a.createdAt),
    chat: chat.sort((a, b) => a.timestamp - b.timestamp),
  };
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await putRecord(STORES.profile, profile);
}

export async function replaceAllHabits(habits: Habit[]): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.habits, 'readwrite');
    const store = tx.objectStore(STORES.habits);
    store.clear();
    for (const h of habits) {
      store.put(h);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveHabit(habit: Habit): Promise<void> {
  await putRecord(STORES.habits, habit);
}

export async function removeHabit(habitId: string): Promise<void> {
  await deleteRecord(STORES.habits, habitId);
}

export async function saveCompletion(completion: HabitCompletion): Promise<void> {
  await putRecord(STORES.completions, completion);
}

export async function removeCompletion(completionId: string): Promise<void> {
  await deleteRecord(STORES.completions, completionId);
}

export async function saveActivitySession(session: ActivitySession): Promise<void> {
  await putRecord(STORES.sessions, session);
}

export async function saveFocusLockState(state: FocusLockState): Promise<void> {
  await putRecord(STORES.focusLock, state);
}

export async function saveJournalEntry(entry: JournalEntry): Promise<void> {
  await putRecord(STORES.journal, entry);
}

export async function deleteJournalEntry(id: string): Promise<void> {
  await deleteRecord(STORES.journal, id);
}

export async function saveChatMessage(message: ChatMessage): Promise<void> {
  await putRecord(STORES.chat, message);
}

export async function clearChatHistory(): Promise<void> {
  await clearStore(STORES.chat);
}
