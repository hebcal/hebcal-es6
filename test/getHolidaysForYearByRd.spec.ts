import {expect, test} from 'vitest';
import {HDate, months} from '@hebcal/hdate';
import {
  getHolidaysForYear_,
  getHolidaysForYearArray,
  getHolidaysForYearByRd,
  getHolidaysOnDate,
} from '../src/holidays.js';
import {HolidayEvent} from '../src/HolidayEvent.js';

// Every keviah (60 consecutive years), the range limits, BCE years, and
// Birkat Hachamah years (5769, 5797, and 5461/5993 when it falls in Adar II)
const years = [
  1, 2, 3737, 3759, 3760, 3761, 5461, 5700, 5769, 5771, 5784, 5785, 5786, 5787,
  5797, 5888, 5993, 7141, 32658,
];
for (let y = 5740; y < 5800; y++) years.push(y);

test('string map is the R.D. map with converted keys, in the same order', () => {
  for (const year of years) {
    const rdMap = getHolidaysForYearByRd(year);
    const strMap = getHolidaysForYear_(year);
    expect(strMap.size).toBe(rdMap.size);
    const rdEntries = [...rdMap.entries()];
    const strEntries = [...strMap.entries()];
    for (let i = 0; i < rdEntries.length; i++) {
      const [rd, events] = rdEntries[i];
      const [str, events2] = strEntries[i];
      expect(str).toBe(new HDate(rd).toString());
      expect(events2).toBe(events);
      for (const ev of events) {
        expect(ev.getDate().abs()).toBe(rd);
      }
    }
  }
});

test('getHolidaysForYear_ caches its string map', () => {
  expect(getHolidaysForYear_(5786)).toBe(getHolidaysForYear_(5786));
});

/** getHolidaysForYearArray as implemented before the R.D. map */
function oldHolidaysForYearArray(year: number, il: boolean): HolidayEvent[] {
  const yearMap = getHolidaysForYear_(year);
  const startAbs = HDate.hebrew2abs(year, months.TISHREI, 1);
  const endAbs = HDate.hebrew2abs(year + 1, months.TISHREI, 1) - 1;
  const events: HolidayEvent[] = [];
  for (let absDt = startAbs; absDt <= endAbs; absDt++) {
    const holidays = yearMap.get(new HDate(absDt).toString());
    if (holidays) {
      events.push(...holidays.filter(ev => ev.observedIn(il)));
    }
  }
  return events;
}

test('getHolidaysForYearArray matches the day-by-day walk', () => {
  for (const year of years) {
    if (year === 32658) continue; // year + 1 is out of range for the old walk
    for (const il of [false, true]) {
      expect(getHolidaysForYearArray(year, il)).toEqual(
        oldHolidaysForYearArray(year, il)
      );
    }
  }
});

test('getHolidaysOnDate gives the same answer for every argument type', () => {
  const start = new HDate(1, months.TISHREI, 5785).abs();
  const end = new HDate(1, months.TISHREI, 5788).abs();
  for (const il of [undefined, false, true]) {
    for (let abs = start; abs < end; abs++) {
      const hd = new HDate(abs);
      const expected = getHolidaysForYear_(hd.getFullYear())
        .get(hd.toString())
        ?.filter(ev => il === undefined || ev.observedIn(il));
      expect(getHolidaysOnDate(abs, il)).toEqual(expected);
      expect(getHolidaysOnDate(hd, il)).toEqual(expected);
      expect(
        getHolidaysOnDate(
          new HDate(hd.getDate(), hd.getMonth(), hd.getFullYear()),
          il
        )
      ).toEqual(expected);
      expect(getHolidaysOnDate(hd.greg(), il)).toEqual(expected);
    }
  }
});

test('getHolidaysOnDate across a year boundary and with a fractional R.D.', () => {
  const erevRH = new HDate(29, months.ELUL, 5785).abs();
  // prime the most-recently-used year with 5785, then step into 5786
  expect(getHolidaysOnDate(erevRH)?.map(ev => ev.getDesc())).toEqual([
    'Erev Rosh Hashana',
  ]);
  expect(getHolidaysOnDate(erevRH + 1)?.map(ev => ev.getDesc())).toEqual([
    'Rosh Hashana 5786',
  ]);
  // and back again
  expect(getHolidaysOnDate(erevRH)?.map(ev => ev.getDesc())).toEqual([
    'Erev Rosh Hashana',
  ]);
  const frac = erevRH + 1.5;
  const hd = new HDate(frac);
  const expected = getHolidaysForYear_(hd.getFullYear()).get(hd.toString());
  expect(expected).toBeDefined();
  expect(getHolidaysOnDate(frac)).toEqual(expected);
  expect(getHolidaysOnDate(hd)).toEqual(expected);
});

test('getHolidaysForYearByRd throws for out-of-range years', () => {
  expect(() => getHolidaysForYearByRd(0)).toThrow(
    'Hebrew year 0 out of range 1-32658'
  );
});
