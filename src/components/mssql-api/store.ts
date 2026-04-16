import { create } from 'zustand';

export type ActiveView = 'dashboard' | 'connections' | 'schema' | 'endpoints' | 'tester' | 'keys' | 'query' | 'queryhistory' | 'docs' | 'logs' | 'explorer' | 'snippets' | 'settings' | 'webhooks' | 'ratelimits' | 'backup' | 'performance' | 'diff';

export interface HealthStatus {
  id: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  latency: number | null;
  error?: string;
}

export interface MssqlConnection {
  id: string;
  name: string;
  host: string;
  port: number;
  database: string;
  username: string;
  encrypt: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TableSchema {
  name: string;
  schema: string;
  type: string;
  columns: ColumnInfo[];
}

export interface ColumnInfo {
  name: string;
  dataType: string;
  isNullable: boolean;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  isIdentity: boolean;
  maxLength: number | null;
  numericPrecision: number | null;
  numericScale: number | null;
  defaultValue: string | null;
}

export interface ApiKeyItem {
  id: string;
  name: string;
  key: string;
  connectionId: string;
  isActive: boolean;
  createdAt: string;
  connection: { id: string; name: string };
}

export interface AppNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

interface AppState {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  connections: MssqlConnection[];
  setConnections: (connections: MssqlConnection[]) => void;
  activeConnection: MssqlConnection | null;
  setActiveConnection: (connection: MssqlConnection | null) => void;
  tables: TableSchema[];
  setTables: (tables: TableSchema[]) => void;
  selectedTable: TableSchema | null;
  setSelectedTable: (table: TableSchema | null) => void;
  apiKeys: ApiKeyItem[];
  setApiKeys: (keys: ApiKeyItem[]) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  loadConnections: () => Promise<void>;
  loadApiKeys: () => Promise<void>;
  notifications: AppNotification[];
  addNotification: (notification: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  unreadCount: () => number;
  reRunQuery: string | null;
  setReRunQuery: (query: string | null) => void;
  favoriteConnectionIds: string[];
  toggleFavoriteConnection: (id: string) => void;
  isFavoriteConnection: (id: string) => boolean;
}

export const useAppStore = create<AppState>((set, get) => ({
  activeView: 'dashboard',
  setActiveView: (view) => set({ activeView: view }),
  connections: [],
  setConnections: (connections) => set({ connections }),
  activeConnection: null,
  setActiveConnection: (connection) => set({ activeConnection: connection }),
  tables: [],
  setTables: (tables) => set({ tables }),
  selectedTable: null,
  setSelectedTable: (table) => set({ selectedTable: table }),
  apiKeys: [],
  setApiKeys: (keys) => set({ apiKeys: keys }),
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
  loadConnections: async () => {
    try {
      const res = await fetch('/api/connections');
      const data = await res.json();
      set({ connections: data });
      if (data.length > 0) {
        const active = data.find((c: MssqlConnection) => c.isActive) || data[0];
        set({ activeConnection: active });
      }
    } catch {
      // silent fail
    }
  },
  loadApiKeys: async () => {
    try {
      const res = await fetch('/api/keys');
      const data = await res.json();
      set({ apiKeys: data });
    } catch {
      // silent fail
    }
  },
  notifications: [],
  addNotification: (notification) => set((state) => ({
    notifications: [
      {
        ...notification,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        read: false,
      },
      ...state.notifications,
    ].slice(0, 50),
  })),
  markAsRead: (id) => set((state) => ({
    notifications: state.notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    ),
  })),
  clearAllNotifications: () => set({ notifications: [] }),
  unreadCount: () => get().notifications.filter((n) => !n.read).length,
  reRunQuery: null,
  setReRunQuery: (query) => set({ reRunQuery: query }),
  favoriteConnectionIds: (() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem('mssql-api-favorite-connections');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  })(),
  toggleFavoriteConnection: (id) => set((state) => {
    const updated = state.favoriteConnectionIds.includes(id)
      ? state.favoriteConnectionIds.filter((fid) => fid !== id)
      : [...state.favoriteConnectionIds, id];
    if (typeof window !== 'undefined') {
      try { localStorage.setItem('mssql-api-favorite-connections', JSON.stringify(updated)); } catch { /* ignore */ }
    }
    return { favoriteConnectionIds: updated };
  }),
  isFavoriteConnection: (id) => {
    return get().favoriteConnectionIds.includes(id);
  },
}));
