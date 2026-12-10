import React, { useCallback, useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Bell, CalendarClock, Calendar, CheckSquare, GraduationCap, MessageSquare } from 'lucide-react';
import { useSettingsStore } from '../stores/settingsStore';
import {
  NotificationStatus,
  getNotificationStatus,
  openSystemSettings,
  requestNotificationPermission,
} from '../native/bridge';
import { NOTIFICATION_ASKED_KEY } from '../native/notificationIntro';
import { TranslationKey } from '../i18n/translations';
import { groupRadius } from '../utils/groupRadius';

const ITEMS: Array<{ labelKey: TranslationKey; descKey: TranslationKey; icon: React.ComponentType<{ className?: string }> }> = [
  { labelKey: 'notifyMarks', descKey: 'notifIntroMarks', icon: GraduationCap },
  { labelKey: 'notifyMessages', descKey: 'notifIntroMessages', icon: MessageSquare },
  { labelKey: 'notifyTimetable', descKey: 'notifIntroTimetable', icon: Calendar },
  { labelKey: 'notifyHomework', descKey: 'notifIntroHomework', icon: CheckSquare },
  { labelKey: 'notifySummary', descKey: 'notifIntroSummary', icon: CalendarClock },
];

interface NotificationIntroPageProps {
  initialStatus: NotificationStatus;
  /** Called once the user has answered: notifications are on, or they chose to go on without them. */
  onDone: () => void;
}

/** Shown once after signing in, only while notifications are off. */
export const NotificationIntroPage: React.FC<NotificationIntroPageProps> = ({ initialStatus, onDone }) => {
  const { t } = useSettingsStore();
  const [status, setStatus] = useState<NotificationStatus>(initialStatus);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(false);

  const refresh = useCallback(() => {
    void getNotificationStatus().then((next) => {
      if (!next) return;
      setStatus(next);
      if (next.enabled) onDone();
    });
  }, [onDone]);

  useEffect(() => {
    // The user may switch notifications on in the Android settings and come back.
    const listener = CapacitorApp.addListener('resume', refresh);
    return () => {
      void listener.then((l) => l.remove());
    };
  }, [refresh]);

  const canAsk = status.runtimePermission && localStorage.getItem(NOTIFICATION_ASKED_KEY) !== 'true';

  const handleAllow = async () => {
    if (busy) return;
    if (!canAsk) {
      await openSystemSettings('notifications');
      return;
    }
    localStorage.setItem(NOTIFICATION_ASKED_KEY, 'true');
    setBusy(true);
    const next = await requestNotificationPermission();
    setBusy(false);
    if (next) setStatus(next);
    if (next?.enabled) onDone();
    else setRefused(true);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-m3-surface text-m3-on-surface safe-top safe-bottom safe-x">
      <div className="flex-1 overflow-y-auto px-5 pt-10 pb-4">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-m3-primary-container text-m3-on-primary-container shadow-2xs">
              <Bell className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-extrabold font-display leading-tight text-m3-on-surface">{t('notifIntroTitle')}</h1>
            <p className="text-sm font-medium leading-relaxed text-m3-on-surface-variant">{t('notifIntroLead')}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            {ITEMS.map(({ labelKey, descKey, icon: Icon }, index) => (
              <div
                key={labelKey}
                className={'flex items-center gap-3.5 bg-m3-surface-container p-4 shadow-xs ' + groupRadius(index, ITEMS.length)}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-m3-primary-container text-m3-on-primary-container">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-extrabold font-display leading-tight text-m3-on-surface">{t(labelKey)}</p>
                  <p className="mt-0.5 text-xs leading-snug text-m3-on-surface-variant">{t(descKey)}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="px-1 text-xs leading-relaxed text-m3-on-surface-variant">{t('notifIntroCustomize')}</p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col gap-2 px-5 pb-5 pt-2">
        {refused && !canAsk && (
          <p role="status" className="px-1 text-center text-xs font-medium text-m3-on-surface-variant">{t('notifIntroRefused')}</p>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleAllow()}
          className="w-full rounded-full bg-m3-primary px-5 py-3.5 text-sm font-bold font-display text-m3-on-primary shadow-xs m3-pressable disabled:opacity-60"
        >
          {canAsk ? t('notificationsAllow') : t('notificationsOpenSettings')}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="w-full rounded-full px-5 py-3 text-sm font-bold font-display text-m3-primary m3-pressable"
        >
          {t('notifIntroSkip')}
        </button>
      </div>
    </div>
  );
};
