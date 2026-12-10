import type { NotificationStatus } from './bridge';

const PENDING_KEY = 'b_notif_intro_pending';

/** Set once the system permission dialog has been shown; Android stops asking after repeated refusals. */
export const NOTIFICATION_ASKED_KEY = 'b_notif_asked';

/** The intro is kept pending until the user answers it, so closing the app in between does not skip it. */
export function markNotificationIntroPending() {
  try {
    localStorage.setItem(PENDING_KEY, 'true');
  } catch {}
}

export function clearNotificationIntro() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {}
}

export function isNotificationIntroPending(): boolean {
  try {
    return localStorage.getItem(PENDING_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Unknown status (a browser, or a plugin error) never shows the screen. */
export function needsNotificationIntro(status: NotificationStatus | null): status is NotificationStatus {
  return status !== null && !status.enabled;
}
