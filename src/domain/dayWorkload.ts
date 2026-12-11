import type { Homework, TestMark, TimetableDay } from '../types/bakalari';
import { getLessonChangeDetails } from './lessonChanges';

export interface DayWorkload {
  tests: number;
  homework: number;
}

/**
 * Tests and open homework waiting on a shown school day. When the day is a later one, homework
 * due on the free days before it (after today) counts for it too, because it has to be done by
 * then; this matches the after-school summary notification.
 */
export function dayWorkload(
  day: Pick<TimetableDay, 'date' | 'dayOfWeek' | 'atoms'> | undefined,
  testMarks: readonly TestMark[],
  homeworks: readonly Homework[],
  today: string,
): DayWorkload {
  const date = day?.date?.slice(0, 10);
  if (!day || !date) return { tests: 0, homework: 0 };

  const tests = testMarks.filter((mark) => {
    if (mark.date !== date) return false;
    const lesson = day.atoms.find((atom) => Number(atom.hourId) === Number(mark.hourId));
    return Boolean(lesson) && getLessonChangeDetails(lesson!, day).kind !== 'canceled';
  }).length;

  const homework = homeworks.filter((task) => {
    if (task.done || task.closed) return false;
    const deadline = task.deadline?.slice(0, 10);
    if (!deadline) return false;
    return date === today ? deadline === today : deadline > today && deadline <= date;
  }).length;

  return { tests, homework };
}
