import assert from 'node:assert/strict';
import test from 'node:test';
import { eventDateTimeOptions } from '../src/eventDateTimeOptions.ts';

const selection = { year: 2026, month: 12, day: 21, hour: 3, minute: 25 };

test('Month timeline crosses December and January in both directions without exposing past months', () => {
  const now = new Date(2026, 11, 22, 3, 26);
  const december = eventDateTimeOptions(now, selection);
  assert.equal(december.monthTimeline[0], 2026 * 12 + 11);
  const januarySlot = december.monthTimeline[december.monthTimeline.indexOf(december.selectedMonth) + 1];
  const january = eventDateTimeOptions(now, {
    ...selection, year: Math.floor(januarySlot / 12), month: januarySlot % 12 + 1,
  });
  assert.equal(january.year, 2027);
  assert.equal(january.month, 1);
  assert.equal(january.days[0], 1);
  const previousSlot = january.monthTimeline[january.monthTimeline.indexOf(january.selectedMonth) - 1];
  const back = eventDateTimeOptions(now, {
    ...selection, year: Math.floor(previousSlot / 12), month: previousSlot % 12 + 1, day: 1,
  });
  assert.equal(back.year, 2026);
  assert.equal(back.month, 12);
  assert.equal(back.day, 22);
  assert.equal(back.days[0], 22);
  assert.equal(back.monthTimeline.indexOf(back.selectedMonth), 0);
});

test('Today excludes past days, hours and minutes, including the current incomplete minute', () => {
  const options = eventDateTimeOptions(new Date(2026, 11, 22, 3, 26, 15), selection, '22.12.2026');
  assert.equal(options.days[0], 22);
  assert.deepEqual(options.months, [12]);
  assert.equal(options.years[0], 2026);
  assert.equal(options.hours[0], 3);
  assert.equal(options.minutes[0], 27);
  assert.equal(options.day, 22);
  assert.equal(options.minute, 27);
});

test('Later hours and future dates retain their full minute and hour ranges', () => {
  const now = new Date(2026, 11, 22, 3, 26);
  const later = eventDateTimeOptions(now, { ...selection, hour: 4 }, '22.12.2026');
  assert.equal(later.minutes[0], 0);
  const tomorrow = eventDateTimeOptions(now, selection, '23.12.2026');
  assert.equal(tomorrow.hours[0], 0);
  assert.equal(tomorrow.minutes[0], 0);
});

test('The last minute of a year advances the earliest available date to the next year', () => {
  const options = eventDateTimeOptions(new Date(2026, 11, 31, 23, 59), selection);
  assert.equal(options.year, 2027);
  assert.equal(options.month, 1);
  assert.equal(options.day, 1);
  assert.equal(options.years[0], 2027);
  assert.equal(options.hours[0], 0);
  assert.equal(options.minutes[0], 0);
  const first = eventDateTimeOptions(new Date(2026, 11, 31, 23, 59), { ...selection, year: 2027, month: 1, day: 1 });
  assert.equal(first.day, 1);
});

test('Month changes respect leap years and clamp days to the available range', () => {
  for (const [year, lastDay] of [[2027, 28], [2028, 29]]) {
    const options = eventDateTimeOptions(new Date(2026, 11, 22), { ...selection, year, month: 2, day: 31 });
    assert.equal(options.day, lastDay);
    assert.equal(options.days.at(-1), lastDay);
    assert.equal(options.days[0], 1);
    assert.equal(options.months[0], 1);
  }
});
