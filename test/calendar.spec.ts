import {afterAll, expect, test, vi} from 'vitest';
import {CalOptions} from '../src/CalOptions.js';
import {DailyLearning} from '../src/DailyLearning.js';
import {calendar} from '../src/calendar.js';
import {HDate} from '@hebcal/hdate';
import {Event} from '../src/event.js';
import {Location} from '../src/location.js';
import {TimedEvent} from '../src/TimedEvent.js';

const consoleMock = vi.spyOn(console, 'warn');

afterAll(() => {
  consoleMock.mockReset();
});

test('calendar() calls warnUnrecognizedOptions()', () => {
  const options: CalOptions = {};
  Object.assign(options, {nonsense: true});
  calendar(options);
  expect(consoleMock).toHaveBeenLastCalledWith(
    'Ignoring unrecognized HebrewCalendar option: nonsense'
  );
});

test('warnUnrecognizedOptions also checks dailyLearning', () => {
  calendar({dailyLearning: {foobar: true}});
  expect(consoleMock).toHaveBeenLastCalledWith(
    'Ignoring unrecognized DailyLearning calendar: foobar'
  );
});

test('dailyLearning does not trigger addHebrewDatesForEvents', () => {
  const every2 = (hd: HDate) => {
    if (hd.getDate() % 2 === 1) {
      return new Event(hd, 'foo', 0);
    }
    return null;
  };
  DailyLearning.addCalendar('every2', every2);
  const options: CalOptions = {
    start: new Date(2025, 5, 1),
    end: new Date(2025, 5, 7),
    addHebrewDatesForEvents: false,
    dailyLearning: {
      every2: true,
    },
  };
  const events1 = calendar(options);
  expect(events1).toHaveLength(7);
  options.addHebrewDatesForEvents = true;
  const events2 = calendar(options);
  expect(events2).toHaveLength(10);
});

test('options.il overrides the schedule of options.location', () => {
  const hasPesach8 = (il: boolean | undefined, city?: string) =>
    calendar({
      year: 2026,
      il,
      location: city === undefined ? undefined : Location.lookup(city),
    }).some(ev => ev.getDesc() === 'Pesach VIII');
  // omitted: the location decides, or Diaspora without one
  expect(hasPesach8(undefined)).toBe(true);
  expect(hasPesach8(undefined, 'New York')).toBe(true);
  expect(hasPesach8(undefined, 'Jerusalem')).toBe(false);
  // explicit value wins
  expect(hasPesach8(false, 'Jerusalem')).toBe(true);
  expect(hasPesach8(true, 'New York')).toBe(false);
});

test('options.il=false in Israel applies to sedrot, fasts and candle-lighting', () => {
  const location = Location.lookup('Jerusalem');
  const base = {year: 2026, location, candlelighting: true, sedrot: true};
  const events = calendar({...base, il: false});
  // Second day of Shavuot 5786 is Shabbat in the Diaspora, so no parsha
  const parsha = (evs: Event[]) =>
    evs.find(
      ev =>
        ev.hasFlag('PARSHA_HASHAVUA') && ev.getDate().toString() === '7 Sivan 5786'
    );
  expect(parsha(events)).toBeUndefined();
  expect(parsha(calendar(base))?.getDesc()).toBe('Parashat Nasso');
  // Diaspora end of minor fasts
  const fastEnds = (evs: Event[]) =>
    (evs.find(ev => ev.getDesc() === 'Fast ends') as TimedEvent).eventTimeStr;
  expect(fastEnds(events)).toBe(
    fastEnds(calendar({...base, il: true, fastEndDeg: 7.083}))
  );
  expect(fastEnds(events)).not.toBe(fastEnds(calendar(base)));
  // but candle-lighting minutes follow the city
  const candles = (evs: Event[]) =>
    (evs.find(ev => ev.getDesc() === 'Candle lighting') as TimedEvent).eventTimeStr;
  expect(candles(events)).toBe(candles(calendar(base)));
});
