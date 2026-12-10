import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { NotificationIntroPage } from './NotificationIntroPage';

vi.mock('../stores/settingsStore', () => ({
  useSettingsStore: () => ({ t: (key: string) => key }),
}));
vi.mock('@capacitor/app', () => ({
  App: { addListener: vi.fn(async () => ({ remove: vi.fn() })) },
}));
vi.mock('../native/bridge', () => ({
  getNotificationStatus: vi.fn(),
  requestNotificationPermission: vi.fn(),
  openSystemSettings: vi.fn(),
}));

const memory = new Map<string, string>();

beforeEach(() => {
  memory.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => void memory.set(key, value),
    removeItem: (key: string) => void memory.delete(key),
  });
});

const render = (status: { enabled: boolean; runtimePermission: boolean }) =>
  renderToStaticMarkup(createElement(NotificationIntroPage, { initialStatus: status as never, onDone: () => {} }));

it('lists every notification kind and the way to continue without them', () => {
  const html = render({ enabled: false, runtimePermission: true });
  for (const key of ['notifyMarks', 'notifyMessages', 'notifyTimetable', 'notifyHomework', 'notifySummary', 'notifIntroCustomize']) {
    expect(html).toContain(key);
  }
  expect(html.indexOf('notificationsAllow')).toBeLessThan(html.indexOf('notifIntroSkip'));
});

it('asks for the permission while Android still shows its dialog', () => {
  expect(render({ enabled: false, runtimePermission: true })).toContain('notificationsAllow');
});

it('opens the system settings once the dialog was already used', () => {
  memory.set('b_notif_asked', 'true');
  const html = render({ enabled: false, runtimePermission: true });
  expect(html).toContain('notificationsOpenSettings');
  expect(html).not.toContain('notificationsAllow');
});

it('opens the system settings when there is no runtime permission to ask', () => {
  expect(render({ enabled: false, runtimePermission: false })).toContain('notificationsOpenSettings');
});
