import {expect, test} from 'vitest';
import {HDate, months} from '@hebcal/hdate';
import {getStartAndEnd} from '../src/getStartAndEnd.js';

test('getStartAndEnd-2digit', () => {
  const [start, end] = getStartAndEnd({year: 88});
  expect(start).toBe(31777);
  expect(end).toBe(32142);
});

test('getStartAndEnd-hebrew-month', () => {
  // Iyyar 5780 has 29 days: it must end on 29 Iyyar, not on 1 Sivan
  const [start, end] = getStartAndEnd({
    year: 5780,
    isHebrewYear: true,
    month: 'Iyyar',
  });
  expect(start).toBe(new HDate(1, months.IYYAR, 5780).abs());
  expect(end).toBe(new HDate(29, months.IYYAR, 5780).abs());
  expect(new HDate(end + 1).toString()).toBe('1 Sivan 5780');
  // Nisan 5780 has 30 days
  const [start2, end2] = getStartAndEnd({
    year: 5780,
    isHebrewYear: true,
    month: 'Nisan',
  });
  expect(end2 - start2 + 1).toBe(30);
  expect(new HDate(end2).toString()).toBe('30 Nisan 5780');
});

test('getStartAndEnd-throw', () => {
  expect(() => {
    getStartAndEnd({start: new Date(2020, 3, 3)});
  }).toThrow('options.start requires options.end');

  expect(() => {
    getStartAndEnd({end: new Date(2020, 3, 3)});
  }).toThrow('options.start requires options.end');

  expect(() => {
    getStartAndEnd({year: Number.NaN});
  }).toThrow('Invalid year NaN');

  expect(() => {
    getStartAndEnd({year: -55, isHebrewYear: true});
  }).toThrow('Invalid Hebrew year -55');

  expect(() => {
    getStartAndEnd({year: 0, isHebrewYear: true});
  }).toThrow('Invalid Hebrew year 0');
});

test('getStartAndEnd-gregorian-month', () => {
  const april = [
    new HDate(new Date(2026, 3, 1)).abs(),
    new HDate(new Date(2026, 3, 30)).abs(),
  ];
  expect(getStartAndEnd({year: 2026, month: 4})).toEqual(april);
  expect(getStartAndEnd({year: 2026, month: '4'})).toEqual(april);
  expect(getStartAndEnd({year: 2026, month: '04'})).toEqual(april);
  expect(getStartAndEnd({year: 2026, month: undefined})).toEqual(
    getStartAndEnd({year: 2026})
  );
});

test.each(['April', '', '4x', '0', '13', 0, 13, -1, 1.5, Number.NaN])(
  'getStartAndEnd throws for Gregorian month %j',
  month => {
    expect(() => getStartAndEnd({year: 2026, month})).toThrow(
      `Invalid Gregorian month: ${month}`
    );
  }
);

test('getStartAndEnd throws for an out-of-range Hebrew month', () => {
  for (const month of [0, '0', -1, 14]) {
    expect(() => getStartAndEnd({year: 5786, isHebrewYear: true, month})).toThrow(
      `Invalid Hebrew month: ${month}`
    );
  }
});

test('getStartAndEnd throws when start is after end', () => {
  const message = 'options.start (2026-04-05) is after options.end (2026-04-01)';
  const start = new Date(2026, 3, 5);
  const end = new Date(2026, 3, 1);
  expect(() => getStartAndEnd({start, end})).toThrow(new RangeError(message));
  expect(() =>
    getStartAndEnd({start: new HDate(start), end: new HDate(end)})
  ).toThrow(message);
  expect(() =>
    getStartAndEnd({start: new HDate(start).abs(), end: new HDate(end).abs()})
  ).toThrow(message);
  // a single day is fine
  const abs = new HDate(start).abs();
  expect(getStartAndEnd({start, end: start})).toEqual([abs, abs]);
});

test('getStartAndEnd throws when numYears is combined with month', () => {
  const message = 'options.numYears cannot be combined with options.month';
  expect(() => getStartAndEnd({year: 2026, month: 4, numYears: 3})).toThrow(
    new TypeError(message)
  );
  expect(() =>
    getStartAndEnd({year: 5786, isHebrewYear: true, month: 'Nisan', numYears: 2})
  ).toThrow(message);
  // the default of 1 is harmless
  expect(getStartAndEnd({year: 2026, month: 4, numYears: 1})).toEqual(
    getStartAndEnd({year: 2026, month: 4})
  );
});

test('getStartAndEnd throws for negative numYears', () => {
  for (const isHebrewYear of [false, true]) {
    expect(() => getStartAndEnd({year: 5786, isHebrewYear, numYears: -1})).toThrow(
      new RangeError('Invalid options.numYears -1')
    );
  }
});
