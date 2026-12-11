import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Homework, Lesson, TestMark, TimetableData } from '../../types/bakalari';
import { TimetableWidget } from './TimetableWidget';

const lesson = (hourId: number, subject: string): Lesson => ({
  id: `${hourId}`, hourId, subjectId: subject, subjectAbbrev: subject, subjectName: subject,
  teacherName: '', teacherAbbrev: '', roomId: '', roomAbbrev: '', hasChange: false,
});

// 2026-12-10 is a Thursday.
const timetable: TimetableData = {
  hours: [
    { id: 1, caption: '1', beginTime: '8:00', endTime: '8:45' },
    { id: 2, caption: '2', beginTime: '8:55', endTime: '9:40' },
  ],
  days: [
    { dayOfWeek: 4, dayOfWeekName: 'Čtvrtek', date: '2026-12-10', atoms: [lesson(1, 'MAT'), lesson(2, 'CJ')] },
    { dayOfWeek: 5, dayOfWeekName: 'Pátek', date: '2026-12-11', atoms: [lesson(1, 'FY')] },
  ],
};

const homework = (deadline: string): Homework => ({
  id: deadline, subjectId: 'MAT', subjectAbbrev: 'MAT', subjectName: 'MAT', teacherName: '', content: '', date: '2026-12-01', deadline, done: false,
});

const state = {
  actualTimetable: timetable,
  permanentTimetable: { hours: [], days: [] },
  nextWeekTimetable: null,
  timetable,
  getCachedTimetableWeek: () => null,
  testMarks: [] as TestMark[],
  homeworks: [] as Homework[],
  lastUpdated: 0,
  isTimetableLoading: false,
  isRefreshing: false,
  teachers: [],
};

vi.mock('../../stores/dataStore', () => ({
  useDataStore: (select?: (s: unknown) => unknown) => (select ? select(state) : state),
}));
vi.mock('../../stores/authStore', () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ user: { className: '' } }),
}));
vi.mock('../../stores/settingsStore', () => {
  const settings = { t: (key: string) => key, language: 'cs', setActiveScreen: () => {} };
  return { useSettingsStore: (select?: (s: unknown) => unknown) => (select ? select(settings) : settings) };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 10, 8, 30));
});
afterEach(() => {
  vi.useRealTimers();
  state.testMarks = [];
  state.homeworks = [];
});

const heading = () => renderToStaticMarkup(createElement(TimetableWidget)).match(/<h3[^>]*>(.*?)<\/h3>/)?.[1] ?? '';

it('shows the test and homework counts of the shown day after the date', () => {
  state.testMarks = [{ id: 't1', date: '2026-12-10', hourId: 2, description: '', createdAt: 0 }];
  state.homeworks = [homework('2026-12-10'), homework('2026-12-10'), homework('2026-12-11')];
  const html = heading();
  expect(html).toContain('aria-label="dayTests: 1"');
  expect(html).toContain('aria-label="homework: 2"');
  expect(html).toContain('lucide-pencil-line');
  expect(html).toContain('lucide-square-check-big');
  expect(html.indexOf('(10.12.)')).toBeLessThan(html.indexOf('dayTests'));
});

it('leaves out a count that is zero, and both when nothing is due', () => {
  state.homeworks = [homework('2026-12-10')];
  const html = heading();
  expect(html).not.toContain('dayTests');
  expect(html).not.toContain('lucide-pencil-line');
  expect(html).toContain('aria-label="homework: 1"');

  state.homeworks = [];
  const empty = heading();
  expect(empty).not.toContain('lucide-pencil-line');
  expect(empty).not.toContain('lucide-square-check-big');
});

it('switches the counts to the next day once school is over', () => {
  vi.setSystemTime(new Date(2026, 11, 10, 12, 0));
  state.homeworks = [homework('2026-12-10'), homework('2026-12-11')];
  const html = heading();
  expect(html).toContain('tomorrowTimetable');
  expect(html).toContain('aria-label="homework: 1"');
});
