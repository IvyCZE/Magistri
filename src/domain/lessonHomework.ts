import type { Homework, Lesson, TimetableDay } from '../types/bakalari';
import { getLessonChangeDetails } from './lessonChanges';

function sameSubject(a: Pick<Lesson, 'subjectId' | 'subjectAbbrev'>, b: Pick<Lesson, 'subjectId' | 'subjectAbbrev'>) {
  return Boolean(a.subjectId && a.subjectId === b.subjectId) ||
    Boolean(a.subjectAbbrev && a.subjectAbbrev === b.subjectAbbrev);
}

/**
 * Open homework due on this day for the lesson's subject. Bakaláři gives a deadline
 * date but no hour, so only the first lesson of that subject that day carries the mark
 * (a canceled lesson can't, since nothing is handed in there).
 */
export function homeworkDueInLesson(
  homeworks: readonly Homework[],
  day: Pick<TimetableDay, 'date' | 'dayOfWeek' | 'atoms'> | undefined,
  lesson: Lesson | undefined,
): Homework[] {
  if (!day?.date || !lesson) return [];
  const due = homeworks.filter((homework) =>
    !homework.done && !homework.closed && homework.deadline === day.date && sameSubject(homework, lesson));
  if (!due.length) return [];

  const first = day.atoms
    .filter((atom) => sameSubject(atom, lesson) && getLessonChangeDetails(atom, day).kind !== 'canceled')
    .sort((a, b) => Number(a.hourId) - Number(b.hourId))[0];
  return first && Number(first.hourId) === Number(lesson.hourId) ? due : [];
}
