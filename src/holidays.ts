/*
    Hebcal - A Jewish Calendar Generator
    Copyright (c) 1994-2020 Danny Sadinoff
    Portions copyright Eyal Schachter and Michael J. Radwin

    https://github.com/hebcal/hebcal-es6

    This program is free software; you can redistribute it and/or
    modify it under the terms of the GNU General Public License
    as published by the Free Software Foundation; either version 2
    of the License, or (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program. If not, see <http://www.gnu.org/licenses/>.
 */
import {HDate, months} from '@hebcal/hdate';
import QuickLRU from 'quick-lru';
import {Event, flags} from './event.js';
import {modernHolidaysForYear} from './modern.js';
import {getSedra} from './sedra.js';
import {staticHolidays, holidayDesc as hdesc} from './staticHolidays.js';
import {TimedEvent} from './TimedEvent.js';
import {YomKippurKatanEvent} from './YomKippurKatanEvent.js';
import {
  HolidayEvent,
  ChanukahEvent,
  AsaraBTevetEvent,
  RoshHashanaEvent,
  RoshChodeshEvent,
} from './HolidayEvent.js';

/**
 * Returns an array of holiday Events that occur on the given date, or
 * `undefined` if no holidays occur that day.
 *
 * When `il` is omitted, both Diaspora-only and Israel-only events are
 * returned (e.g. on the second day of a Yom Tov, both `"Pesach II"` for
 * Diaspora and any Israel-only events). Pass `true` or `false` to filter
 * to a single schedule.
 * @example
 * import {getHolidaysOnDate, HDate, months} from '@hebcal/core';
 * const events = getHolidaysOnDate(new HDate(15, months.NISAN, 5784), false);
 * events?.map(ev => ev.getDesc()); // ['Pesach I']
 * @param date Hebrew Date, Gregorian date, or absolute R.D. day number
 * @param [il] use the Israeli schedule for holidays
 */
export function getHolidaysOnDate(
  date: HDate | Date | number,
  il?: boolean
): HolidayEvent[] | undefined {
  let abs: number;
  let entry: YearEntry | undefined;
  const last = lastEntry;
  if (
    typeof date === 'number' &&
    Number.isInteger(date) &&
    last !== undefined &&
    date >= last.startAbs &&
    date <= last.endAbs
  ) {
    // Callers often walk day by day; skip the R.D. → Hebrew date
    // conversion while the date stays within the most recently used year.
    abs = date;
    entry = last;
  } else {
    const hd = HDate.isHDate(date) ? date : new HDate(date);
    abs = hdateToAbs(hd);
    entry = getYearEntry(hd.getFullYear());
  }
  const events = entry.map.get(abs);
  // if il isn't a boolean return both diaspora + IL for day
  if (il === undefined || events === undefined) {
    return events;
  }
  return events.filter(ev => ev.observedIn(il));
}

/**
 * Integer R.D. day number for `hd`. An `HDate` built from a fractional
 * number keeps the fraction in `abs()`, so normalize via its Hebrew date.
 */
function hdateToAbs(hd: HDate): number {
  const abs = hd.abs();
  return Number.isInteger(abs)
    ? abs
    : HDate.hebrew2abs(hd.getFullYear(), hd.getMonth(), hd.getDate());
}

const {
  CHAG,
  LIGHT_CANDLES_TZEIS,
  CHANUKAH_CANDLES,
  BEHAB,
  MINOR_FAST,
  SPECIAL_SHABBAT,
  MAJOR_FAST,
  MINOR_HOLIDAY,
  EREV,
} = flags;

const SUN = 0;
const TUE = 2;
const THU = 4;
const FRI = 5;
const SAT = 6;

const {NISAN, IYYAR, TAMUZ, AV, TISHREI, CHESHVAN, KISLEV, TEVET, ADAR_I, ADAR_II} =
  months;

/**
 * Holidays for an entire Hebrew year, indexed by `HDate.toString()`
 * (e.g. `'15 Nisan 5784'`). Returned by
 * {@link HebrewCalendar.getHolidaysForYear}. Because a single date can carry
 * more than one event, each key maps to an array. Entries are *not* filtered
 * by Israel vs. Diaspora — inspect `flags.IL_ONLY` / `flags.CHUL_ONLY`.
 * @deprecated use {@link HolidayYearRdMap}, keyed by R.D. day number
 */
export type HolidayYearMap = Map<string, HolidayEvent[]>;

/**
 * Holidays for an entire Hebrew year, indexed by R.D. (Rata Die) day number,
 * i.e. `HDate.abs()`. Returned by {@link getHolidaysForYearByRd}. Because a
 * single date can carry more than one event, each key maps to an array, in
 * approximate time-of-day order. Entries are *not* filtered by Israel vs.
 * Diaspora — use {@link Event.observedIn}.
 *
 * The map and its arrays are cached and shared by every caller, so they must
 * not be modified.
 */
export type HolidayYearRdMap = ReadonlyMap<number, readonly HolidayEvent[]>;

type MutableRdMap = Map<number, HolidayEvent[]>;

interface YearEntry {
  year: number;
  map: MutableRdMap;
  /** R.D. of 1 Tishrei */
  startAbs: number;
  /** R.D. of 29 Elul */
  endAbs: number;
}

const yearCache = new QuickLRU<number, YearEntry>({maxSize: 120});
/** Most recently used year, so day-by-day callers skip the LRU lookup */
let lastEntry: YearEntry | undefined;
const stringMapCache = new WeakMap<YearEntry, HolidayYearMap>();

function addToMap(map: MutableRdMap, ...events: HolidayEvent[]): void {
  for (const ev of events) {
    const key = ev.date.abs();
    const arr = map.get(key);
    if (arr !== undefined) {
      arr.push(ev);
    } else {
      map.set(key, [ev]);
    }
  }
}

/** @internal */
export const TIME_OF_DAY_DAWN = 0;
/** @internal */
export const TIME_OF_DAY_MORNING = 1;
/** @internal */
export const TIME_OF_DAY_MEVARCHIM = 2;
/** @internal */
export const TIME_OF_DAY_DAY = 3;
/** @internal */
export const TIME_OF_DAY_MIDDAY = 4;
/** @internal */
export const TIME_OF_DAY_LEARNING = 5;
/** @internal */
export const TIME_OF_DAY_EVENING = 6;
/** @internal */
export const TIME_OF_DAY_NIGHT = 7;

/**
 * Approximate time of day of an event, used to order events on the same date.
 * Events of equal rank keep the order in which they were created, and timed
 * events of equal rank are ordered by their time.
 * - Dawn: Fast begins for a minor fast, and a Latest Kiddush Levana before
 *   noon (which is never later than _alot hashachar_)
 * - Morning: the parsha, special Shabbatot (tied to the Torah or Haftarah
 *   reading), minor fasts (which begin at dawn) and Birkat Hachamah
 *   (recited at sunrise)
 * - Molad and Shabbat Mevarchim, announced in synagogue after the Torah
 *   reading
 * - Day: everything else, including Yizkor and the Omer count
 * - Midday: the deadlines for eating and burning chametz
 * - Daily learning
 * - Evening: Erev holidays, Chanukah candle-lighting and Leil Selichot
 * - Night: other timed events such as candle-lighting, Havdalah,
 *   Fast ends, and a Latest Kiddush Levana after noon
 * @internal
 */
export function timeOfDay(ev: Event): number {
  if (ev instanceof TimedEvent) {
    return timedEventTimeOfDay(ev);
  }
  const desc = ev.getDesc();
  if (ev.hasAnyFlag('EREV', 'CHANUKAH_CANDLES') || desc === hdesc.LEIL_SELICHOT) {
    return TIME_OF_DAY_EVENING;
  }
  if (
    ev.hasAnyFlag('PARSHA_HASHAVUA', 'SPECIAL_SHABBAT', 'MINOR_FAST') ||
    desc === hdesc.BIRKAT_HACHAMAH
  ) {
    return TIME_OF_DAY_MORNING;
  }
  if (ev.hasAnyFlag('SHABBAT_MEVARCHIM', 'MOLAD')) {
    return TIME_OF_DAY_MEVARCHIM;
  }
  if (
    ev.hasAnyFlag(
      'DAILY_LEARNING',
      'DAF_YOMI',
      'MISHNA_YOMI',
      'NACH_YOMI',
      'YERUSHALMI_YOMI'
    )
  ) {
    return TIME_OF_DAY_LEARNING;
  }
  return TIME_OF_DAY_DAY;
}

function timedEventTimeOfDay(ev: TimedEvent): number {
  const desc = ev.getDesc();
  if (desc === hdesc.SOF_ZMAN_ACHILAT_CHAMETZ || desc === hdesc.BIUR_CHAMETZ) {
    return TIME_OF_DAY_MIDDAY;
  }
  // A minor fast begins at dawn, but Tish'a B'Av at sunset the day before.
  // Latest Kiddush Levana is either before dawn or after nightfall.
  if (desc === hdesc.FAST_BEGINS || ev.hasFlag('KIDDUSH_LEVANA')) {
    // `eventTimeStr` is 24-hour local time; some engines format midnight as 24:00
    const hour = Number.parseInt(ev.eventTimeStr, 10) % 24;
    return hour < 12 ? TIME_OF_DAY_DAWN : TIME_OF_DAY_NIGHT;
  }
  return TIME_OF_DAY_NIGHT;
}

function addStaticHolidays(map: MutableRdMap, year: number): void {
  for (const h of staticHolidays) {
    const hd = new HDate(h.dd, h.mm, year);
    const attrs: {emoji?: string; cholHaMoedDay?: number} = {};
    if (h.emoji) attrs.emoji = h.emoji;
    if (h.chmDay) attrs.cholHaMoedDay = h.chmDay;
    addToMap(map, new HolidayEvent(hd, h.desc, h.flags, attrs));
  }
}

function addTishreiHolidays(map: MutableRdMap, year: number, RH: HDate): void {
  // standard holidays that don't shift based on year
  addToMap(map, new RoshHashanaEvent(RH, year, CHAG | LIGHT_CANDLES_TZEIS));
  const tzomGedaliahDay: number = RH.getDay() === THU ? 4 : 3;
  addToMap(
    map,
    new HolidayEvent(
      new HDate(tzomGedaliahDay, TISHREI, year),
      hdesc.TZOM_GEDALIAH,
      MINOR_FAST
    ),
    // first SAT after RH
    new HolidayEvent(
      new HDate(HDate.dayOnOrBefore(SAT, 7 + RH.abs())),
      hdesc.SHABBAT_SHUVA,
      SPECIAL_SHABBAT
    )
  );
}

function addChanukahAndTevet(map: MutableRdMap, year: number): void {
  const rchTevet = HDate.shortKislev(year)
    ? new HDate(1, TEVET, year)
    : new HDate(30, KISLEV, year);
  addToMap(
    map,
    new HolidayEvent(rchTevet, hdesc.CHAG_HABANOT, MINOR_HOLIDAY),
    new ChanukahEvent(
      new HDate(24, KISLEV, year),
      hdesc.CHANUKAH_1_CANDLE,
      EREV | MINOR_HOLIDAY | CHANUKAH_CANDLES,
      undefined
    )
  );
  // yes, we know Kislev 30-32 are wrong
  // HDate() corrects the month automatically
  for (let candles = 2; candles <= 8; candles++) {
    const hd = new HDate(23 + candles, KISLEV, year);
    addToMap(
      map,
      new ChanukahEvent(
        hd,
        `Chanukah: ${candles} Candles`,
        MINOR_HOLIDAY | CHANUKAH_CANDLES,
        candles - 1
      )
    );
  }
  addToMap(
    map,
    new ChanukahEvent(
      new HDate(32, KISLEV, year),
      hdesc.CHANUKAH_8TH_DAY,
      MINOR_HOLIDAY,
      8
    ),
    new AsaraBTevetEvent(new HDate(10, TEVET, year), hdesc.ASARA_BTEVET, MINOR_FAST)
  );
}

function addPesachSeasonHolidays(
  map: MutableRdMap,
  year: number,
  pesach: HDate
): void {
  const pesachAbs = pesach.abs();
  const haChodeshAbs = HDate.dayOnOrBefore(SAT, pesachAbs - 14);
  addToMap(
    map,
    new HolidayEvent(
      new HDate(HDate.dayOnOrBefore(SAT, pesachAbs - 43)),
      hdesc.SHABBAT_SHEKALIM,
      SPECIAL_SHABBAT
    ),
    new HolidayEvent(
      new HDate(HDate.dayOnOrBefore(SAT, pesachAbs - 30)),
      hdesc.SHABBAT_ZACHOR,
      SPECIAL_SHABBAT
    ),
    new HolidayEvent(
      new HDate(pesachAbs - (pesach.getDay() === TUE ? 33 : 31)),
      hdesc.TAANIT_ESTHER,
      MINOR_FAST
    ),
    new HolidayEvent(
      new HDate(haChodeshAbs - 7),
      hdesc.SHABBAT_PARAH,
      SPECIAL_SHABBAT
    ),
    new HolidayEvent(
      new HDate(haChodeshAbs),
      hdesc.SHABBAT_HACHODESH,
      SPECIAL_SHABBAT
    ),
    new HolidayEvent(
      new HDate(HDate.dayOnOrBefore(SAT, pesachAbs - 1)),
      hdesc.SHABBAT_HAGADOL,
      SPECIAL_SHABBAT
    ),
    new HolidayEvent(
      // if the fast falls on Shabbat, move to Thursday
      pesach.prev().getDay() === SAT
        ? pesach.onOrBefore(THU)
        : new HDate(14, NISAN, year),
      hdesc.TAANIT_BECHOROT,
      MINOR_FAST
    )
  );
}

function addLeilSelichot(map: MutableRdMap, year: number): void {
  addToMap(
    map,
    new HolidayEvent(
      new HDate(
        HDate.dayOnOrBefore(SAT, new HDate(1, TISHREI, year + 1).abs() - 4)
      ),
      hdesc.LEIL_SELICHOT,
      MINOR_HOLIDAY,
      {emoji: '🕍'}
    )
  );
}

function addPurimVariants(map: MutableRdMap, year: number, pesach: HDate): void {
  if (pesach.getDay() === SUN) {
    addToMap(
      map,
      new HolidayEvent(
        new HDate(16, ADAR_II, year),
        hdesc.PURIM_MESHULASH,
        MINOR_HOLIDAY
      )
    );
  }
  if (HDate.isLeapYear(year)) {
    addToMap(
      map,
      new HolidayEvent(
        new HDate(14, ADAR_I, year),
        hdesc.PURIM_KATAN,
        MINOR_HOLIDAY,
        {emoji: '🎭️'}
      ),
      new HolidayEvent(
        new HDate(15, ADAR_I, year),
        hdesc.SHUSHAN_PURIM_KATAN,
        MINOR_HOLIDAY,
        {emoji: '🎭️'}
      )
    );
  }
}

function addSummerFasts(map: MutableRdMap, year: number): void {
  let tamuz17 = new HDate(17, TAMUZ, year);
  let tamuz17attrs: {observed: boolean} | undefined;
  if (tamuz17.getDay() === SAT) {
    tamuz17 = new HDate(18, TAMUZ, year);
    tamuz17attrs = {observed: true};
  }
  addToMap(
    map,
    new HolidayEvent(tamuz17, hdesc.TZOM_TAMMUZ, MINOR_FAST, tamuz17attrs)
  );

  let av9dt = new HDate(9, AV, year);
  let av9title = hdesc.TISHA_BAV;
  let av9attrs: {observed: boolean} | undefined;
  if (av9dt.getDay() === SAT) {
    av9dt = av9dt.next();
    av9attrs = {observed: true};
    av9title += ' (observed)';
  }
  const av9abs = av9dt.abs();
  addToMap(
    map,
    new HolidayEvent(
      new HDate(HDate.dayOnOrBefore(SAT, av9abs)),
      hdesc.SHABBAT_CHAZON,
      SPECIAL_SHABBAT
    ),
    new HolidayEvent(
      av9dt.prev(),
      hdesc.EREV_TISHA_BAV,
      EREV | MAJOR_FAST,
      av9attrs
    ),
    new HolidayEvent(av9dt, av9title, MAJOR_FAST, av9attrs),
    new HolidayEvent(
      new HDate(HDate.dayOnOrBefore(SAT, av9abs + 7)),
      hdesc.SHABBAT_NACHAMU,
      SPECIAL_SHABBAT
    )
  );
}

function daysInPreviousMonth(month: number, year: number): number {
  return month === NISAN
    ? HDate.daysInMonth(HDate.monthsInYear(year - 1), year - 1)
    : HDate.daysInMonth(month - 1, year);
}

function addRoshChodesh(map: MutableRdMap, year: number): void {
  const monthsInYear = HDate.monthsInYear(year);
  for (let month = 1; month <= monthsInYear; month++) {
    const monthName = HDate.getMonthName(month, year);
    if (daysInPreviousMonth(month, year) === 30) {
      addToMap(map, new RoshChodeshEvent(new HDate(1, month, year), monthName));
      addToMap(
        map,
        new RoshChodeshEvent(new HDate(30, month - 1, year), monthName)
      );
    } else if (month !== TISHREI) {
      addToMap(map, new RoshChodeshEvent(new HDate(1, month, year), monthName));
    }
  }
}

function addYomKippurKatan(map: MutableRdMap, year: number): void {
  const monthsInYear = HDate.monthsInYear(year);
  // start at Iyyar because one may not fast during Nisan
  for (let month = IYYAR; month <= monthsInYear; month++) {
    const nextMonth = month + 1;
    // Yom Kippur Katan is not observed on the day before Rosh Hashanah.
    // Not observed prior to Rosh Chodesh Cheshvan because Yom Kippur has just passed.
    // Not observed before Rosh Chodesh Tevet, because that day is Hanukkah.
    if (nextMonth === TISHREI || nextMonth === CHESHVAN || nextMonth === TEVET) {
      continue;
    }
    let ykk = new HDate(29, month, year);
    const dow = ykk.getDay();
    if (dow === FRI || dow === SAT) {
      ykk = ykk.onOrBefore(THU);
    }
    const nextMonthName = HDate.getMonthName(nextMonth, year);
    addToMap(map, new YomKippurKatanEvent(ykk, nextMonthName));
  }
}

function addBehab(map: MutableRdMap, year: number): void {
  for (const month of [CHESHVAN, IYYAR]) {
    const roshChodesh = new HDate(1, month, year);
    let shabbos = new HDate(HDate.dayOnOrBefore(SAT, roshChodesh.abs() + 6));
    if (shabbos.abs() === roshChodesh.abs()) {
      shabbos = new HDate(shabbos.abs() + 7);
    }
    const fastDays = [2, 5, 9].map(offset => new HDate(shabbos.abs() + offset));
    if (month === IYYAR && fastDays[2].getDate() === 14) {
      fastDays[2] = new HDate(17, IYYAR, year);
    }
    for (const hd of fastDays) {
      addToMap(map, new HolidayEvent(hd, hdesc.TAANIT_BEHAB, MINOR_FAST | BEHAB));
    }
  }
}

/**
 * Returns the holidays for an entire Hebrew year as a `Map` indexed by R.D.
 * (Rata Die) day number, i.e. `HDate.abs()`. These events are not filtered by
 * Israel vs. Diaspora holiday scheme; use {@link Event.observedIn} to do that.
 *
 * Includes Rosh Chodesh, fasts, Yom Kippur Katan, Special Shabbatot, etc.,
 * but does not generate candle-lighting times, Torah readings, or Omer days.
 * The result is cached in an internal LRU and shared between callers, so it
 * must not be modified.
 * @example
 * import {getHolidaysForYearByRd, HDate, months} from '@hebcal/core';
 * const map = getHolidaysForYearByRd(5784);
 * const rd = new HDate(15, months.SHVAT, 5784).abs();
 * map.get(rd)?.map(ev => ev.getDesc()); // ['Tu BiShvat']
 * @param year Hebrew year
 */
export function getHolidaysForYearByRd(year: number): HolidayYearRdMap {
  return getYearEntry(year).map;
}

/**
 * Lower-level holidays interface, which returns a `Map` of `Event`s indexed by
 * `HDate.toString()`. These events must filtered especially for `flags.IL_ONLY`
 * or `flags.CHUL_ONLY` depending on Israel vs. Diaspora holiday scheme.
 *
 * Builds (once per cached year) a string-keyed copy of
 * {@link getHolidaysForYearByRd}; the event arrays are shared with it.
 * @deprecated use {@link getHolidaysForYearByRd}
 * @internal
 */
export function getHolidaysForYear_(year: number): HolidayYearMap {
  const entry = getYearEntry(year);
  let strMap = stringMapCache.get(entry);
  if (strMap === undefined) {
    strMap = new Map();
    for (const [abs, events] of entry.map) {
      strMap.set(new HDate(abs).toString(), events);
    }
    stringMapCache.set(entry, strMap);
  }
  return strMap;
}

function getYearEntry(year: number): YearEntry {
  const last = lastEntry;
  if (last !== undefined && last.year === year) {
    return last;
  }
  const entry = yearCache.get(year) ?? makeYearEntry(year);
  lastEntry = entry;
  return entry;
}

function makeYearEntry(year: number): YearEntry {
  if (typeof year !== 'number') {
    throw new TypeError(`bad Hebrew year: ${year}`);
  }
  if (year < 1 || year > 32658) {
    throw new RangeError(`Hebrew year ${year} out of range 1-32658`);
  }

  const RH = new HDate(1, TISHREI, year);
  const pesach = new HDate(15, NISAN, year);
  const map: MutableRdMap = new Map();

  addStaticHolidays(map, year);
  addTishreiHolidays(map, year, RH);
  addChanukahAndTevet(map, year);
  addPesachSeasonHolidays(map, year, pesach);
  addLeilSelichot(map, year);
  addPurimVariants(map, year, pesach);
  addToMap(map, ...modernHolidaysForYear(year));
  addSummerFasts(map, year);
  addRoshChodesh(map, year);
  addYomKippurKatan(map, year);
  addBehab(map, year);

  const sedra = getSedra(year, false);
  const beshalachHd = sedra.find(15);
  if (beshalachHd === null) {
    throw new Error(`Parashat Beshalach not found in year ${year}`);
  }
  addToMap(
    map,
    new HolidayEvent(beshalachHd, hdesc.SHABBAT_SHIRAH, SPECIAL_SHABBAT)
  );

  // Birkat Hachamah appears only once every 28 years
  const birkatHaChama = getBirkatHaChama(year);
  if (birkatHaChama !== undefined) {
    const hd = new HDate(birkatHaChama);
    addToMap(
      map,
      new HolidayEvent(hd, hdesc.BIRKAT_HACHAMAH, MINOR_HOLIDAY, {emoji: '☀️'})
    );
  }

  for (const arr of map.values()) {
    arr.sort((a, b) => timeOfDay(a) - timeOfDay(b));
  }

  const entry: YearEntry = {
    year,
    map,
    startAbs: RH.abs(),
    endAbs: HDate.hebrew2abs(year + 1, TISHREI, 1) - 1,
  };
  yearCache.set(year, entry);
  return entry;
}

/** 28 years of 365.25 days */
const BIRKAT_HACHAMAH_CYCLE_DAYS = 10227;
const BIRKAT_HACHAMAH_EPOCH_OFFSET = 1373429;
const BIRKAT_HACHAMAH_REMAINDER = 172;

/**
 * Birkat Hachamah appears only once every 28 years.
 * Although almost always in Nisan, it can occur in Adar II.
 *   - 27 Adar II 5461 (Gregorian year 1701)
 *   - 29 Adar II 5993 (Gregorian year 2233)
 *
 * Due to drift, this will eventually slip into Iyyar
 *   - 2 Iyyar 7141 (Gregorian year 3381)
 */
function getBirkatHaChama(year: number): number | undefined {
  const leap = HDate.isLeapYear(year);
  const startMonth = leap ? ADAR_II : NISAN;
  const startDay = leap ? 20 : 1;
  const baseRd = HDate.hebrew2abs(year, startMonth, startDay);
  for (let day = 0; day <= 40; day++) {
    const abs = baseRd + day;
    const elapsed = abs + BIRKAT_HACHAMAH_EPOCH_OFFSET;
    if (elapsed % BIRKAT_HACHAMAH_CYCLE_DAYS === BIRKAT_HACHAMAH_REMAINDER) {
      return abs;
    }
  }
  return undefined;
}

/**
 * Returns a sorted array of holidays observed during the given Hebrew year,
 * filtered by Israel vs. Diaspora schedule.
 *
 * Includes Rosh Chodesh, fasts, special Shabbatot, modern holidays, etc.,
 * but does not generate candle-lighting times, Torah readings, or Omer days.
 * Use {@link calendar} for those.
 * @example
 * import {getHolidaysForYearArray} from '@hebcal/core';
 * const events = getHolidaysForYearArray(5784, false);
 * console.log(events[0].getDesc()); // 'Rosh Hashana 5784'
 * @param year Hebrew year
 * @param il use the Israeli schedule for holidays
 */
export function getHolidaysForYearArray(year: number, il: boolean): HolidayEvent[] {
  const {map, startAbs, endAbs} = getYearEntry(year);
  const days: number[] = [];
  for (const abs of map.keys()) {
    if (abs >= startAbs && abs <= endAbs) {
      days.push(abs);
    }
  }
  days.sort((a, b) => a - b);
  const events: HolidayEvent[] = [];
  for (const abs of days) {
    for (const ev of map.get(abs)!) {
      if (ev.observedIn(il)) {
        events.push(ev);
      }
    }
  }
  return events;
}
