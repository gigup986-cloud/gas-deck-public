/**
 * Clears every user-scoped store. Called on log out and account deletion so
 * one person's data never leaks into the next session on a shared phone.
 */
import { useAddressStore } from './addressStore';
import { useMerchantStore } from './merchantStore';
import { useNotificationsStore } from './notificationsStore';
import { useOrdersStore } from './ordersStore';
import { useRefillStore } from './refillStore';
import { useSessionStore } from './sessionStore';

export function signOutEverywhere() {
  useRefillStore.getState().reset();
  useOrdersStore.getState().reset();
  useAddressStore.getState().reset();
  useNotificationsStore.getState().reset();
  useMerchantStore.getState().reset();
  useSessionStore.getState().signOut();
}
