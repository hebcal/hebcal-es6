import {describe, expect, test} from 'vitest';
import {calendarImpl} from '../src/calendar.js';
import {CalOptions} from '../src/CalOptions.js';
import {Event, flags} from '../src/event.js';
import {Location} from '../src/location.js';
import {HDate} from '@hebcal/hdate';
import '../src/locale.js'; // registers he, ashkenazi

/**
 * calendar() skips days with nothing on them when no option can add an event
 * there. That sparse path must produce exactly what visiting every day does.
 */
function key(ev: Event): string {
  return [
    ev.getDate().abs(),
    ev.constructor.name,
    ev.render('en'),
    ev.render('he'),
    JSON.stringify(ev),
  ].join('|');
}

function expectSame(options: CalOptions) {
  const sparse = calendarImpl(options, true).map(key);
  const dense = calendarImpl(options, false).map(key);
  expect(sparse).toEqual(dense);
}

const variants: Record<string, CalOptions> = {
  default: {},
  il: {il: true},
  mevarchim: {shabbatMevarchim: true},
  mevarchimIL: {shabbatMevarchim: true, il: true},
  molad: {molad: true},
  yomKippurKatan: {yomKippurKatan: true, behab: true},
  noHolidaysYKK: {noHolidays: true, yomKippurKatan: true},
  suppressed: {
    noRoshChodesh: true,
    noModern: true,
    noMinorFast: true,
    noSpecialShabbat: true,
    shabbatMevarchim: true,
  },
  userMask: {mask: flags.ROSH_CHODESH | flags.SHABBAT_MEVARCHIM},
  hebrewLocale: {locale: 'he', shabbatMevarchim: true},
  ashkenazi: {locale: 'ashkenazi'},
  emptyDailyLearning: {dailyLearning: {}},
  locationNoCandles: {
    location: Location.lookup('Jerusalem'),
    shabbatMevarchim: true,
  },
};

describe('calendar() sparse path matches visiting every day', () => {
  for (const [name, opts] of Object.entries(variants)) {
    test(name, () => {
      for (let year = 1850; year <= 2150; year += 13) {
        expectSame({...opts, year, numYears: 8});
      }
      for (let year = 5600; year <= 5900; year += 17) {
        expectSame({...opts, year, isHebrewYear: true});
      }
      expectSame({...opts, year: 2026, month: 3});
      expectSame({...opts, year: 5787, isHebrewYear: true, month: 1});
      expectSame({
        ...opts,
        start: new HDate(25, 'Elul', 5786),
        end: new HDate(3, 'Tishrei', 5787),
      });
      expectSame({...opts, year: 1600, numYears: 160});
    });
  }
});
