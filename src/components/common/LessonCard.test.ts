import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { Homework, Lesson } from '../../types/bakalari';
import { LessonCard } from './LessonCard';

vi.mock('../../stores/dataStore', () => ({
  useDataStore: (select: (state: unknown) => unknown) => select({ teachers: [], permanentTimetable: { days: [] } }),
}));
vi.mock('../../stores/authStore', () => ({
  useAuthStore: (select: (state: unknown) => unknown) => select({ user: { className: '' } }),
}));
vi.mock('../../stores/settingsStore', () => ({
  useSettingsStore: (select: (state: unknown) => unknown) => select({ t: (key: string) => key }),
}));

const lesson = (changes: Partial<Lesson> = {}): Lesson => ({
  id: 'l1',
  hourId: 2,
  subjectId: 'MAT',
  subjectAbbrev: 'MAT',
  subjectName: 'Matematika',
  teacherName: 'Mgr. Dvořák',
  teacherAbbrev: 'Dvo',
  roomId: 'U08',
  roomAbbrev: '108',
  hasChange: false,
  ...changes,
});

const homework: Homework[] = [{
  id: 'h1', subjectId: 'MAT', subjectAbbrev: 'MAT', subjectName: 'Matematika', teacherName: '',
  content: 'Cvičení 14', date: '2026-12-01', deadline: '2026-12-07', done: false,
}];

const render = (props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(LessonCard, { lesson: lesson(), variant: 'matrix', ...props }));

it('tints a lesson with open homework emerald and adds the homework icon', () => {
  const html = render({ homework });
  expect(html).toContain('bg-emerald-500/15');
  expect(html).toContain('lucide-square-check-big');
  expect(render({})).not.toContain('emerald');
});

it('lets a timetable change keep its amber tint while still showing the homework icon', () => {
  const change = { changeType: 'RoomChanged', description: 'Přesun do VT2', typeName: 'Změna místnosti' } as Lesson['change'];
  const html = render({ lesson: lesson({ hasChange: true, change }), homework });
  expect(html).toContain('bg-amber-500/15');
  expect(html).not.toContain('bg-emerald-500/15');
  expect(html).toContain('lucide-square-check-big');
});

it('uses amber for room changes and added lessons', () => {
  const room = { changeType: 'RoomChanged', description: 'Přesun do VT2', typeName: 'Změna místnosti' } as Lesson['change'];
  const added = { changeType: 'Added', description: 'Přidáno', typeName: 'Přidaná hodina' } as Lesson['change'];
  for (const change of [room, added]) {
    const html = render({ lesson: lesson({ hasChange: true, change }) });
    expect(html).toContain('bg-amber-500/15');
    expect(html).not.toMatch(/sky-|emerald-/);
  }
});

it('shows the homework badge and assignment in the full card', () => {
  const html = render({ homework, variant: 'full' });
  expect(html).toContain('bg-emerald-500 text-white');
  expect(html).toContain('Cvičení 14');
});
