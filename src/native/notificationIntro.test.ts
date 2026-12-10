import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearNotificationIntro,
  isNotificationIntroPending,
  markNotificationIntroPending,
  needsNotificationIntro,
} from './notificationIntro';

const memory = new Map<string, string>();

beforeEach(() => {
  memory.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => void memory.set(key, value),
    removeItem: (key: string) => void memory.delete(key),
  });
});

describe('needsNotificationIntro', () => {
  const status = { enabled: false, runtimePermission: true } as never;

  it('shows the screen only when notifications are known to be off', () => {
    expect(needsNotificationIntro(status)).toBe(true);
    expect(needsNotificationIntro({ ...(status as object), enabled: true } as never)).toBe(false);
  });

  it('never shows it when the status is unknown (browser or plugin error)', () => {
    expect(needsNotificationIntro(null)).toBe(false);
  });
});

describe('pending flag', () => {
  it('stays set until it is cleared', () => {
    expect(isNotificationIntroPending()).toBe(false);
    markNotificationIntroPending();
    expect(isNotificationIntroPending()).toBe(true);
    clearNotificationIntro();
    expect(isNotificationIntroPending()).toBe(false);
  });

  it('does not throw when storage is unavailable', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      removeItem: () => { throw new Error('denied'); },
    });
    expect(() => markNotificationIntroPending()).not.toThrow();
    expect(() => clearNotificationIntro()).not.toThrow();
    expect(isNotificationIntroPending()).toBe(false);
  });
});
