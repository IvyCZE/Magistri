import React from 'react';
import { Calendar, CalendarDays, CheckSquare, ChevronRight, Loader2, PencilLine } from 'lucide-react';
import { useDataStore } from '../../stores/dataStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { LessonCard } from '../common/LessonCard';
import { formatCzechDate, getAppDate, getCurrentTimetableHour, parseTimeToMinutes, getTimetableHourProgress, formatHourTime, getDayOfWeekName } from '../../utils/dateUtils';
import { getHolidayInfo } from '../../utils/holidayUtils';
import { selectTimetableDay } from '../../domain/timetableSelection';
import { homeworkDueInLesson } from '../../domain/lessonHomework';
import { dayWorkload } from '../../domain/dayWorkload';
import { toIsoDate } from '../../domain/time';

export const TimetableWidget: React.FC = () => {
  const {
    actualTimetable,
    permanentTimetable,
    nextWeekTimetable,
    timetable,
    getCachedTimetableWeek,
    testMarks,
    homeworks,
    lastUpdated,
    isTimetableLoading,
    isRefreshing,
  } = useDataStore();
  const { setActiveScreen, t, language } = useSettingsStore();

  // Keep current app date & time reactive to lastUpdated and 60s interval
  const [now, setNow] = React.useState<Date>(() => getAppDate());
  React.useEffect(() => {
    setNow(getAppDate());
    const timer = setInterval(() => setNow(getAppDate()), 60000);
    return () => clearInterval(timer);
  }, [lastUpdated]);

  const todayJs = now.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const isWeekend = todayJs === 0 || todayJs === 6;


  // Show the nearest relevant school day:
  // - If today is a school day and lessons are still ongoing / ahead: show TODAY ("Dnešní rozvrh")
  // - When school has ended for today ("po škole"): switch to TOMORROW ("Zítřejší rozvrh") with tomorrow's date & schedule!
  // - On Friday after school or Saturday: show Monday's date and schedule.
  // - On Sunday: show Monday ("Zítřejší rozvrh")
  const selection = React.useMemo(() => {
    const result = selectTimetableDay(
      now,
      {
        actual: actualTimetable,
        permanent: permanentTimetable,
        nextWeek: nextWeekTimetable,
        browsed: timetable,
        getCachedWeek: getCachedTimetableWeek,
      },
      language,
    );
    if (result.day && !result.day.dayOfWeekName) {
      return { ...result, day: { ...result.day, dayOfWeekName: getDayOfWeekName(result.day.dayOfWeek, language) } };
    }
    return result;
  }, [actualTimetable, permanentTimetable, nextWeekTimetable, timetable, getCachedTimetableWeek, now, language]);

  const todayData = selection.day;
  const isShowingPermanent = selection.isPerm;

  // Base list of all hours defined by school or fallback to 1..8
  const allHours = selection.hours && selection.hours.length > 0
    ? selection.hours
    : [1, 2, 3, 4, 5, 6, 7, 8].map((h) => ({
        id: h,
        caption: `${h}`,
        beginTime: `${7 + h}:00`,
        endTime: `${7 + h}:45`,
      }));

  // Dynamic clever hours: only display hours up to the max scheduled lesson for today
  const effectiveHours = React.useMemo(() => {
    if (!todayData?.atoms || todayData.atoms.length === 0) {
      return [];
    }

    let minHour = Infinity;
    let maxHour = -Infinity;

    todayData.atoms.forEach((atom) => {
      if (atom.hourId < minHour) minHour = atom.hourId;
      if (atom.hourId > maxHour) maxHour = atom.hourId;
    });

    if (!isFinite(minHour) || !isFinite(maxHour)) {
      return [];
    }

    // Clip strictly to the scheduled range: "0. hodina" (or any other edge hour
    // the school defines but never schedules) shows only when a lesson really
    // sits in it.
    return allHours.filter((h) => h.id >= minHour && h.id <= maxHour);
  }, [todayData, allHours]);

  const currentHour = React.useMemo(() => {
    if (!selection.isToday || isWeekend) return undefined;
    return getCurrentTimetableHour(effectiveHours, now);
  }, [selection.isToday, isWeekend, effectiveHours, now]);

  const hourProgress = React.useMemo(() => {
    return getTimetableHourProgress(currentHour, now);
  }, [currentHour, now]);

  const widgetScrollRef = React.useRef<HTMLDivElement>(null);
  const lastWidgetScrollKey = React.useRef<string>('');

  React.useEffect(() => {
    if (!todayData || effectiveHours.length === 0) return;

    // Resolve active hour and next hour
    let activeHour: (typeof effectiveHours)[0] | undefined;
    let nextHour: (typeof effectiveHours)[0] | undefined;

    if (selection.isToday && !isWeekend) {
      const nowMin = now.getHours() * 60 + now.getMinutes();

      // Check if we are currently inside an ongoing lesson
      const ongoingIdx = effectiveHours.findIndex((h) => {
        const b = parseTimeToMinutes(h.beginTime);
        const e = parseTimeToMinutes(h.endTime);
        return b !== null && e !== null && nowMin >= b && nowMin <= e;
      });

      if (ongoingIdx >= 0) {
        // Ongoing lesson: show ongoing lesson + next upcoming lesson
        activeHour = effectiveHours[ongoingIdx];
        nextHour = effectiveHours[ongoingIdx + 1];
      } else {
        // Not in lesson: break between lessons or before school
        // When it's a break, show the 2 upcoming lessons
        const upcomingIdx = effectiveHours.findIndex((h) => {
          const b = parseTimeToMinutes(h.beginTime);
          return b !== null && nowMin < b;
        });

        if (upcomingIdx >= 0) {
          activeHour = effectiveHours[upcomingIdx];
          nextHour = effectiveHours[upcomingIdx + 1];
        } else {
          // School is over for today
          activeHour = effectiveHours[effectiveHours.length - 1];
        }
      }
    } else {
      activeHour = effectiveHours[0];
      nextHour = effectiveHours[1];
    }

    if (!activeHour) return;

    const scrollKey = `${todayData.date || todayData.dayOfWeek}_${activeHour.id}`;
    if (lastWidgetScrollKey.current === scrollKey) return;

    const timer = setTimeout(() => {
      if (!widgetScrollRef.current) return;
      const container = widgetScrollRef.current;
      const activeCard = container.querySelector(
        `[data-widget-hour="${activeHour.id}"]`
      ) as HTMLElement | null;
      const nextCard = nextHour
        ? (container.querySelector(`[data-widget-hour="${nextHour.id}"]`) as HTMLElement | null)
        : null;

      if (activeCard) {
        const containerWidth = container.clientWidth;
        const currentScroll = container.scrollLeft;

        const aLeft = activeCard.offsetLeft;
        const aRight = aLeft + activeCard.offsetWidth;

        const nRight = nextCard ? nextCard.offsetLeft + nextCard.offsetWidth : aRight;

        // Check if both target lessons are already 100% visible
        const isBothVisible = aLeft >= currentScroll && nRight <= currentScroll + containerWidth;

        if (isBothVisible) {
          lastWidgetScrollKey.current = scrollKey;
          return;
        }

        // Align activeCard near the left (12px margin), so both target lessons are side-by-side in full view
        const targetScroll = Math.max(0, aLeft - 12);

        if (Math.abs(targetScroll - currentScroll) > 4) {
          container.scrollTo({
            left: targetScroll,
            behavior: 'smooth',
          });
        }
        lastWidgetScrollKey.current = scrollKey;
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [selection.isToday, isWeekend, currentHour, todayData, effectiveHours, now]);

  const shownHoliday = React.useMemo(() => {
    return todayData ? getHolidayInfo(todayData) : getHolidayInfo(now);
  }, [todayData, now]);

  const dayName = todayData ? getDayOfWeekName(todayData.dayOfWeek ?? todayData.dayOfWeekName, language) : '';
  const heading = selection.isToday ? t('todayTimetable')
    : selection.isTomorrow ? t('tomorrowTimetable')
    : dayName || t('upcomingTimetable');
  const shortDate = formatCzechDate(todayData?.date, 'short', language);
  const headingDate = language === 'cs' && (selection.isToday || selection.isTomorrow)
    ? shortDate.replace(/\s+/g, '')
    : shortDate;
  const workload = React.useMemo(
    () => dayWorkload(todayData, testMarks, homeworks, toIsoDate(now)),
    [todayData, testMarks, homeworks, now],
  );
  const showWorkload = Boolean(todayData?.date) && effectiveHours.length > 0 && (workload.tests > 0 || workload.homework > 0);

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-base sm:text-lg font-bold font-display text-m3-on-surface">
            {heading}{headingDate && <> <span className="whitespace-nowrap">({headingDate})</span></>}
            {showWorkload && (
              <span className="ml-3 inline-flex items-center gap-2.5 whitespace-nowrap align-middle text-sm font-bold">
                {workload.tests > 0 && (
                  <span className="inline-flex items-center gap-0.5" title={t('dayTests')} aria-label={`${t('dayTests')}: ${workload.tests}`}>
                    {workload.tests}<PencilLine aria-hidden="true" className="size-3.5" />
                  </span>
                )}
                {workload.homework > 0 && (
                  <span className="inline-flex items-center gap-0.5" title={t('homework')} aria-label={`${t('homework')}: ${workload.homework}`}>
                    {workload.homework}<CheckSquare aria-hidden="true" className="size-3.5" />
                  </span>
                )}
              </span>
            )}
          </h3>
          {isTimetableLoading || isRefreshing ? (
            <Loader2 aria-hidden="true" className="size-3 shrink-0 animate-spin text-m3-primary" />
          ) : isShowingPermanent && !shownHoliday.isHoliday && (
            <span className="rounded-full bg-m3-primary-container px-2.5 py-0.5 text-xs font-semibold text-m3-on-primary-container font-display">
              {t('permanentScheduleShort')}
            </span>
          )}
        </div>

        {/* Direct Link to Full Timetable Screen */}
        <button
          onClick={() => setActiveScreen('timetable')}
          className="shrink-0 text-xs font-bold text-m3-primary hover:underline flex items-center gap-0.5 font-display m3-pressable py-1 px-2 rounded-full hover:bg-m3-primary/10 transition-colors"
        >
          <span>{t('timetable')}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Single Horizontal Row for Selected Day's Timetable */}
      <div className="p-3 sm:p-3.5 rounded-m3-2xl bg-m3-surface-container shadow-xs touch-pan-x touch-pan-y">
        {todayData && effectiveHours.length > 0 ? (
          <div ref={widgetScrollRef} className="relative flex items-center gap-2 touch-scroll-x pb-0.5 no-scrollbar">
            {effectiveHours.map((hour) => {
              const lesson = todayData.atoms?.find((a) => Number(a.hourId) === Number(hour.id));
              const isHourCurrent = selection.isToday && Number(currentHour?.id) === Number(hour.id);
              const hourNum = (hour.caption || `${hour.id}`).replace(/\.$/, '');
              const timeRange = hour.beginTime && hour.endTime
                ? `${formatHourTime(hour.beginTime)} - ${formatHourTime(hour.endTime)}`
                : formatHourTime(hour.beginTime || hour.endTime);
              return (
                <div key={hour.id} data-widget-hour={hour.id} className="relative flex flex-col items-center gap-1 shrink-0">
                  <span
                    className={`text-[10px] font-bold leading-none font-display transition-colors whitespace-nowrap ${
                      isHourCurrent ? 'text-m3-primary font-black' : 'text-m3-on-surface-variant/70'
                    }`}
                  >
                    {timeRange ? `${hourNum}. ${timeRange}` : `${hourNum}.`}
                  </span>
                  <div className="relative">
                    <LessonCard
                      lesson={lesson}
                      day={todayData}
                      hour={hour}
                      variant="widget"
                      isOngoing={isHourCurrent}
                      testMark={!isShowingPermanent && todayData ? testMarks.find((m) => m.date === todayData.date && Number(m.hourId) === Number(hour.id)) || null : null}
                      homework={!isShowingPermanent ? homeworkDueInLesson(homeworks, todayData, lesson) : undefined}
                      onClick={() => setActiveScreen('timetable')}
                    />

                    {/* Straight vertical timeline indicator for active hour on widget */}
                    {isHourCurrent && (
                      <div
                        className="absolute top-0 bottom-0 z-30 pointer-events-none -translate-x-1/2"
                        style={{
                          left: `clamp(6px, ${hourProgress * 100}%, calc(100% - 6px))`,
                        }}
                      >
                        <div className="w-[2px] h-full bg-m3-primary shadow-xs" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : isTimetableLoading ? (
          <div className="py-6 flex flex-col items-center justify-center text-center gap-2 text-m3-on-surface-variant">
            <Loader2 className="w-6 h-6 animate-spin text-m3-primary" />
            <span className="text-xs font-medium text-m3-on-surface-variant/70">
              {t('loading')}
            </span>
          </div>
        ) : shownHoliday.isHoliday ? (
          <div
            onClick={() => setActiveScreen('timetable')}
            className="w-full h-[74px] sm:h-[80px] rounded-m3-xl px-4 sm:px-6 flex items-center justify-between gap-3 cursor-pointer transition-all select-none shadow-xs group bg-gradient-to-r from-sky-500/15 via-sky-500/10 to-sky-500/5 hover:bg-sky-500/20"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform bg-sky-500/20 text-sky-600 dark:text-sky-400">
                <CalendarDays className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/25 text-sky-700 dark:text-sky-300">
                    {shownHoliday.badgeLabel}
                  </span>
                  <span className="text-xs font-medium text-m3-on-surface-variant/80 hidden sm:inline">
                    {t('dayOffNotice')}
                  </span>
                </div>
                <h4 className="text-sm sm:text-base font-black font-display text-m3-on-surface truncate mt-0.5">
                  {shownHoliday.title}
                </h4>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 flex flex-col items-center justify-center text-center gap-1 text-m3-on-surface-variant">
            <Calendar className="w-7 h-7 text-m3-on-surface-variant/40" />
            <span className="text-xs font-semibold">
              {selection.isTomorrow ? t('noLessonsTomorrow') : t('noLessonsToday')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
