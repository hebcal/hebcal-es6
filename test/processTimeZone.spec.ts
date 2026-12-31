import {afterEach, describe, expect, test, vi} from 'vitest';
import {calendar} from '../src/calendar.js';
import {KiddushLevanaEvent} from '../src/KiddushLevanaEvent.js';
import {Location} from '../src/location.js';
import {Zmanim} from '../src/zmanim.js';

// A Date carries no time zone, so anything that depends on the hour or on
// midnight must use the location's zone and never that of the process.
// Expected values were recorded from version 6, which used Temporal.

const apia = new Location(-13.83333, -171.76666, false, 'Pacific/Apia');
const kiritimati = new Location(1.87, -157.43, false, 'Pacific/Kiritimati');
const newYork = new Location(40.71427, -74.00597, false, 'America/New_York');

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(['UTC', 'America/New_York', 'Asia/Jerusalem', 'Pacific/Apia'])(
  'process TZ=%s',
  tz => {
    test('molad is on the date it has at the location', () => {
      vi.stubEnv('TZ', tz);
      // 2026-11-09T20:06:13.504Z is already Nov 10 in Apia and Kiritimati
      for (const [loc, day] of [
        [newYork, 9],
        [apia, 10],
        [kiritimati, 10],
      ] as const) {
        for (const d of [9, 10]) {
          const zmanim = new Zmanim(loc, new Date(2026, 10, d), false);
          const expected = d === day ? '2026-11-09T20:06:13.504Z' : undefined;
          expect(zmanim.getZmanMolad()?.toISOString()).toBe(expected);
        }
      }
    });

    test('makeSunsetAwareHDate uses the date at the location', () => {
      vi.stubEnv('TZ', tz);
      for (const [loc, iso, expected] of [
        // Friday 8:15pm in New York, before sunset
        [newYork, '2024-06-15T00:15:00Z', '8 Sivan 5784'],
        // Saturday 9am in Kiritimati
        [kiritimati, '2024-06-14T19:00:00Z', '9 Sivan 5784'],
      ] as const) {
        const hd = Zmanim.makeSunsetAwareHDate(loc, new Date(iso), false);
        expect(hd.toString()).toBe(expected);
      }
    });

    test.each([
      [
        'Apia',
        apia,
        [
          '14 Tishrei 5787 18:05 candleLighting',
          '15 Cheshvan 5787 04:50 alot',
          '15 Kislev 5787 03:28 undefined',
          '14 Tevet 5787 04:47 alot',
        ],
      ],
      [
        'Kiritimati',
        kiritimati,
        [
          '14 Tishrei 5787 18:06 candleLighting',
          '15 Cheshvan 5787 05:09 alot',
          '15 Kislev 5787 04:28 undefined',
          '14 Tevet 5787 05:21 alot',
        ],
      ],
      [
        'New York',
        newYork,
        [
          '14 Tishrei 5787 18:30 candleLighting',
          '14 Cheshvan 5787 21:44 undefined',
          '14 Kislev 5787 05:27 alot',
          '13 Tevet 5787 22:12 undefined',
        ],
      ],
    ])('Kiddush Levana in %s', (_name, location, expected) => {
      vi.stubEnv('TZ', tz);
      const events = calendar({
        year: 5787,
        isHebrewYear: true,
        location,
        kiddushLevanaMaharil: true,
        noHolidays: true,
      }) as KiddushLevanaEvent[];
      const actual = events
        .slice(0, 4)
        .map(ev => `${ev.getDate()} ${ev.eventTimeStr} ${ev.adjustedTo}`);
      expect(actual).toEqual(expected);
    });
  }
);
