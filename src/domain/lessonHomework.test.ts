import { expect, it } from 'vitest';
import type { Homework, Lesson, TimetableDay } from '../types/bakalari';
import { homeworkDueInLesson } from './lessonHomework';

const lesson = (hourId: number, subjectId: string, changes: Partial<Lesson> = {}): Lesson => ({
  id: `${hourId}`,
  hourId,
  subjectId,
  subjectAbbrev: subjectId.toUpperCase(),
  subjectName: subjectId,
  teacherName: '',
  teacherAbbrev: '',
  roomId: '',
  roomAbbrev: '',
  hasChange: false,
  ...changes,
});

const homework = (changes: Partial<Homework> = {}): Homework => ({
  id: 'h1',
  subjectId: 'm',
  subjectAbbrev: 'M',
  subjectName: 'm',
  teacherName: '',
  content: 'Cvičení 4',
  date: '2026-12-01',
  deadline: '2026-12-10',
  done: false,
  ...changes,
});

const day = (atoms: Lesson[]): TimetableDay => ({
  dayOfWeek: 4, dayOfWeekName: 'Čtvrtek', date: '2026-12-10', atoms,
});

it('marks only the first lesson of the subject on the deadline day', () => {
  const first = lesson(2, 'm');
  const second = lesson(3, 'm');
  const other = lesson(1, 'cj');
  const thursday = day([other, first, second]);
  const list = [homework()];
  expect(homeworkDueInLesson(list, thursday, first)).toEqual(list);
  expect(homeworkDueInLesson(list, thursday, second)).toEqual([]);
  expect(homeworkDueInLesson(list, thursday, other)).toEqual([]);
});

it('ignores finished homework and other days', () => {
  const m = lesson(2, 'm');
  const thursday = day([m]);
  expect(homeworkDueInLesson([homework({ done: true })], thursday, m)).toEqual([]);
  expect(homeworkDueInLesson([homework({ closed: true })], thursday, m)).toEqual([]);
  expect(homeworkDueInLesson([homework({ deadline: '2026-12-11' })], thursday, m)).toEqual([]);
});

it('skips a canceled lesson and falls to the next one', () => {
  const canceled = lesson(2, 'm', {
    hasChange: true,
    change: { changeType: 'Canceled', typeName: 'Odpadlá hodina', description: '', typeAbbrev: '' } as Lesson['change'],
  });
  const next = lesson(4, 'm');
  const thursday = day([canceled, next]);
  const list = [homework()];
  expect(homeworkDueInLesson(list, thursday, canceled)).toEqual([]);
  expect(homeworkDueInLesson(list, thursday, next)).toEqual(list);
});

it('matches by abbreviation when a custom task has no subject id', () => {
  const m = lesson(2, 'm');
  const list = [homework({ subjectId: 'M', subjectAbbrev: 'M', isCustom: true })];
  expect(homeworkDueInLesson(list, day([m]), m)).toEqual(list);
});

it('returns nothing without a dated day', () => {
  const m = lesson(2, 'm');
  expect(homeworkDueInLesson([homework()], undefined, m)).toEqual([]);
  expect(homeworkDueInLesson([homework()], { ...day([m]), date: '' }, m)).toEqual([]);
});
