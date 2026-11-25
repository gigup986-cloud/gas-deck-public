/**
 * In-app notification inbox (bell icon). Order status changes post here.
 * Remote push (FCM/APNs) is wired in the backend phase — see README.
 */
import { create } from 'zustand';

import { ENV, isDemoSessionToken } from '@/config/env';
import { api } from '@/services/http';
import type { AppNotification } from '@/types/domain';
import { makeId } from '@/utils/dates';

import { useSessionStore } from './sessionStore';

function isLiveMode(): boolean {
  const token = useSessionStore.getState().token;
  return !ENV.useMocks && !isDemoSessionToken(token);
}

type NotificationsState = {
  items: AppNotification[];
  push: (n: Omit<AppNotification, 'id' | 'at' | 'read'>) => void;
  fetchNotifications: () => Promise<void>;
  markRead: (id: string) => void;
  markAllRead: () => void;
  reset: () => void;
};

const seed = (): AppNotification[] =>
  ENV.useMocks
    ? [
        {
          id: 'n_welcome',
          title: 'Welcome to Gas Deck',
          body: 'Refills from verified merchants near you, delivered in about 5–10 minutes.',
          at: new Date(Date.now() - 2 * 3600_000).toISOString(),
          read: false,
        },
      ]
    : [];

export const useNotificationsStore = create<NotificationsState>()((set) => ({
  items: seed(),
  push: (n) =>
    set((s) => ({ items: [{ ...n, id: makeId('n'), at: new Date().toISOString(), read: false }, ...s.items].slice(0, 50) })),
  fetchNotifications: async () => {
    if (!isLiveMode()) return;
    try {
      const items = await api<AppNotification[]>('/api/notifications');
      set({ items: Array.isArray(items) ? items : [] });
    } catch {
      /* keep current items on transient failure */
    }
  },
  markRead: (id) => {
    set((s) => ({ items: s.items.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
    if (isLiveMode()) {
      api(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }).catch(() => undefined);
    }
  },
  markAllRead: () => {
    set((s) => ({ items: s.items.map((n) => ({ ...n, read: true })) }));
    if (isLiveMode()) {
      api('/api/notifications/read-all', { method: 'POST' }).catch(() => undefined);
    }
  },
  reset: () => set({ items: seed() }),
}));

export function useUnreadCount(): number {
  return useNotificationsStore((s) => s.items.filter((n) => !n.read).length);
}
