import {describe, expect, test} from 'vitest';
import {makeCandleEvent, makeFastStartEnd, FastDayEvent} from '../src/candles.js';
import {CandleLightingEvent, TimedEvent} from '../src/TimedEvent.js';
import {CalOptions} from '../src/CalOptions.js';
import {Event, flags} from '../src/event.js';
import {HDate, isoDateString} from '@hebcal/hdate';
import {calendar} from '../src/calendar.js';
import {HolidayEvent} from '../src/HolidayEvent.js';
import {Location} from '../src/location.js';
import {Zmanim} from '../src/zmanim.js';

function eventDateDesc(ev: Event | undefined) {
  if (ev === undefined) {
    return null;
  }
  return {
    date: isoDateString(ev.greg()),
    desc: ev.render('en'),
  };
}

test('makeCandleEvent-nosunset', () => {
  const location = Location.lookup('Helsinki');
  const options: CalOptions = {
    location,
    candleLightingMins: -18,
    useElevation: true,
  };

  const dates = [
    [2020, 4, 15],
    [2020, 4, 16],
    [2020, 4, 22],
    [2020, 4, 23],
    [2020, 4, 29],
    [2020, 4, 30],
    [2020, 5, 5],
    [2020, 5, 6],
  ];
  const events: Event[] = [];
  for (const dt of dates) {
    const hd = new HDate(new Date(dt[0], dt[1], dt[2]));
    const dow = hd.getDay();
    const isFri = dow === 5;
    const isSat = dow === 6;
    const ev = makeCandleEvent(undefined, hd, options, isFri, isSat);
    events.push(ev!);
  }
  const result = events.map(eventDateDesc);
  const expected = [
    {date: '2020-05-15', desc: 'Candle lighting: 21:38'},
    {date: '2020-05-16', desc: 'Havdalah: 23:49'},
    {date: '2020-05-22', desc: 'Candle lighting: 21:54'},
    {date: '2020-05-23', desc: 'Havdalah: 00:31'},
    {date: '2020-05-29', desc: 'Candle lighting: 22:08'},
    null, // no tzeit
    {date: '2020-06-05', desc: 'Candle lighting: 22:20'},
    null, // no tzeit
  ];
  expect(result).toEqual(expected);

  options.havdalahMins = 72;
  const events2: Event[] = [];
  for (const dt of dates) {
    const hd = new HDate(new Date(dt[0], dt[1], dt[2]));
    const dow = hd.getDay();
    const isFri = dow === 5;
    const isSat = dow === 6;
    const ev = makeCandleEvent(undefined, hd, options, isFri, isSat);
    events2.push(ev!);
  }
  const result2 = events2.map(eventDateDesc);
  const expected2 = [
    {date: '2020-05-15', desc: 'Candle lighting: 21:38'},
    {date: '2020-05-16', desc: 'Havdalah (72 min): 23:10'},
    {date: '2020-05-22', desc: 'Candle lighting: 21:54'},
    {date: '2020-05-23', desc: 'Havdalah (72 min): 23:26'},
    {date: '2020-05-29', desc: 'Candle lighting: 22:08'},
    {date: '2020-05-30', desc: 'Havdalah (72 min): 23:41'},
    {date: '2020-06-05', desc: 'Candle lighting: 22:20'},
    {date: '2020-06-06', desc: 'Havdalah (72 min): 23:52'},
  ];
  expect(result2).toEqual(expected2);
});

test('candles-only-diaspora', () => {
  const options: CalOptions = {
    year: 1993,
    noHolidays: true,
    location: Location.lookup('Chicago'),
    candlelighting: true,
    useElevation: true,
    hour12: false,
  };
  const events = calendar(options);
  expect(events.length).toBeGreaterThanOrEqual(132);
  const ev0 = events[0] as TimedEvent;
  expect(ev0.hasFlag('LIGHT_CANDLES')).toBe(true);
  expect(ev0.render('en')).toBe('Candle lighting: 16:15');
  expect(ev0.getDesc()).toBe('Candle lighting');
  expect(ev0.eventTimeStr).toBe('16:15');
  const ev1 = events[1] as TimedEvent;
  expect(ev1.hasFlag('LIGHT_CANDLES_TZEIS')).toBe(true);
  expect(ev1.render('en')).toBe('Havdalah: 17:18');
  expect(ev1.getDesc()).toBe('Havdalah');
  expect(ev1.eventTimeStr).toBe('17:18');
  const fastBegins = eventDateDesc(events[2]);
  expect(fastBegins).toEqual({date: '1993-01-03', desc: 'Fast begins: 05:49'});
});

// eslint-disable-next-line require-jsdoc
function eventTitleDateTime(ev: Event) {
  const obj = ev as any;
  const timeStr =
    typeof obj.eventTime === 'object'
      ? Zmanim.formatISOWithTimeZone(obj.location.getTzid(), obj.eventTime as Date)
      : isoDateString(ev.greg());
  return {
    dt: timeStr,
    desc: ev.getDesc(),
  };
}

test('candle-lighting-at-tzeit-motzei-shabbat', () => {
  const options: CalOptions = {
    start: new Date(2022, 5, 3),
    end: new Date(2022, 5, 6),
    noHolidays: true,
    location: Location.lookup('Miami'),
    candlelighting: true,
  };
  const events = calendar(options);
  const actual = events.map(eventTitleDateTime);
  const expected = [
    {desc: 'Candle lighting', dt: '2022-06-03T19:51:00-04:00'},
    {desc: 'Candle lighting', dt: '2022-06-04T20:48:00-04:00'},
    {desc: 'Candle lighting', dt: '2022-06-05T20:49:00-04:00'},
    {desc: 'Havdalah', dt: '2022-06-06T20:49:00-04:00'},
  ];
  expect(actual).toEqual(expected);
});

test('havdalah-mins', () => {
  const options: CalOptions = {
    year: 2020,
    month: 4,
    noSpecialShabbat: true,
    havdalahMins: 47,
    location: Location.lookup('Providence'),
    candlelighting: true,
  };
  const events = calendar(options).filter(ev =>
    ev.getDesc().startsWith('Havdalah')
  );
  const ev = events[0] as TimedEvent;
  expect(ev.flagNames()).toEqual(['LIGHT_CANDLES_TZEIS']);
  expect(ev.render('en')).toBe('Havdalah (47 min): 8:02pm');
  expect(ev.getDesc()).toBe('Havdalah');
  expect(ev.eventTimeStr).toBe('20:02');
  const actual = events.slice(1, 5).map(eventTitleDateTime);
  const expected = [
    {dt: '2020-04-11T20:10:00-04:00', desc: 'Havdalah'},
    {dt: '2020-04-16T20:15:00-04:00', desc: 'Havdalah'},
    {dt: '2020-04-18T20:17:00-04:00', desc: 'Havdalah'},
    {dt: '2020-04-25T20:25:00-04:00', desc: 'Havdalah'},
  ];
  expect(actual).toEqual(expected);
});

test('havdalah-zero-suppressed', () => {
  const options: CalOptions = {
    year: 2020,
    month: 4,
    noHolidays: true,
    noMinorFast: true,
    candlelighting: true,
    havdalahMins: 0,
    location: Location.lookup('Providence'),
  };
  const events = calendar(options);
  expect(events.length).toBeGreaterThanOrEqual(8);
  const candlelighting = events.filter(ev => ev.getDesc() == 'Candle lighting');
  expect(candlelighting).toHaveLength(8);
  const havdalah = events.filter(ev => ev.getDesc() == 'Havdalah');
  expect(havdalah).toHaveLength(0);
});

test('havdalah-fixed-st-petersburg', () => {
  const options: CalOptions = {
    year: 2020,
    month: 6,
    noHolidays: true,
    candlelighting: true,
    havdalahMins: 42,
    location: Location.lookup('Saint Petersburg'),
  };
  const events = calendar(options);
  expect(events).toHaveLength(8);
  const candlelighting = events.filter(ev => ev.getDesc() == 'Candle lighting');
  expect(candlelighting).toHaveLength(4);
  const havdalah = events.filter(ev => ev.getDesc() == 'Havdalah');
  expect(havdalah).toHaveLength(4);
});

test('havdalah-no-tzeit-st-petersburg', () => {
  const options: CalOptions = {
    year: 2020,
    month: 6,
    noHolidays: true,
    candlelighting: true,
    location: Location.lookup('Saint Petersburg'),
  };
  const events = calendar(options);
  expect(events).toHaveLength(4);
  const candlelighting = events.filter(ev => ev.getDesc() == 'Candle lighting');
  expect(candlelighting).toHaveLength(4);
  const havdalah = events.filter(ev => ev.getDesc() == 'Havdalah');
  expect(havdalah).toHaveLength(0);
});

test('candles-only-israel', () => {
  const options: CalOptions = {
    year: 1993,
    noHolidays: true,
    location: new Location(
      32.1836,
      34.87386,
      true,
      'Asia/Jerusalem',
      "Ra'anana",
      'IL',
      undefined,
      1
    ),
    il: true,
    candlelighting: true,
    noMinorFast: true,
  };
  const events = calendar(options);
  expect(events.length).toBeGreaterThanOrEqual(115);
  for (const ev of events) {
    expect(ev.getCategories()[0]).toBeOneOf(['candles', 'havdalah', 'zmanim']);
  }
});

test('candleLightingMins', () => {
  const options: CalOptions = {
    year: 2020,
    month: 5,
    noHolidays: true,
    location: Location.lookup('Tel Aviv'),
    candlelighting: true,
    candleLightingMins: 30,
    havdalahMins: 0,
    useElevation: true,
  };
  const events30 = calendar(options).map(eventTitleDateTime);
  const expected30 = [
    {dt: '2020-05-01T18:52:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-08T18:57:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-15T19:02:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-22T19:06:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-28T19:10:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-29T19:11:00+03:00', desc: 'Candle lighting'},
  ];
  expect(events30).toEqual(expected30);
  delete options.candleLightingMins;
  const events20 = calendar(options).map(eventTitleDateTime);
  const expected20 = [
    {dt: '2020-05-01T19:02:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-08T19:07:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-15T19:12:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-22T19:16:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-28T19:20:00+03:00', desc: 'Candle lighting'},
    {dt: '2020-05-29T19:21:00+03:00', desc: 'Candle lighting'},
  ];
  expect(events20).toEqual(expected20);
});

test('candleLightingMins truncates decimals', () => {
  const dt = new Date(2020, 4, 15);
  const options: CalOptions = {
    start: dt,
    end: dt,
    noHolidays: true,
    location: Location.lookup('Tel Aviv'),
    candlelighting: true,
    useElevation: true,
  };
  let ev = calendar({...options, candleLightingMins: 2.75})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:30');
  ev = calendar({...options, candleLightingMins: 2})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:30');
  ev = calendar({...options, candleLightingMins: -2})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:30');
  ev = calendar({...options, candleLightingMins: -2.99})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:30');
});

test('candleLightingMins-Israel-20', () => {
  const dt = new Date(2020, 4, 15);
  const options: CalOptions = {
    start: dt,
    end: dt,
    noHolidays: true,
    location: Location.lookup('Tel Aviv'),
    candlelighting: true,
    useElevation: true,
  };
  let ev = calendar(options)[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:12');
  ev = calendar({...options, candleLightingMins: 18})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:14');
  ev = calendar({...options, candleLightingMins: 22})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:10');
  ev = calendar({...options, candleLightingMins: 20})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:12');
  ev = calendar({...options, candleLightingMins: 17})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:15');
  ev = calendar({...options, candleLightingMins: 2})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:30');
  ev = calendar({...options, candleLightingMins: 1})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:31');
  ev = calendar({...options, candleLightingMins: 0})[0];
  expect((ev as CandleLightingEvent).eventTimeStr).toBe('19:32');
});

test('explicit candleLightingMins=18 is honored in Jerusalem', () => {
  const lighting = (candleLightingMins?: number) =>
    (
      calendar({
        start: new Date(2026, 0, 2),
        end: new Date(2026, 0, 2),
        noHolidays: true,
        location: Location.lookup('Jerusalem'),
        candlelighting: true,
        candleLightingMins,
      })[0] as CandleLightingEvent
    ).eventTimeStr;
  expect(lighting(17)).toBe('16:30');
  expect(lighting(18)).toBe('16:29');
  expect(lighting(-18)).toBe('16:29');
  expect(lighting(19)).toBe('16:28');
  // default for Jerusalem is 40 minutes
  expect(lighting(40)).toBe('16:07');
  expect(lighting()).toBe('16:07');
});

const jerusalemSeaLevel = new Location(
  31.76904,
  35.21633,
  true,
  'Asia/Jerusalem',
  'Jerusalem, Israel',
  'IL',
  undefined,
  0
);

test('jerusalem40', () => {
  const options: CalOptions = {
    start: new Date(2020, 0, 1),
    end: new Date(2020, 2, 31),
    location: jerusalemSeaLevel,
    candlelighting: true,
    havdalahMins: 0,
  };
  const events = calendar(options);
  const candleEvents = events.filter(ev => ev.getDesc() === 'Candle lighting');
  const items = candleEvents.map(eventTitleDateTime);
  const expected = [
    {dt: '2020-01-03T16:07:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-01-10T16:12:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-01-17T16:19:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-01-24T16:25:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-01-31T16:31:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-02-07T16:38:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-02-14T16:44:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-02-21T16:50:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-02-28T16:55:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-06T17:00:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-13T17:05:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-20T17:10:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-27T18:15:00+03:00', desc: 'Candle lighting'},
  ];
  expect(items).toEqual(expected);
});

test('jerusalem31', () => {
  const options: CalOptions = {
    start: new Date(2020, 2, 1),
    end: new Date(2020, 2, 31),
    location: jerusalemSeaLevel,
    candlelighting: true,
    candleLightingMins: 31,
  };
  const events = calendar(options);
  const candleEvents = events.filter(ev => ev.getDesc() === 'Candle lighting');
  const items = candleEvents.map(eventTitleDateTime);
  const expected = [
    {dt: '2020-03-06T17:09:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-13T17:14:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-20T17:19:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-27T18:24:00+03:00', desc: 'Candle lighting'},
  ];
  expect(items).toEqual(expected);
});

test('jerusalem default is 40 minutes', () => {
  const options: CalOptions = {
    start: new Date(2020, 2, 1),
    end: new Date(2020, 2, 31),
    location: jerusalemSeaLevel,
    candlelighting: true,
  };
  const events = calendar(options);
  const candleEvents = events.filter(ev => ev.getDesc() === 'Candle lighting');
  const items = candleEvents.map(eventTitleDateTime);
  const expected = [
    {dt: '2020-03-06T17:00:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-13T17:05:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-20T17:10:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-27T18:15:00+03:00', desc: 'Candle lighting'},
  ];
  expect(items).toEqual(expected);
});

test('jerusalem 18 minutes is not forced to 40', () => {
  const options: CalOptions = {
    start: new Date(2020, 2, 1),
    end: new Date(2020, 2, 31),
    location: jerusalemSeaLevel,
    candlelighting: true,
    candleLightingMins: 18,
  };
  const events = calendar(options);
  const candleEvents = events.filter(ev => ev.getDesc() === 'Candle lighting');
  const items = candleEvents.map(eventTitleDateTime);
  const expected = [
    {dt: '2020-03-06T17:22:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-13T17:27:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-20T17:32:00+02:00', desc: 'Candle lighting'},
    {dt: '2020-03-27T18:37:00+03:00', desc: 'Candle lighting'},
  ];
  expect(items).toEqual(expected);
});

test('chanukah-candles', () => {
  const options: CalOptions = {
    start: new Date(2020, 11, 9),
    end: new Date(2020, 11, 19),
    location: Location.lookup('Providence'),
    candlelighting: true,
  };
  const events = calendar(options);
  const actual = events.map(eventTitleDateTime);
  const expected = [
    {dt: '2020-12-10T16:39:00-05:00', desc: 'Chanukah: 1 Candle'},
    {dt: '2020-12-11T15:56:00-05:00', desc: 'Chanukah: 2 Candles'},
    {dt: '2020-12-11T15:56:00-05:00', desc: 'Candle lighting'},
    {dt: '2020-12-12T17:01:00-05:00', desc: 'Chanukah: 3 Candles'},
    {dt: '2020-12-12T17:01:00-05:00', desc: 'Havdalah'},
    {dt: '2020-12-13T16:40:00-05:00', desc: 'Chanukah: 4 Candles'},
    {dt: '2020-12-14T16:40:00-05:00', desc: 'Chanukah: 5 Candles'},
    {dt: '2020-12-15T16:40:00-05:00', desc: 'Chanukah: 6 Candles'},
    {dt: '2020-12-16', desc: 'Chag HaBanot'},
    {dt: '2020-12-16', desc: 'Rosh Chodesh Tevet'},
    {dt: '2020-12-16T16:41:00-05:00', desc: 'Chanukah: 7 Candles'},
    {dt: '2020-12-17T16:41:00-05:00', desc: 'Chanukah: 8 Candles'},
    {dt: '2020-12-18', desc: 'Chanukah: 8th Day'},
    {dt: '2020-12-18T15:58:00-05:00', desc: 'Candle lighting'},
    {dt: '2020-12-19T17:04:00-05:00', desc: 'Havdalah'},
  ];
  expect(actual).toEqual(expected);
});

test('chanukah-candles-dec-jan', () => {
  const options: CalOptions = {
    start: new Date(2024, 11, 30),
    end: new Date(2025, 0, 2),
    location: Location.lookup('Providence'),
    candlelighting: true,
  };
  const events = calendar(options);
  const urls = events
    .filter(ev => ev.basename() === 'Chanukah')
    .map(ev => ev.url());
  const expected = [
    'https://www.hebcal.com/holidays/chanukah-2024',
    'https://www.hebcal.com/holidays/chanukah-2024',
    'https://www.hebcal.com/holidays/chanukah-2024',
    'https://www.hebcal.com/holidays/chanukah-2024',
  ];
  expect(urls).toEqual(expected);
});

test('fastStartEnd-TzomTammuz', () => {
  const events = calendar({
    start: new Date(2021, 5, 27),
    end: new Date(2021, 5, 27),
    location: Location.lookup('Providence'),
    candlelighting: true,
  });
  const expected = [
    {dt: '2021-06-27T03:20:00-04:00', desc: 'Fast begins'},
    {dt: '2021-06-27', desc: 'Tzom Tammuz'},
    {dt: '2021-06-27T21:07:00-04:00', desc: 'Fast ends'},
  ];
  expect(events.map(eventTitleDateTime)).toEqual(expected);
  const ev1 = events[1] as FastDayEvent;
  expect(ev1.startEvent).toEqual(events[0]);
  expect(ev1.endEvent).toEqual(events[2]);
});

test('fastStartEnd Asara BTevet', () => {
  const events0 = calendar({
    year: 2020,
    location: Location.lookup('Providence'),
    candlelighting: true,
  });
  const events = events0.filter(ev => ev.getDesc() === "Asara B'Tevet");
  expect(events).toHaveLength(2);
  expect(events[0]).toBeInstanceOf(FastDayEvent);
  const urls = events.map(ev => ev.url());
  const expectedUrls = [
    'https://www.hebcal.com/holidays/asara-btevet-20200107',
    'https://www.hebcal.com/holidays/asara-btevet-20201225',
  ];
  expect(urls).toEqual(expectedUrls);
  const fastEv = events[0] as FastDayEvent;
  expect(fastEv.startEvent).toBeDefined();
  expect(fastEv.startEvent).toBeInstanceOf(TimedEvent);
  expect(fastEv.startEvent?.getDesc()).toBe('Fast begins');
});

test('fastStartEnd-withoutHoliday', () => {
  const events = calendar({
    start: new Date(2021, 5, 27),
    end: new Date(2021, 5, 27),
    location: Location.lookup('Providence'),
    candlelighting: true,
    noHolidays: true,
  });
  const expected = [
    {dt: '2021-06-27T03:20:00-04:00', desc: 'Fast begins'},
    {dt: '2021-06-27T21:07:00-04:00', desc: 'Fast ends'},
  ];
  expect(events.map(eventTitleDateTime)).toEqual(expected);
});

test('noMinorFast', () => {
  const events = calendar({
    start: new Date(2021, 5, 27),
    end: new Date(2021, 5, 27),
    location: Location.lookup('Providence'),
    candlelighting: true,
    noMinorFast: true,
  });
  expect(events).toHaveLength(0);
});

test('fastStartEnd-friday', () => {
  const events = calendar({
    start: new Date(2022, 3, 15),
    end: new Date(2022, 3, 15),
    location: Location.lookup('Providence'),
    candlelighting: true,
  });
  const expected = [
    {dt: '2022-04-15T04:37:00-04:00', desc: 'Fast begins'},
    {dt: '2022-04-15', desc: "Ta'anit Bechorot"},
    {dt: '2022-04-15T10:32:00-04:00', desc: 'Finish eating chametz'},
    {dt: '2022-04-15T11:39:00-04:00', desc: 'Biur Chametz'},
    {dt: '2022-04-15', desc: 'Erev Pesach'},
    {dt: '2022-04-15T19:08:00-04:00', desc: 'Candle lighting'},
  ];
  expect(events.map(eventTitleDateTime)).toEqual(expected);
});

test('biurChametz-erevPesach-saturday-5785', () => {
  // Pesach 5785 begins Saturday evening, 12 April 2025.
  // Erev Pesach falls on Shabbat, so Biur Chametz is moved
  // to Friday (11 April 2025), while Finish eating chametz
  // stays on Saturday morning.
  const events = calendar({
    start: new Date(2025, 3, 10),
    end: new Date(2025, 3, 12),
    location: Location.lookup('Providence'),
    candlelighting: true,
  });
  const expected = [
    {dt: '2025-04-10T04:46:00-04:00', desc: 'Fast begins'},
    {dt: '2025-04-10', desc: "Ta'anit Bechorot"},
    {dt: '2025-04-10T19:56:00-04:00', desc: 'Fast ends'},
    {dt: '2025-04-11T11:41:00-04:00', desc: 'Biur Chametz'},
    {dt: '2025-04-11T19:04:00-04:00', desc: 'Candle lighting'},
    {dt: '2025-04-12', desc: 'Shabbat HaGadol'},
    {dt: '2025-04-12T10:34:00-04:00', desc: 'Finish eating chametz'},
    {dt: '2025-04-12', desc: 'Erev Pesach'},
    {dt: '2025-04-12T20:07:00-04:00', desc: 'Candle lighting'},
  ];
  expect(events.map(eventTitleDateTime)).toEqual(expected);
});

test('biurChametz-erevPesach-saturday-5785-il', () => {
  // Same scenario in Israel.
  const events = calendar({
    start: new Date(2025, 3, 11),
    end: new Date(2025, 3, 12),
    location: Location.lookup('Jerusalem'),
    il: true,
    candlelighting: true,
  });
  const descs = events.map(ev => ev.getDesc());
  expect(descs).toContain('Biur Chametz');
  expect(descs).toContain('Finish eating chametz');
  const biur = events.find(ev => ev.getDesc() === 'Biur Chametz')!;
  const achilas = events.find(ev => ev.getDesc() === 'Finish eating chametz')!;
  // Biur Chametz is on Friday, 11 April 2025 (13 Nisan).
  expect(isoDateString(biur.greg())).toBe('2025-04-11');
  // Finish eating chametz stays on Saturday, 12 April 2025 (14 Nisan).
  expect(isoDateString(achilas.greg())).toBe('2025-04-12');
});

test('fastStartEnd-9av', () => {
  const location = Location.lookup('Providence');
  const events = calendar({
    start: new Date(2023, 6, 26),
    end: new Date(2023, 6, 27),
    location,
    candlelighting: true,
  });
  expect(events).toHaveLength(4);
  const expected = [
    {dt: '2023-07-26', desc: "Erev Tish'a B'Av"},
    {dt: '2023-07-26T20:10:00-04:00', desc: 'Fast begins'},
    {dt: '2023-07-27', desc: "Tish'a B'Av"},
    {dt: '2023-07-27T20:44:00-04:00', desc: 'Fast ends'},
  ];
  expect(events.map(eventTitleDateTime)).toEqual(expected);

  const events2 = calendar({
    start: new Date(2022, 7, 6),
    end: new Date(2022, 7, 7),
    location,
    candlelighting: true,
  });
  const expected2 = [
    {dt: '2022-08-06', desc: 'Shabbat Chazon'},
    {dt: '2022-08-06', desc: "Erev Tish'a B'Av"},
    {dt: '2022-08-06T19:58:00-04:00', desc: 'Fast begins'},
    {dt: '2022-08-06T20:44:00-04:00', desc: 'Havdalah'},
    {dt: '2022-08-07', desc: "Tish'a B'Av (observed)"},
    {dt: '2022-08-07T20:30:00-04:00', desc: 'Fast ends'},
  ];
  expect(events2.map(eventTitleDateTime)).toEqual(expected2);
});

test('no-chanukah-candles-when-noHolidays', () => {
  const options: CalOptions = {
    candlelighting: true,
    noHolidays: true,
    start: new Date(2020, 11, 9),
    end: new Date(2020, 11, 19),
    location: Location.lookup('Seattle'),
    useElevation: true,
  };
  const events = calendar(options);
  const expected = [
    {dt: '2020-12-11T16:01:00-08:00', desc: 'Candle lighting'},
    {dt: '2020-12-12T17:10:00-08:00', desc: 'Havdalah'},
    {dt: '2020-12-18T16:02:00-08:00', desc: 'Candle lighting'},
    {dt: '2020-12-19T17:12:00-08:00', desc: 'Havdalah'},
  ];
  const actual = events.map(eventTitleDateTime);
  expect(actual).toEqual(expected);
});

test('havdalahDeg', () => {
  const hd = new HDate(new Date(2020, 4, 16));
  const dow = hd.getDay();
  const isFri = dow === 5;
  const isSat = dow === 6;
  const location = new Location(0, 0, false, 'UTC', undefined, 'GB');
  const events = [
    makeCandleEvent(undefined, hd, {location}, isFri, isSat),
    makeCandleEvent(undefined, hd, {location, havdalahDeg: 6.5}, isFri, isSat),
    makeCandleEvent(undefined, hd, {location, havdalahDeg: 7.0833}, isFri, isSat),
    makeCandleEvent(undefined, hd, {location, havdalahDeg: 7.5}, isFri, isSat),
    makeCandleEvent(undefined, hd, {location, havdalahDeg: 8.5}, isFri, isSat),
    makeCandleEvent(undefined, hd, {location, havdalahMins: 42}, isFri, isSat),
    makeCandleEvent(undefined, hd, {location, havdalahMins: 50}, isFri, isSat),
    makeCandleEvent(undefined, hd, {location, havdalahMins: 72}, isFri, isSat),
  ];
  const results = events.map(eventDateDesc);
  const expected = [
    {date: '2020-05-16', desc: 'Havdalah: 18:32'},
    {date: '2020-05-16', desc: 'Havdalah: 18:24'},
    {date: '2020-05-16', desc: 'Havdalah: 18:26'},
    {date: '2020-05-16', desc: 'Havdalah: 18:28'},
    {date: '2020-05-16', desc: 'Havdalah: 18:32'},
    {date: '2020-05-16', desc: 'Havdalah (42 min): 18:42'},
    {date: '2020-05-16', desc: 'Havdalah (50 min): 18:50'},
    {date: '2020-05-16', desc: 'Havdalah (72 min): 19:12'},
  ];
  expect(results).toEqual(expected);
});

test.skip('candles-year101', () => {
  const options: CalOptions = {
    year: 101,
    noHolidays: true,
    location: Location.lookup('Boston'),
    candlelighting: true,
  };
  const events = calendar(options);
  const actual = events.slice(0, 4).map(eventTitleDateTime);
  const expected = [
    {dt: '0101-01-01T17:16:56-04:57', desc: 'Havdalah'},
    {dt: '0101-01-07T16:16:56-04:57', desc: 'Candle lighting'},
    {dt: '0101-01-08T17:22:56-04:57', desc: 'Havdalah'},
    {dt: '0101-01-14T16:24:56-04:57', desc: 'Candle lighting'},
  ];
  expect(actual).toEqual(expected);
});

test('candles-year99-empty', () => {
  const options: CalOptions = {
    year: 99,
    noHolidays: true,
    location: Location.lookup('Boston'),
    candlelighting: true,
  };
  const events = calendar(options);
  expect(events).toHaveLength(0);
});

test('sedra-memo', () => {
  const events = calendar({
    start: new Date(2022, 4, 27),
    end: new Date(2022, 4, 27),
    noHolidays: true,
    location: Location.lookup('Miami'),
    candlelighting: true,
    sedrot: true,
    locale: 'ashkenazi',
  });
  const ev = events[0];
  expect(ev.getDesc()).toBe('Candle lighting');
  expect(ev.memo).toBe('Parshas Bechukosai');
});

test('candle-holiday-memo', () => {
  const events = calendar({
    start: new Date(2025, 9, 10),
    end: new Date(2025, 9, 10),
    noHolidays: true,
    location: Location.lookup('Miami'),
    candlelighting: true,
    sedrot: true,
    locale: 'ashkenazi',
  });
  const ev = events[0];
  expect(ev.getDesc()).toBe('Candle lighting');
  expect(ev.memo).toBe('Sukkos Shabbos Chol ha-Moed');
});

test('yk-candles-only', () => {
  const events = calendar({
    start: new Date(2022, 9, 4),
    end: new Date(2022, 9, 5),
    noHolidays: true,
    location: Location.lookup('Boston'),
    candlelighting: true,
    useElevation: true,
  });
  const actual = events.map(eventTitleDateTime);
  const expected = [
    {dt: '2022-10-04T18:03:00-04:00', desc: 'Candle lighting'},
    {dt: '2022-10-05T19:00:00-04:00', desc: 'Havdalah'},
  ];
  expect(actual).toEqual(expected);
});

describe('minor fast end time (Tzom Tammuz 2021-06-27)', () => {
  // Every combination of Israel vs Diaspora with the default, a non-default
  // fastEndDeg (6° = dusk), and a non-default fastEndMins (20 min after sunset).
  const cases: {
    name: string;
    location: string;
    il: boolean;
    fastEndDeg?: number;
    fastEndMins?: number;
    expected: string;
  }[] = [
    // Diaspora default: tzeit 7.083° (3 medium-sized stars)
    {
      name: 'Diaspora default',
      location: 'Providence',
      il: false,
      expected: '2021-06-27T21:07:00-04:00',
    },
    // Diaspora with fastEndDeg=6° (dusk)
    {
      name: 'Diaspora fastEndDeg=6',
      location: 'Providence',
      il: false,
      fastEndDeg: 6,
      expected: '2021-06-27T20:59:00-04:00',
    },
    // Diaspora with fastEndMins=20 (20 min after sunset)
    {
      name: 'Diaspora fastEndMins=20',
      location: 'Providence',
      il: false,
      fastEndMins: 20,
      expected: '2021-06-27T20:45:00-04:00',
    },
    // Israel default: 15 min after sunset (Rabbi Deblitzky's practice)
    {
      name: 'Israel default',
      location: 'Jerusalem',
      il: true,
      expected: '2021-06-27T20:04:00+03:00',
    },
    // Israel with fastEndDeg=6° (dusk)
    {
      name: 'Israel fastEndDeg=6',
      location: 'Jerusalem',
      il: true,
      fastEndDeg: 6,
      expected: '2021-06-27T20:17:00+03:00',
    },
    // Israel with fastEndMins=20 (20 min after sunset)
    {
      name: 'Israel fastEndMins=20',
      location: 'Jerusalem',
      il: true,
      fastEndMins: 20,
      expected: '2021-06-27T20:09:00+03:00',
    },
  ];
  for (const tc of cases) {
    test(tc.name, () => {
      const options: CalOptions = {
        start: new Date(2021, 5, 27),
        end: new Date(2021, 5, 27),
        location: Location.lookup(tc.location),
        il: tc.il,
        candlelighting: true,
      };
      if (typeof tc.fastEndDeg === 'number') options.fastEndDeg = tc.fastEndDeg;
      if (typeof tc.fastEndMins === 'number') options.fastEndMins = tc.fastEndMins;
      const events = calendar(options);
      const ev = events.filter(ev => ev.getDesc() === 'Fast ends')[0];
      expect(eventTitleDateTime(ev)).toEqual({
        dt: tc.expected,
        desc: 'Fast ends',
      });
    });
  }
});

test("Tish'a B'Av always ends at tzeit 6.45", () => {
  const base: CalOptions = {
    start: new Date(2023, 6, 27),
    end: new Date(2023, 6, 27),
    location: Location.lookup('Providence'),
    candlelighting: true,
  };
  // Tish'a B'Av always ends at 6.45 degrees, regardless of fastEndDeg,
  // fastEndMins, or il.
  for (const override of [
    {},
    {fastEndDeg: 7.0833},
    {fastEndMins: 30},
    {il: true},
  ]) {
    const events = calendar({...base, ...override});
    const ev = events.filter(ev => ev.getDesc() === 'Fast ends')[0];
    expect(eventTitleDateTime(ev)).toEqual({
      dt: '2023-07-27T20:44:00-04:00',
      desc: 'Fast ends',
    });
  }
});

test('fastEndDeg and fastEndMins are mutually exclusive', () => {
  expect(() =>
    calendar({
      start: new Date(2021, 5, 27),
      end: new Date(2021, 5, 27),
      location: Location.lookup('Providence'),
      candlelighting: true,
      fastEndDeg: 7.0833,
      fastEndMins: 15,
    })
  ).toThrow('options.fastEndDeg and options.fastEndMins are mutually exclusive');
});

describe('minor fast start time (Tzom Tammuz 2021-06-27)', () => {
  const cases: {
    name: string;
    options: Partial<CalOptions>;
    expected: string;
  }[] = [
    // Default: Alot HaShachar 16.1°
    {name: 'default', options: {}, expected: '2021-06-27T03:20:00-04:00'},
    {
      name: 'fastStartDeg=19.8',
      options: {fastStartDeg: 19.8},
      expected: '2021-06-27T02:42:00-04:00',
    },
    // sunrise is 05:12
    {
      name: 'fastStartMins=72',
      options: {fastStartMins: 72},
      expected: '2021-06-27T04:00:00-04:00',
    },
    {
      name: 'fastStartMins=90',
      options: {fastStartMins: 90},
      expected: '2021-06-27T03:42:00-04:00',
    },
    {
      name: 'fastStartMins is truncated',
      options: {fastStartMins: 72.9},
      expected: '2021-06-27T04:00:00-04:00',
    },
    {
      name: 'negative fastStartMins treated as positive',
      options: {fastStartMins: -72},
      expected: '2021-06-27T04:00:00-04:00',
    },
    {
      name: 'fastStartDeg=0 uses default',
      options: {fastStartDeg: 0},
      expected: '2021-06-27T03:20:00-04:00',
    },
    {
      name: 'fastStartMins=NaN uses default',
      options: {fastStartMins: Number.NaN},
      expected: '2021-06-27T03:20:00-04:00',
    },
  ];
  for (const tc of cases) {
    test(tc.name, () => {
      const events = calendar({
        start: new Date(2021, 5, 27),
        end: new Date(2021, 5, 27),
        location: Location.lookup('Providence'),
        candlelighting: true,
        ...tc.options,
      });
      const expected = [
        {dt: tc.expected, desc: 'Fast begins'},
        {dt: '2021-06-27', desc: 'Tzom Tammuz'},
        {dt: '2021-06-27T21:07:00-04:00', desc: 'Fast ends'},
      ];
      expect(events.map(eventTitleDateTime)).toEqual(expected);
    });
  }

  test('fastStartDeg that the sun never reaches omits Fast begins', () => {
    const events = calendar({
      start: new Date(2021, 5, 27),
      end: new Date(2021, 5, 27),
      location: Location.lookup('Providence'),
      candlelighting: true,
      fastStartDeg: 95,
    });
    expect(events.map(eventTitleDateTime)).toEqual([
      {dt: '2021-06-27', desc: 'Tzom Tammuz'},
      {dt: '2021-06-27T21:07:00-04:00', desc: 'Fast ends'},
    ]);
  });

  test('Israel with fastStartMins and default end', () => {
    const events = calendar({
      start: new Date(2021, 5, 27),
      end: new Date(2021, 5, 27),
      location: Location.lookup('Providence'),
      il: true,
      candlelighting: true,
      fastStartMins: 72,
    });
    expect(events.map(eventTitleDateTime)).toEqual([
      {dt: '2021-06-27T04:00:00-04:00', desc: 'Fast begins'},
      {dt: '2021-06-27', desc: 'Tzom Tammuz'},
      {dt: '2021-06-27T20:40:00-04:00', desc: 'Fast ends'},
    ]);
  });
});

test('fastStartMins and fastEndMins honor useElevation', () => {
  const location = new Location(
    39.7392,
    -104.9903,
    false,
    'America/Denver',
    'Denver',
    'US',
    undefined,
    1609
  );
  const base: CalOptions = {
    start: new Date(2021, 5, 27),
    end: new Date(2021, 5, 27),
    location,
    candlelighting: true,
  };
  const times = (options: Partial<CalOptions>) =>
    calendar({...base, ...options})
      .filter(ev => ev instanceof TimedEvent)
      .map(eventTitleDateTime);
  expect(times({fastStartMins: 72, fastEndMins: 20})).toEqual([
    {dt: '2021-06-27T04:22:00-06:00', desc: 'Fast begins'},
    {dt: '2021-06-27T20:52:00-06:00', desc: 'Fast ends'},
  ]);
  expect(times({fastStartMins: 72, fastEndMins: 20, useElevation: true})).toEqual([
    {dt: '2021-06-27T04:14:00-06:00', desc: 'Fast begins'},
    {dt: '2021-06-27T21:00:00-06:00', desc: 'Fast ends'},
  ]);
  // degree-based times are not affected by elevation
  expect(times({useElevation: true})).toEqual(times({}));
});

test('postponed minor fast uses custom start and end', () => {
  // 17 Tammuz 5782 is Shabbat, 16 July 2022; the fast is postponed to Sunday
  const base: CalOptions = {
    start: new Date(2022, 6, 16),
    end: new Date(2022, 6, 17),
    location: Location.lookup('Providence'),
    candlelighting: true,
  };
  expect(calendar(base).map(eventTitleDateTime)).toEqual([
    {dt: '2022-07-16T21:08:00-04:00', desc: 'Havdalah'},
    {dt: '2022-07-17T03:39:00-04:00', desc: 'Fast begins'},
    {dt: '2022-07-17', desc: 'Tzom Tammuz'},
    {dt: '2022-07-17T20:58:00-04:00', desc: 'Fast ends'},
  ]);
  const events = calendar({...base, fastStartMins: 72, fastEndDeg: 8.5});
  expect(events.map(eventTitleDateTime)).toEqual([
    {dt: '2022-07-16T21:08:00-04:00', desc: 'Havdalah'},
    {dt: '2022-07-17T04:13:00-04:00', desc: 'Fast begins'},
    {dt: '2022-07-17', desc: 'Tzom Tammuz'},
    {dt: '2022-07-17T21:07:00-04:00', desc: 'Fast ends'},
  ]);
});

describe("Tish'a B'Av start and end", () => {
  const base: CalOptions = {
    start: new Date(2023, 6, 26),
    end: new Date(2023, 6, 27),
    location: Location.lookup('Providence'),
    candlelighting: true,
  };
  const times = (options: Partial<CalOptions>) =>
    calendar({...base, ...options})
      .filter(ev => ev instanceof TimedEvent)
      .map(eventTitleDateTime);

  test('still begins at sunset with fastStartDeg or fastStartMins', () => {
    for (const override of [{fastStartDeg: 19.8}, {fastStartMins: 72}]) {
      expect(times(override)).toEqual([
        {dt: '2023-07-26T20:10:00-04:00', desc: 'Fast begins'},
        {dt: '2023-07-27T20:44:00-04:00', desc: 'Fast ends'},
      ]);
    }
  });

  const endCases: [Partial<CalOptions>, string][] = [
    [{tishaBavEndDeg: 8.5}, '2023-07-27T20:57:00-04:00'],
    [{tishaBavEndMins: 50}, '2023-07-27T20:59:00-04:00'],
    [{tishaBavEndDeg: 7.083, fastEndMins: 20}, '2023-07-27T20:48:00-04:00'],
    [{tishaBavEndDeg: 0}, '2023-07-27T20:44:00-04:00'],
    [{tishaBavEndMins: Number.NaN}, '2023-07-27T20:44:00-04:00'],
  ];
  for (const [override, expected] of endCases) {
    test(`ends at ${expected} with ${JSON.stringify(override)}`, () => {
      expect(times(override)).toEqual([
        {dt: '2023-07-26T20:10:00-04:00', desc: 'Fast begins'},
        {dt: expected, desc: 'Fast ends'},
      ]);
    });
  }

  test("postponed Tish'a B'Av uses tishaBavEndMins", () => {
    const events = calendar({
      start: new Date(2022, 7, 6),
      end: new Date(2022, 7, 7),
      location: Location.lookup('Providence'),
      candlelighting: true,
      fastStartMins: 90,
      tishaBavEndMins: 50,
    });
    expect(events.map(eventTitleDateTime)).toEqual([
      {dt: '2022-08-06', desc: 'Shabbat Chazon'},
      {dt: '2022-08-06', desc: "Erev Tish'a B'Av"},
      {dt: '2022-08-06T19:58:00-04:00', desc: 'Fast begins'},
      {dt: '2022-08-06T20:44:00-04:00', desc: 'Havdalah'},
      {dt: '2022-08-07', desc: "Tish'a B'Av (observed)"},
      {dt: '2022-08-07T20:46:00-04:00', desc: 'Fast ends'},
    ]);
  });
});

test('fastStartDeg and fastStartMins are mutually exclusive', () => {
  expect(() =>
    calendar({
      start: new Date(2021, 5, 27),
      end: new Date(2021, 5, 27),
      location: Location.lookup('Providence'),
      candlelighting: true,
      fastStartDeg: 16.1,
      fastStartMins: 72,
    })
  ).toThrow(
    'options.fastStartDeg and options.fastStartMins are mutually exclusive'
  );
});

test('tishaBavEndDeg and tishaBavEndMins are mutually exclusive', () => {
  expect(() =>
    calendar({
      start: new Date(2023, 6, 27),
      end: new Date(2023, 6, 27),
      location: Location.lookup('Providence'),
      candlelighting: true,
      tishaBavEndDeg: 8.5,
      tishaBavEndMins: 50,
    })
  ).toThrow(
    'options.tishaBavEndDeg and options.tishaBavEndMins are mutually exclusive'
  );
});

test('makeFastStartEnd', () => {
  const location = Location.lookup('Providence');
  const hd = new HDate(8, 'Av', 5783);
  const ev = new HolidayEvent(
    hd,
    "Erev Tish'a B'Av",
    flags.EREV | flags.MAJOR_FAST
  );
  const options: CalOptions = {
    location,
    candlelighting: true,
    fastEndDeg: 7.0833,
  };
  const ev2 = makeFastStartEnd(ev, options);
  const startEvent = ev2.startEvent as TimedEvent;
  expect(startEvent).not.toBeNull();
  expect(startEvent.eventTime.toISOString()).toBe('2023-07-27T00:10:00.000Z');
  expect(startEvent.eventTimeStr).toBe('20:10');
});

test('candles-hour12-true', () => {
  const events = calendar({
    start: new Date(2022, 9, 4),
    end: new Date(2022, 9, 5),
    noHolidays: true,
    location: Location.lookup('Boston'),
    candlelighting: true,
    useElevation: true,
    hour12: true,
  });
  const actual = events.map(eventDateDesc);
  const expected = [
    {date: '2022-10-04', desc: 'Candle lighting: 6:03pm'},
    {date: '2022-10-05', desc: 'Havdalah: 7:00pm'},
  ];
  expect(actual).toEqual(expected);
});

test('candles-hour12-false', () => {
  const events = calendar({
    start: new Date(2022, 9, 4),
    end: new Date(2022, 9, 5),
    noHolidays: true,
    location: Location.lookup('Boston'),
    candlelighting: true,
    useElevation: true,
    hour12: false,
  });
  const actual = events.map(eventDateDesc);
  const expected = [
    {date: '2022-10-04', desc: 'Candle lighting: 18:03'},
    {date: '2022-10-05', desc: 'Havdalah: 19:00'},
  ];
  expect(actual).toEqual(expected);
});

test('friday has LIGHT_CANDLES after RH', () => {
  const tishrei2 = new HDate(2, 'Tishrei', 5785);
  const events = calendar({
    start: tishrei2,
    end: tishrei2,
    location: Location.lookup('Boston'),
    candlelighting: true,
  });
  expect(events).toHaveLength(2);
  expect(events[0].getDesc()).toBe('Rosh Hashana II');
  expect(events[1].getDesc()).toBe('Candle lighting');
  expect(events[1].flagNames()).toEqual(['CHAG', 'LIGHT_CANDLES', 'YOM_TOV_ENDS']);
});

describe('candle-lighting flags', () => {
  const {LIGHT_CANDLES, LIGHT_CANDLES_TZEIS, CHAG, CHUL_ONLY, EREV, YOM_TOV_ENDS} =
    flags;
  const candleFlags = (start: Date) => {
    const events = calendar({
      start,
      end: start,
      candlelighting: true,
      location: Location.lookup('New York')!,
    });
    const ev = events.find(e => e.getDesc() === 'Candle lighting');
    return ev && {time: (ev as TimedEvent).eventTimeStr, mask: ev.mask};
  };

  test.each([
    // minutes before sunset: Shabbat or the start of a chag
    ['2024-10-16', 'Wed, Erev Sukkot', '17:55', CHUL_ONLY | EREV | LIGHT_CANDLES],
    ['2024-11-08', 'plain Friday', '16:25', LIGHT_CANDLES],
    ['2020-05-29', 'Fri, Shavuot I', '20:01', CHAG | CHUL_ONLY | LIGHT_CANDLES],
    [
      '2020-04-10',
      'Fri, Yom Tov ends, Shabbat begins',
      '19:12',
      CHAG | CHUL_ONLY | YOM_TOV_ENDS | LIGHT_CANDLES,
    ],
    // nightfall / Havdalah time
    [
      '2024-10-17',
      'Thu, Sukkot I',
      '18:53',
      CHAG | CHUL_ONLY | LIGHT_CANDLES_TZEIS,
    ],
    [
      '2021-03-27',
      'Sat, Erev Pesach',
      '19:57',
      CHUL_ONLY | EREV | LIGHT_CANDLES_TZEIS,
    ],
  ])('%s %s', (iso, _label, time, mask) => {
    const [y, m, d] = iso.split('-').map(Number);
    expect(candleFlags(new Date(y, m - 1, d))).toEqual({time, mask});
  });

  test('never both LIGHT_CANDLES and LIGHT_CANDLES_TZEIS', () => {
    for (const [city, il] of [
      ['New York', false],
      ['Jerusalem', true],
    ] as const) {
      const events = calendar({
        year: 5780,
        isHebrewYear: true,
        numYears: 12,
        il,
        candlelighting: true,
        location: Location.lookup(city)!,
      });
      for (const ev of events) {
        const both = LIGHT_CANDLES | LIGHT_CANDLES_TZEIS;
        expect((ev.mask & both) === both, ev.render('en')).toBe(false);
      }
    }
  });
});
