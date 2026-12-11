import { expect, it } from 'vitest';
import type { Homework, Lesson, TestMark, TimetableDay } from '../types/bakalari';
import { dayWorkload } from './dayWorkload';

const lesson = (hourId: number, changes: Partial<Lesson> = {}): Lesson => ({
  id: `${hourId}`,
  hourId,
  subjectId: 'm',
  subjectAbbrev: 'M',
  subjectName: 'm',
  teacherName: '',
  teacherAbbrev: '',
  roomId: '',
  roomAbbrev: '',
  hasChange: false,
  ...changes,
});

const homework = (deadline: string, changes: Partial<Homework> = {}): Homework => ({
  id: deadline,
  subjectId: 'm',
  subjectAbbrev: 'M',
  subjectName: 'm',
  teacherName: '',
  content: '',
  date: '2026-12-01',
  deadline,
  done: false,
  ...changes,
});

const mark = (date: string, hourId: number): TestMark => ({ id: `${date}-${hourId}`, date, hourId, description: '', createdAt: 0 });

// 2026-12-14 is a Monday, 2026-12-11 the Friday before it.
const monday = (atoms: Lesson[]): TimetableDay => ({ dayOfWeek: 1, dayOfWeekName: 'Pondělí', date: '2026-12-14', atoms });

it('counts the test marks of the day on lessons that take place', () => {
  const canceled = lesson(3, {
    hasChange: true,
    change: { changeType: 'Canceled', typeName: 'Odpadlá hodina', description: '', typeAbbrev: '' } as Lesson['change'],
  });
  const day = monday([lesson(1), lesson(2), canceled]);
  const marks = [mark('2026-12-14', 1), mark('2026-12-14', 2), mark('2026-12-14', 3), mark('2026-12-14', 5), mark('2026-12-15', 1)];
  expect(dayWorkload(day, marks, [], '2026-12-11').tests).toBe(2);
});

it('counts homework due on a later day and on the free days before it', () => {
  const list = [
    homework('2026-12-11'), // due today, not on Monday
    homework('2026-12-13'), // Sunday, due by Monday
    homework('2026-12-14'),
    homework('2026-12-14', { done: true }),
    homework('2026-12-14', { closed: true }),
    homework('2026-12-15'),
  ];
  expect(dayWorkload(monday([lesson(1)]), [], list, '2026-12-11').homework).toBe(2);
});

it('counts only homework due today when the day is today', () => {
  const list = [homework('2026-12-13'), homework('2026-12-14'), homework('2026-12-15')];
  expect(dayWorkload(monday([lesson(1)]), [], list, '2026-12-14').homework).toBe(1);
});

it('returns zero without a dated day', () => {
  expect(dayWorkload(undefined, [mark('2026-12-14', 1)], [homework('2026-12-14')], '2026-12-14')).toEqual({ tests: 0, homework: 0 });
  expect(dayWorkload({ ...monday([lesson(1)]), date: '' }, [], [homework('2026-12-14')], '2026-12-14')).toEqual({ tests: 0, homework: 0 });
});
