import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { Homework, Lesson } from '../../types/bakalari';
import { LessonDetailsSheet } from './LessonDetailsSheet';

vi.mock('../../stores/dataStore', () => ({
  useDataStore: (select?: (state: unknown) => unknown) => {
    const state = { permanentTimetable: { days: [] }, addTestMark: vi.fn(), updateTestMark: vi.fn(), removeTestMark: vi.fn() };
    return select ? select(state) : state;
  },
}));
vi.mock('../../stores/settingsStore', () => ({
  useSettingsStore: () => ({ t: (key: string) => key }),
}));

const lesson: Lesson = {
  id: 'l1', hourId: 2, subjectId: 'MAT', subjectAbbrev: 'MAT', subjectName: 'Matematika', teacherName: '', teacherAbbrev: '',
  roomId: '', roomAbbrev: '', hasChange: false,
};

const homework: Homework[] = [
  { id: 'h1', subjectId: 'MAT', subjectAbbrev: 'MAT', subjectName: 'Matematika', teacherName: '', content: 'Cvičení 14', date: '', deadline: '2026-12-07', done: false },
  { id: 'h2', subjectId: 'MAT', subjectAbbrev: 'MAT', subjectName: 'Matematika', teacherName: '', content: 'Přinést kalkulačku', date: '', deadline: '2026-12-07', done: false },
];

const render = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(LessonDetailsSheet, {
  lesson, permanent: false, isTopicLoading: false, onClose: () => {}, testSlot: { date: '2026-12-07', hourId: 2 }, ...props,
}));

it('shows the homework description above the mark as test button', () => {
  const html = render({ homework });
  expect(html).toContain('Cvičení 14');
  expect(html).toContain('Přinést kalkulačku');
  expect(html.indexOf('Cvičení 14')).toBeLessThan(html.indexOf('testMarkAdd'));
});

it('leaves the field out when nothing is due', () => {
  expect(render({})).not.toContain('bg-emerald-500/15');
  expect(render({ homework: [] })).not.toContain('bg-emerald-500/15');
});
