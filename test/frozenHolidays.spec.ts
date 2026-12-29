import {expect, test} from 'vitest';
import {HDate, months} from '@hebcal/hdate';
import {calendar} from '../src/calendar.js';
import {Event} from '../src/event.js';
import {getHolidaysForYearArray, getHolidaysOnDate} from '../src/holidays.js';
import {HolidayEvent} from '../src/HolidayEvent.js';
import {Location} from '../src/location.js';

const pesach = new HDate(15, months.NISAN, 5786);

test('cached holiday events are frozen', () => {
  for (const year of [1, 3761, 5784, 5785, 5786]) {
    const events = getHolidaysForYearArray(year, false);
    expect(events.every(ev => Object.isFrozen(ev))).toBe(true);
  }
  const ev = getHolidaysOnDate(pesach, false)![0];
  expect(() => {
    // @ts-expect-error memo is readonly
    ev.memo = 'changed';
  }).toThrow(TypeError);
  expect(() => {
    // @ts-expect-error emoji is readonly
    ev.emoji = 'changed';
  }).toThrow(TypeError);
  expect(() => {
    // @ts-expect-error alarm is readonly
    ev.alarm = false;
  }).toThrow(TypeError);
  const generic: Event = calendar({start: pesach, end: pesach})[0];
  expect(() => {
    generic.memo = 'changed';
  }).toThrow(TypeError);
});

test('frozen events are fully usable', () => {
  for (const ev of getHolidaysForYearArray(5786, true)) {
    expect(ev.getDate().abs()).toBeGreaterThan(0);
    expect(ev.render('he')).toBeTruthy();
    expect(ev.getEmoji()).toBeTruthy();
    expect(ev.getCategories()).not.toEqual([]);
    ev.url();
  }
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

test('events created for one call are not frozen', () => {
  const events = calendar({
    year: 2026,
    noHolidays: true,
    candlelighting: true,
    sedrot: true,
    omer: true,
    location: Location.lookup('Boston'),
  });
  expect(events.length).toBeGreaterThan(0);
  expect(events.some(ev => Object.isFrozen(ev))).toBe(false);
});
