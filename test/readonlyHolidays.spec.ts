import {expect, test} from 'vitest';
import {
  HDate,
  flags,
  getHolidaysOnDate,
  HolidayEvent,
  months,
} from '../src/index.js';

const pesach = new HDate(15, months.NISAN, 5786);

test('memo, emoji and alarm are readonly in TypeScript only', () => {
  const ev = new HolidayEvent(pesach, 'Test', flags.CHAG, {memo: 'original'});
  expect(ev.memo).toBe('original');
  // `npm run check:types` fails if any of these stops being an error
  // @ts-expect-error memo is readonly
  ev.memo = 'changed';
  // @ts-expect-error emoji is readonly
  ev.emoji = '🫓';
  // @ts-expect-error alarm is readonly
  ev.alarm = false;
  expect([ev.memo, ev.emoji, ev.alarm]).toEqual(['changed', '🫓', false]);
});

test('cached holiday events are not frozen', () => {
  // hebcal.com overrides url() on events from calendar()
  const ev = getHolidaysOnDate(pesach, false)![0];
  expect(Object.isFrozen(ev)).toBe(false);
  expect(Object.isExtensible(ev)).toBe(true);
});

test('changing the array from getHolidaysOnDate() does not affect the cache', () => {
  for (const il of [undefined, false, true]) {
    const before = getHolidaysOnDate(pesach, il)!;
    const size = before.length;
    before.length = 0;
    expect(getHolidaysOnDate(pesach, il)).toHaveLength(size);
  }
});

test('README: copy a holiday event to change it', () => {
  const ev = getHolidaysOnDate(pesach, false)![0];
  const copy = Object.assign(Object.create(Object.getPrototypeOf(ev)), ev, {
    memo: 'Seder at 7pm',
  });
  expect(copy).toBeInstanceOf(HolidayEvent);
  expect(copy.memo).toBe('Seder at 7pm');
  expect(copy.render('en')).toBe('Pesach I');
  expect(getHolidaysOnDate(pesach, false)![0].memo).toBeUndefined();
});
