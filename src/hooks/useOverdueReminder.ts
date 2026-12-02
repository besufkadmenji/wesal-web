"use client";

import { useOverdueContracts } from "@/hooks/useContracts";
import { useMe } from "@/hooks/useMe";
import { useCallback, useMemo, useSyncExternalStore } from "react";

const STORAGE_KEY = "wesal:dismissed-overdue-contracts";
const EMPTY = "[]";
const listeners = new Set<() => void>();
// Fallback when sessionStorage is unavailable (e.g. blocked storage).
let memory = EMPTY;

const readDismissed = (): string => {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? EMPTY;
  } catch {
    return memory;
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const parse = (raw: string): string[] => {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
};

/**
 * 1amdj41mqxk: the overdue pop-up is a reminder. Once the user closes it, or
 * opens that contract's details, it stays closed for that contract for the
 * rest of this browser session. The next overdue contract, if any, still
 * gets its own reminder.
 */
export const useOverdueReminder = () => {
  const { isLoggedIn } = useMe();
  const overdue = useOverdueContracts(isLoggedIn);
  const raw = useSyncExternalStore(subscribe, readDismissed, () => EMPTY);
  const dismissed = useMemo(() => new Set(parse(raw)), [raw]);
  const contract = isLoggedIn
    ? overdue.data?.find((item) => !dismissed.has(item.id))
    : undefined;

  const dismiss = useCallback((contractId: string) => {
    const next = new Set(parse(readDismissed()));
    next.add(contractId);
    memory = JSON.stringify([...next]);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, memory);
    } catch {
      // Kept in memory for this page instead.
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { contract, dismiss, overdue };
};
