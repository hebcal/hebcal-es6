import {expect, test} from 'vitest';
import {HDate} from '@hebcal/hdate';
import {getHolidaysOnDate} from '../src/holidays.js';
import {isYomTov} from '../src/isYomTov.js';

// isYomTov() hard-codes which days are Yom Tov instead of consulting
// staticHolidays.ts. Make sure the two never drift apart.
function mismatches(il: boolean): string[] {
  const bad: string[] = [];
  const start = new HDate(1, 'Tishrei', 5600).abs();
  const end = new HDate(1, 'Tishrei', 6200).abs();
  for (let abs = start; abs < end; abs++) {
    const hd = new HDate(abs);
    const events = getHolidaysOnDate(abs, il) ?? [];
    const chag = events.some(ev => ev.hasFlag('CHAG'));
    if (isYomTov(hd, il) !== chag) {
      bad.push(`${hd} chag=${chag}`);
    }
    // isAssurBemlacha() relies on candle-lighting days being exactly
    // the days before a Yom Tov (ignoring Shabbat).
    const candles = events.some(ev =>
      ev.hasAnyFlag('LIGHT_CANDLES', 'LIGHT_CANDLES_TZEIS')
    );
    if (isYomTov(hd.next(), il) !== candles) {
      bad.push(`${hd} candles=${candles}`);
    }
  }
  return bad;
}

test('isYomTov matches CHAG flag (Diaspora)', () => {
  expect(mismatches(false)).toEqual([]);
});

test('isYomTov matches CHAG flag (Israel)', () => {
  expect(mismatches(true)).toEqual([]);
});
