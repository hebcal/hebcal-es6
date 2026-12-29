import {Locale} from './locale.js';
import {
  abs2greg,
  getMonthName,
  HDate,
  hebrew2abs,
  months,
  monthsInYear,
} from '@hebcal/hdate';
import {CalOptions, DailyLearningValue} from './CalOptions.js';
import {
  makeCandleEvent,
  makeFastStartEnd,
  makeWeekdayChanukahCandleLighting,
} from './candles.js';
import {Event, flags} from './event.js';
import {getStartAndEnd} from './getStartAndEnd.js';
import {HebrewDateEvent} from './HebrewDateEvent.js';
import {
  HolidayYearRdMap,
  getHolidaysForYearByRd,
  untimedTimeOfDay,
  TIME_OF_DAY_DAWN,
  TIME_OF_DAY_MIDDAY,
  TIME_OF_DAY_NIGHT,
} from './holidays.js';
import {ParshaEvent} from './ParshaEvent.js';
import {Sedra, getSedra} from './sedra.js';
import {TimedEvent, HavdalahEvent} from './TimedEvent.js';
import {DailyLearning} from './DailyLearning.js';
import {KiddushLevanaEvent, makeKiddushLevanaEvent} from './KiddushLevanaEvent.js';
import {ChanukahEvent, HolidayEvent} from './HolidayEvent.js';
import {MevarchimChodeshEvent} from './MevarchimChodeshEvent.js';
import {MoladEvent, Molad} from './molad.js';
import {OmerEvent, getOmerDay} from './omer.js';
import {Zmanim} from './zmanim.js';
import {Location} from './location.js';
import {holidayDesc as hdesc} from './staticHolidays.js';
import {DEG_7_POINT_083, DEG_8_POINT_5} from './zenith.js';

/**
 * Calculates holidays and other Hebrew calendar events based on {@link CalOptions}.
 *
 * Each holiday is represented by an {@link Event} object which includes a date,
 * a description, flags and optional attributes.
 * If given no options, returns holidays for the Diaspora for the current Gregorian year.
 *
 * The date range returned by this function can be controlled by:
 * * `options.year` - Gregorian (e.g. 1993) or Hebrew year (e.g. 5749)
 * * `options.isHebrewYear` - to interpret `year` as Hebrew year
 * * `options.numYears` - generate calendar for multiple years (default 1, maximum 2000)
 * * `options.month` - Gregorian or Hebrew month (to filter results to a single month)
 *
 * Alternatively, specify start and end days with `Date` or {@link HDate} instances:
 * * `options.start` - use specific start date (requires `end` date)
 * * `options.end` - use specific end date (requires `start` date)
 *
 * Unless `options.noHolidays == true`, default holidays include:
 * * Major holidays - Rosh Hashana, Yom Kippur, Pesach, Sukkot, etc.
 * * Minor holidays - Purim, Chanukah, Tu BiShvat, Lag BaOmer, etc.
 * * Minor fasts - Ta'anit Esther, Tzom Gedaliah, etc. (unless `options.noMinorFast`)
 * * Special Shabbatot - Shabbat Shekalim, Zachor, etc. (unless `options.noSpecialShabbat`)
 * * Modern Holidays - Yom HaShoah, Yom HaAtzma'ut, etc. (unless `options.noModern`)
 * * Rosh Chodesh (unless `options.noRoshChodesh`)
 *
 * Holiday and Torah reading schedules differ between Israel and the Disapora.
 * Set `options.il=true` to use the Israeli schedule, or `options.il=false` to use
 * the Diaspora schedule. If omitted, `options.location` determines the schedule.
 *
 * Additional non-default event types can be specified:
 * * Parashat HaShavua - weekly Torah Reading on Saturdays (`options.sedrot`)
 * * Counting of the Omer (`options.omer`)
 * * Shabbat Mevarchim HaChodesh on Saturday before Rosh Chodesh (`options.shabbatMevarchim`)
 * * Molad announcement on Saturday before Rosh Chodesh (`options.molad`)
 * * Yom Kippur Katan (`options.yomKippurKatan`)
 * * BeHaB fast days after Pesach and Sukkot (`options.behab`)
 * * Yizkor (`options.yizkor`)
 * * Latest time for Kiddush Levana, according to the Maharil
 *   (`options.kiddushLevanaMaharil`, requires `options.location`;
 *   see {@link KiddushLevanaEvent})
 *
 * Daily Study of texts are supported by the
 * {@link https://github.com/hebcal/hebcal-learning @hebcal/learning} package,
 * for example:
 * * Babylonian Talmud Daf Yomi (`options.dailyLearning.dafYomi`)
 * * Jerusalem Talmud (Yerushalmi) Yomi (`options.dailyLearning.yerushalmi`)
 * * Mishna Yomi (`options.dailyLearning.mishnaYomi`)
 * * Nach Yomi (`options.dailyLearning.nachYomi`)
 *
 * Candle-lighting and Havdalah times are approximated using latitude and longitude
 * specified by the {@link Location} class. The `Location` class contains a small
 * database of cities with their associated geographic information and time-zone information.
 * If you ever have any doubts about Hebcal's times, consult your local halachic authority.
 * If you enter geographic coordinates above the arctic circle or antarctic circle,
 * the times are guaranteed to be wrong.
 *
 * To add candle-lighting options, set `options.candlelighting=true` and set
 * `options.location` to an instance of `Location`. By default, candle lighting
 * time is 18 minutes before sundown in the Diaspora and 20 minutes before
 * sundown in Israel (40 minutes for Jerusalem,
 * 30 minutes for Haifa and Zikhron Ya'akov) and Havdalah is
 * calculated according to Tzeit Hakochavim - Nightfall (the point when 3 small stars
 * are observable in the night time sky with the naked eye). The default Havdalah
 * option (Tzeit Hakochavim) is calculated when the sun is 8.5° below the horizon.
 * These defaults can be changed using these options:
 * * `options.candleLightingMins` - minutes before sundown to light candles
 * * `options.havdalahMins` - minutes after sundown for Havdalah (typical values are 42, 50, or 72).
 *    Havdalah times are suppressed when `options.havdalahMins=0`.
 * * `options.havdalahDeg` - degrees for solar depression for Havdalah.
 *    Default is 8.5 degrees for 3 small stars. Use 7.083 degrees for 3 medium-sized stars.
 *    Havdalah times are suppressed when `options.havdalahDeg=0`.
 *
 * If both `options.candlelighting=true` and `options.location` is specified,
 * Chanukah candle-lighting times and minor fast start/end times will also be generated.
 * Chanukah candle-lighting is at Bein HaShmashos (13.5 minutes before
 * the sun is 7.083° below the horizon in the evening)
 * on weekdays, at regular candle-lighting time on Fridays, and at regular Havdalah time on
 * Saturday night (see above).
 *
 * Minor fasts begin at Alot HaShachar (sun is 16.1° below the horizon in the morning).
 * They end when 3 medium-sized stars are observable in the night sky (sun is 7.083°
 * below the horizon in the evening) in the Diaspora, or 15 minutes after sunset in
 * Israel (Rabbi Deblitzky's practice). Override with:
 * * `options.fastStartDeg` - degrees of solar depression for the start of a minor fast
 * * `options.fastStartMins` - minutes before sunrise for the start of a minor fast
 *   (mutually exclusive with `options.fastStartDeg`)
 * * `options.fastEndDeg` - degrees of solar depression for the end of a minor fast
 * * `options.fastEndMins` - minutes after sunset for the end of a minor fast
 *   (mutually exclusive with `options.fastEndDeg`)
 *
 * Tish'a B'Av is different: it always begins at sunset on the previous day, and
 * by default ends at tzeit 6.45° (Rabbi Yechiel Michel Tucazinsky), ignoring the
 * minor fast options above. Override its end with:
 * * `options.tishaBavEndDeg` - degrees of solar depression for the end of Tish'a B'Av
 * * `options.tishaBavEndMins` - minutes after sunset for the end of Tish'a B'Av
 *   (mutually exclusive with `options.tishaBavEndDeg`)
 *
 * When a minor fast falls on a Friday the end time is
 * suppressed, because Shabbat begins before nightfall.
 *
 * Two options also exist for generating an Event with the Hebrew date:
 * * `options.addHebrewDates` - print the Hebrew date for the entire date range
 * * `options.addHebrewDatesForEvents` - print the Hebrew date for dates with some events
 *
 * Events are returned in date order. Events on the same date are ordered by
 * approximate time of day: timed events before dawn (Fast begins, an early
 * Latest Kiddush Levana), then the parsha, special Shabbatot and minor fasts,
 * then the Molad and Shabbat Mevarchim, then other holidays, Yizkor and the
 * Omer, then the chametz deadlines on Erev Pesach, then daily learning, then
 * evening holidays (Erev holidays, Chanukah), and finally the remaining timed
 * events (candle-lighting, Havdalah, Fast ends) in order of time. When
 * `options.addHebrewDates` or `options.addHebrewDatesForEvents` adds a Hebrew
 * date event, it comes first.
 *
 * Lastly, translation and transliteration of event titles is controlled by
 * `options.locale` and the {@link Locale} API.
 * `@hebcal/core` supports three locales by default:
 * * `en` - default, Sephardic transliterations (e.g. "Shabbat")
 * * `ashkenazi` - Ashkenazi transliterations (e.g. "Shabbos")
 * * `he` - Hebrew (e.g. "שַׁבָּת")
 *
 * Additional locales (such as `ru` or `fr`) are supported by the
 * {@link https://github.com/hebcal/hebcal-locales @hebcal/locales} package
 *
 * @example
 * import {calendar, Location} from '@hebcal/core';
 * const options: CalOptions = {
 *   year: 1981,
 *   isHebrewYear: false,
 *   candlelighting: true,
 *   location: Location.lookup('San Francisco'),
 *   sedrot: true,
 *   omer: true,
 * };
 * const events = calendar(options);
 * for (const ev of events) {
 *   const hd = ev.getDate();
 *   const date = hd.greg();
 *   console.log(date.toLocaleDateString(), ev.render('en'), hd.toString());
 * }
 */
export function calendar(options: CalOptions = {}): Event[] {
  return calendarImpl(options, true);
}

/**
 * Implementation of {@link calendar}. `allowSparse=false` forces the
 * visit-every-day path; tests use it to check the sparse path against it.
 * @internal
 */
export function calendarImpl(options: CalOptions, allowSparse: boolean): Event[] {
  options = {...options}; // so we can modify freely
  const hasUserMask = typeof options.mask === 'number';
  // before checkCandleOptions(), because the mask can enable options
  options.mask = getMaskFromOptions(options);
  checkCandleOptions(options);
  const location = (options.location = options.location || defaultLocation);
  const il = (options.il = options.il ?? location.getIsrael());
  if (options.locale) {
    const locale = options.locale;
    if (locale && typeof locale !== 'string') {
      throw new TypeError(`Invalid options.locale: ${locale}`);
    }
    if (!Locale.hasLocale(locale)) {
      throw new TypeError(
        `Locale '${locale}' not found; did you forget to import @hebcal/locales?`
      );
    }
  } else {
    options.locale = 'en';
  }

  const evts: Event[] = [];
  let sedra: Sedra | undefined;
  let holidaysYear: HolidayYearRdMap | undefined;
  let currentYear = -1;
  let yearStartAbs = 0;
  let yearEndAbs = -1;
  let kiddushLevanaMonth = -1;
  let kiddushLevanaEv: KiddushLevanaEvent | undefined;
  const startAndEnd = getStartAndEnd(options);
  warnUnrecognizedOptions(options);
  const startAbs = startAndEnd[0];
  const endAbs = startAndEnd[1];
  const startGreg = abs2greg(startAbs);
  const startGregYear = startGreg.getFullYear();
  if (startGregYear < 100 || startGregYear > 9999) {
    options.candlelighting = false;
    options.sedrot = false;
    options.dailyLearning = {};
  }
  const visit =
    allowSparse && !needsEveryDay(options)
      ? makeSparseDays(startAbs, endAbs, options)
      : undefined;
  for (let abs = startAbs; abs <= endAbs; abs++) {
    if (visit !== undefined && visit[abs - startAbs] === 0) {
      continue;
    }
    // reuse a cached holiday's HDate when the day has one (HDate is
    // immutable); the table is keyed by abs, so its date is this day
    const hd =
      (abs >= yearStartAbs &&
        abs <= yearEndAbs &&
        holidaysYear!.get(abs)?.[0]?.getDate()) ||
      new HDate(abs);
    const hyear = hd.getFullYear();
    if (hyear !== currentYear) {
      currentYear = hyear;
      holidaysYear = getHolidaysForYearByRd(currentYear);
      yearStartAbs = hebrew2abs(hyear, months.TISHREI, 1);
      yearEndAbs = hebrew2abs(hyear + 1, months.TISHREI, 1) - 1;
      if (options.sedrot) {
        sedra = getSedra(currentYear, il);
      }
    }
    const prevEventsLength = evts.length;
    const dow = hd.getDay();
    const isFriday = dow === FRI;
    const isSaturday = dow === SAT;
    let candlesEv: TimedEvent | undefined;
    const holidays0 = holidaysYear!.get(abs) || [];
    const holidays = holidays0.filter(ev => ev.observedIn(il));
    if (options.sedrot && isSaturday) {
      const parsha0 = sedra!.lookup(abs);
      if (!parsha0.chag) {
        evts.push(new ParshaEvent(parsha0));
      }
    }
    if (isSaturday && (options.molad || options.shabbatMevarchim)) {
      evts.push(...makeMoladAndMevarchimChodesh(hd, options));
    }
    for (const ev of holidays) {
      candlesEv = appendHolidayAndRelated(
        candlesEv,
        evts,
        ev,
        options,
        isFriday,
        isSaturday,
        hasUserMask
      );
    }
    const mm = hd.getMonth();
    const dd = hd.getDate();
    // When Erev Pesach falls on Shabbat, burning chametz is moved to Friday.
    if (isFriday && options.candlelighting && mm === months.NISAN && dd === 13) {
      const biurEv = makeBiurChametzEvent(hd, options);
      if (biurEv) {
        evts.push(biurEv);
      }
    }
    if (options.yizkor) {
      if (
        (mm === months.TISHREI && (dd === 10 || dd === 22)) ||
        (mm === NISAN && dd === (il ? 21 : 22)) ||
        (mm === SIVAN && dd === (il ? 6 : 7))
      ) {
        const linkedEvent = holidays[0];
        const ev = new Event(hd, hdesc.YIZKOR, flags.YIZKOR, {
          emoji: '🕯️',
          linkedEvent,
        });
        evts.push(ev);
      }
    }
    const dailyLearning = options.dailyLearning;
    let numDailyLearning = 0;
    if (typeof dailyLearning === 'object' && dailyLearning !== null) {
      const events = makeDailyLearning(hd, dailyLearning, il);
      numDailyLearning = events.length;
      if (numDailyLearning) {
        evts.push(...events);
      }
    }
    if (options.omer) {
      const omerEv = makeOmerEvent(hd, options);
      if (omerEv) {
        evts.push(omerEv);
      }
    }
    if (!candlesEv && options.candlelighting && (isFriday || isSaturday)) {
      candlesEv = makeCandleEvent(undefined, hd, options, isFriday, isSaturday);
      if (isFriday && candlesEv && sedra) {
        const parsha = sedra.lookup(abs);
        if (!parsha.chag) {
          const pe = new ParshaEvent(parsha);
          candlesEv.memo = pe.render(options.locale);
        } else {
          candlesEv.memo = Locale.gettext(parsha.parsha[0], options.locale);
        }
      }
    }
    // suppress Havdalah when options.havdalahMins=0 or options.havdalahDeg=0
    if (
      candlesEv instanceof HavdalahEvent &&
      (options.havdalahMins === 0 || options.havdalahDeg === 0)
    ) {
      candlesEv = undefined;
    }
    if (candlesEv) {
      evts.push(candlesEv);
    }
    if (options.kiddushLevanaMaharil && dd >= 9 && dd <= 17) {
      // The event usually falls between the 11th and the 16th, but may be
      // moved back to candle-lighting before a Shabbat or Yom Tov
      const monthKey = hyear * 100 + mm;
      if (monthKey !== kiddushLevanaMonth) {
        kiddushLevanaMonth = monthKey;
        kiddushLevanaEv = makeKiddushLevanaEvent(hyear, mm, options);
      }
      if (kiddushLevanaEv?.getDate().abs() === abs) {
        evts.push(kiddushLevanaEv);
      }
    }
    sortByTimeOfDay(evts, prevEventsLength);
    if (
      options.addHebrewDates ||
      (options.addHebrewDatesForEvents &&
        prevEventsLength !== evts.length - numDailyLearning)
    ) {
      const e2 = new HebrewDateEvent(hd);
      if (prevEventsLength === evts.length) {
        evts.push(e2);
      } else {
        evts.splice(prevEventsLength, 0, e2);
      }
    }
  }
  return evts;
}

const FRI = 5;
const SAT = 6;

/**
 * True when some option can add an event on a day that has no holiday
 * (or, for molad/Shabbat Mevarchim, on a Saturday). Otherwise calendar()
 * only needs to visit the days returned by {@link makeSparseDays}, and
 * produces identical output: it runs the same per-day code on those days.
 */
function needsEveryDay(options: CalOptions): boolean {
  if (
    options.candlelighting ||
    options.sedrot ||
    options.omer ||
    options.addHebrewDates ||
    options.addHebrewDatesForEvents ||
    options.kiddushLevanaMaharil ||
    options.yizkor
  ) {
    return true;
  }
  const dailyLearning = options.dailyLearning;
  return (
    typeof dailyLearning === 'object' &&
    dailyLearning !== null &&
    Object.values(dailyLearning).some(Boolean)
  );
}

/**
 * Marks (with 1) each day in `[startAbs, endAbs]` that has an entry in its
 * Hebrew year's holiday table, plus every Saturday when molad or Shabbat
 * Mevarchim is requested. Holiday tables are cached per Hebrew year, so this
 * skips constructing an `HDate` for the ~3/4 of days with nothing on them.
 */
function makeSparseDays(
  startAbs: number,
  endAbs: number,
  options: CalOptions
): Uint8Array {
  const visit = new Uint8Array(endAbs - startAbs + 1);
  const startYear = new HDate(startAbs).getFullYear();
  const endYear = new HDate(endAbs).getFullYear();
  for (let hy = startYear; hy <= endYear; hy++) {
    // a year's table may hold days of adjacent years (e.g. Erev Rosh
    // Hashana); calendar() reads each day from its own year's table
    const lo = Math.max(startAbs, hebrew2abs(hy, months.TISHREI, 1));
    const hi = Math.min(endAbs, hebrew2abs(hy + 1, months.TISHREI, 1) - 1);
    for (const abs of getHolidaysForYearByRd(hy).keys()) {
      if (abs >= lo && abs <= hi) {
        visit[abs - startAbs] = 1;
      }
    }
  }
  if (options.molad || options.shabbatMevarchim) {
    const firstSat = HDate.dayOnOrBefore(SAT, startAbs + 6);
    for (let abs = firstSat; abs <= endAbs; abs += 7) {
      visit[abs - startAbs] = 1;
    }
  }
  return visit;
}

const {NISAN, SIVAN, ELUL} = months;

const {
  LIGHT_CANDLES,
  YOM_TOV_ENDS,
  CHUL_ONLY,
  IL_ONLY,
  LIGHT_CANDLES_TZEIS,
  CHANUKAH_CANDLES,
  MINOR_FAST,
  SPECIAL_SHABBAT,
  MODERN_HOLIDAY,
  MAJOR_FAST,
  ROSH_CHODESH,
  PARSHA_HASHAVUA,
  DAF_YOMI,
  MISHNA_YOMI,
  NACH_YOMI,
  YERUSHALMI_YOMI,
  OMER_COUNT,
  SHABBAT_MEVARCHIM,
  MINOR_HOLIDAY,
  EREV,
  CHOL_HAMOED,
  YOM_KIPPUR_KATAN,
  YIZKOR,
  BEHAB,
  KIDDUSH_LEVANA,
  MOLAD,
} = flags;

const unrecognizedAlreadyWarned = new Set<string>();
// The "as const satisfies Record<keyof CalOptions, 1>" line lets
// compiler flag any CalOptions field missing from the list
const RECOGNIZED_OPTIONS = {
  location: 1,
  year: 1,
  isHebrewYear: 1,
  month: 1,
  numYears: 1,
  start: 1,
  end: 1,
  candlelighting: 1,
  candleLightingMins: 1,
  havdalahMins: 1,
  havdalahDeg: 1,
  fastEndDeg: 1,
  fastEndMins: 1,
  fastStartDeg: 1,
  fastStartMins: 1,
  tishaBavEndDeg: 1,
  tishaBavEndMins: 1,
  sedrot: 1,
  il: 1,
  noMinorFast: 1,
  noModern: 1,
  shabbatMevarchim: 1,
  noRoshChodesh: 1,
  noSpecialShabbat: 1,
  noHolidays: 1,
  omer: 1,
  molad: 1,
  locale: 1,
  addHebrewDates: 1,
  addHebrewDatesForEvents: 1,
  mask: 1,
  yomKippurKatan: 1,
  behab: 1,
  hour12: 1,
  dailyLearning: 1,
  useElevation: 1,
  yizkor: 1,
  kiddushLevanaMaharil: 1,
} as const satisfies Record<keyof CalOptions, 1>;
const recognizedKeys: ReadonlySet<string> = new Set(
  Object.keys(RECOGNIZED_OPTIONS)
);

function warnUnrecognizedOptions(options: CalOptions) {
  for (const k of Object.keys(options)) {
    if (!recognizedKeys.has(k) && !unrecognizedAlreadyWarned.has(k)) {
      console.warn(`Ignoring unrecognized HebrewCalendar option: ${k}`);
      unrecognizedAlreadyWarned.add(k);
    }
  }
  if (options.dailyLearning) {
    for (const [k, val] of Object.entries(options.dailyLearning)) {
      // Resolve aliases (e.g. `yerushalmi` -> `yerushalmi-vilna`) the same way
      // makeDailyLearning() does, so a valid option doesn't warn spuriously.
      const name = dailyLearningName(k, val);
      if (!unrecognizedAlreadyWarned.has(k) && !DailyLearning.has(name)) {
        console.warn(`Ignoring unrecognized DailyLearning calendar: ${k}`);
        unrecognizedAlreadyWarned.add(k);
      }
    }
  }
}

const israelCityOffset: Readonly<Record<string, number>> = {
  Jerusalem: 40,
  Haifa: 30,
  "Zikhron Ya'aqov": 30,
  "Zikhron Ya'akov": 30,
  'Zikhron Yaakov': 30,
  "Zichron Ya'akov": 30,
  'Zichron Yaakov': 30,
};

const geoIdCandleOffset: Readonly<Record<string, number>> = {
  '281184': 40, // Jerusalem
  '294801': 30, // Haifa
  '293067': 30, // Zikhron Yaakov
};

/**
 * Modifies options in-place
 */
function checkCandleOptions(options: CalOptions) {
  if (!options.candlelighting && !options.kiddushLevanaMaharil) {
    return;
  }
  const location = options.location;
  if (location === undefined || !(location instanceof Location)) {
    const name = options.candlelighting ? 'candlelighting' : 'kiddushLevanaMaharil';
    throw new TypeError(`options.${name} requires valid options.location`);
  }
  // Kiddush Levana needs candle-lighting time for Shabbat and Yom Tov
  const min0 = options.candleLightingMins;
  const min =
    typeof min0 === 'number' && !Number.isNaN(min0)
      ? Math.trunc(min0)
      : defaultCandleMins(location);
  options.candleLightingMins = -1 * Math.abs(min);

  if (!options.candlelighting) {
    // Havdalah and fast options only affect candle-lighting events
    return;
  }
  assertMutuallyExclusive(options, 'havdalahMins', 'havdalahDeg');
  assertMutuallyExclusive(options, 'fastEndDeg', 'fastEndMins');
  assertMutuallyExclusive(options, 'fastStartDeg', 'fastStartMins');
  assertMutuallyExclusive(options, 'tishaBavEndDeg', 'tishaBavEndMins');

  if (typeof options.havdalahMins === 'number') {
    options.havdalahMins = Math.trunc(Math.abs(options.havdalahMins));
  } else if (typeof options.havdalahDeg === 'number') {
    options.havdalahDeg = Math.abs(options.havdalahDeg);
  } else {
    options.havdalahDeg = DEG_8_POINT_5;
  }
  if (typeof options.fastEndDeg === 'number') {
    options.fastEndDeg = Math.abs(options.fastEndDeg);
  }
  if (typeof options.fastEndMins === 'number') {
    options.fastEndMins = Math.trunc(Math.abs(options.fastEndMins));
  }
  if (typeof options.fastStartDeg === 'number') {
    options.fastStartDeg = Math.abs(options.fastStartDeg);
  }
  if (typeof options.fastStartMins === 'number') {
    options.fastStartMins = Math.trunc(Math.abs(options.fastStartMins));
  }
  if (typeof options.tishaBavEndDeg === 'number') {
    options.tishaBavEndDeg = Math.abs(options.tishaBavEndDeg);
  }
  if (typeof options.tishaBavEndMins === 'number') {
    options.tishaBavEndMins = Math.trunc(Math.abs(options.tishaBavEndMins));
  }
}

/**
 * Throws if both numeric options `a` and `b` are set
 */
function assertMutuallyExclusive(
  options: CalOptions,
  a: keyof CalOptions,
  b: keyof CalOptions
) {
  if (typeof options[a] === 'number' && typeof options[b] === 'number') {
    throw new TypeError(`options.${a} and options.${b} are mutually exclusive`);
  }
}

/**
 * Minutes before sunset to light candles when the caller doesn't specify
 */
function defaultCandleMins(location: Location): number {
  if (!location.getIsrael()) {
    return 18;
  }
  const geoid = location.getGeoId();
  if (geoid) {
    const offset = geoIdCandleOffset[geoid];
    if (typeof offset === 'number') {
      return offset;
    }
  }
  const shortName = location.getShortName();
  if (shortName) {
    const offset = israelCityOffset[shortName];
    if (typeof offset === 'number') {
      return offset;
    }
  }
  return 20;
}

/**
 * Mask to filter Holiday array
 */
function getMaskFromOptions(options: CalOptions): number {
  if (typeof options.mask === 'number') {
    return setOptionsFromMask(options);
  }
  const il = options.il ?? options.location?.getIsrael() ?? false;
  let mask = 0;

  // default options
  if (!options.noHolidays) {
    mask |=
      ROSH_CHODESH |
      YOM_TOV_ENDS |
      MINOR_FAST |
      SPECIAL_SHABBAT |
      MODERN_HOLIDAY |
      MAJOR_FAST |
      MINOR_HOLIDAY |
      EREV |
      CHOL_HAMOED |
      LIGHT_CANDLES |
      LIGHT_CANDLES_TZEIS |
      CHANUKAH_CANDLES;
  }
  if (options.candlelighting) {
    mask |= LIGHT_CANDLES | LIGHT_CANDLES_TZEIS | YOM_TOV_ENDS;
  }
  // suppression of defaults
  if (options.noRoshChodesh) {
    mask &= ~ROSH_CHODESH;
  }
  if (options.noModern) {
    mask &= ~MODERN_HOLIDAY;
  }
  if (options.noMinorFast) {
    mask &= ~MINOR_FAST;
  }
  if (options.noSpecialShabbat) {
    mask &= ~SPECIAL_SHABBAT;
    mask &= ~SHABBAT_MEVARCHIM;
  }
  if (il) {
    mask |= IL_ONLY;
  } else {
    mask |= CHUL_ONLY;
  }
  // non-default options
  if (options.sedrot) {
    mask |= PARSHA_HASHAVUA;
  }
  if (options.omer) {
    mask |= OMER_COUNT;
  }
  if (options.shabbatMevarchim) {
    mask |= SHABBAT_MEVARCHIM;
  }
  if (options.yomKippurKatan) {
    mask |= YOM_KIPPUR_KATAN;
  }
  if (options.behab) {
    mask |= BEHAB;
  }
  if (options.yizkor) {
    mask |= YIZKOR;
  }
  if (options.kiddushLevanaMaharil) {
    mask |= KIDDUSH_LEVANA;
  }
  const dailyLearning = options.dailyLearning;
  if (typeof dailyLearning === 'object' && dailyLearning !== null) {
    if (dailyLearning.dafYomi) {
      mask |= DAF_YOMI;
    }
    if (dailyLearning.mishnaYomi) {
      mask |= MISHNA_YOMI;
    }
    if (dailyLearning.nachYomi) {
      mask |= NACH_YOMI;
    }
    if (dailyLearning.yerushalmi) {
      mask |= YERUSHALMI_YOMI;
    }
  }

  return mask;
}

const defaultLocation = new Location(0, 0, false, 'UTC');

function setOptionsFromMask(options: CalOptions): number {
  const m = options.mask || 0;
  if (m & ROSH_CHODESH) delete options.noRoshChodesh;
  if (m & MODERN_HOLIDAY) delete options.noModern;
  if (m & MINOR_FAST) delete options.noMinorFast;
  if (m & SPECIAL_SHABBAT) delete options.noSpecialShabbat;
  if (m & PARSHA_HASHAVUA) options.sedrot = true;
  if (m & (DAF_YOMI | MISHNA_YOMI | NACH_YOMI | YERUSHALMI_YOMI)) {
    options.dailyLearning = options.dailyLearning || {};
    if (m & DAF_YOMI) {
      options.dailyLearning.dafYomi = true;
    }
    if (m & MISHNA_YOMI) {
      options.dailyLearning.mishnaYomi = true;
    }
    if (m & NACH_YOMI) {
      options.dailyLearning.nachYomi = true;
    }
    if (m & YERUSHALMI_YOMI) {
      options.dailyLearning.yerushalmi = 1;
    }
  }
  if (m & OMER_COUNT) options.omer = true;
  if (m & SHABBAT_MEVARCHIM) options.shabbatMevarchim = true;
  if (m & MOLAD) options.molad = true;
  if (m & YOM_KIPPUR_KATAN) options.yomKippurKatan = true;
  if (m & BEHAB) options.behab = true;
  if (m & YIZKOR) options.yizkor = true;
  if (m & KIDDUSH_LEVANA) options.kiddushLevanaMaharil = true;
  return m;
}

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
  return untimedTimeOfDay(ev);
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

function compareTimeOfDay(a: Event, b: Event): number {
  const diff = timeOfDay(a) - timeOfDay(b);
  if (diff !== 0) {
    return diff;
  }
  if (a instanceof TimedEvent && b instanceof TimedEvent) {
    return a.eventTime.getTime() - b.eventTime.getTime();
  }
  return 0;
}

/**
 * Sorts today's events (those at index `start` and beyond) in place by
 * {@link timeOfDay}. The sort is stable, so events of equal rank keep the
 * order in which they were added, e.g. Yizkor after its holiday.
 */
function sortByTimeOfDay(events: Event[], start: number) {
  if (events.length - start < 2) {
    return;
  }
  const today = events.splice(start);
  today.sort(compareTimeOfDay);
  events.push(...today);
}

/**
 * Appends the Event `ev` to the `events` array. Also may add related
 * timed events like candle-lighting or fast start/end
 */
function appendHolidayAndRelated(
  candlesEv: TimedEvent | undefined,
  events: Event[],
  ev: HolidayEvent,
  options: CalOptions,
  isFriday: boolean,
  isSaturday: boolean,
  hasUserMask: boolean
): TimedEvent | undefined {
  const il = options.il || false;
  if (!ev.observedIn(il)) {
    return candlesEv; // holiday isn't observed here; bail out early
  }
  const eFlags = ev.mask;
  const isYomKippurKatan = ev.hasFlag('YOM_KIPPUR_KATAN');
  const isBehab = ev.hasFlag('BEHAB');
  if (
    (!options.yomKippurKatan && isYomKippurKatan) ||
    (!options.behab && isBehab) ||
    (options.noModern && ev.hasFlag('MODERN_HOLIDAY'))
  ) {
    return candlesEv; // bail out early
  }
  if (options.candlelighting && ev.getDesc() === hdesc.EREV_PESACH) {
    const evts = makeErevPesachChametzEvents(ev, options);
    if (evts.length) {
      events.push(...evts);
    }
  }
  const isMajorFast = ev.hasFlag('MAJOR_FAST');
  const isMinorFast = ev.hasFlag('MINOR_FAST');
  const isChanukah = ev.hasFlag('CHANUKAH_CANDLES');
  const hasCandles = ev.hasAnyFlag(
    'LIGHT_CANDLES',
    'LIGHT_CANDLES_TZEIS',
    'CHANUKAH_CANDLES',
    'YOM_TOV_ENDS'
  );
  let fastEv;
  if (
    options.candlelighting &&
    (isMajorFast || isMinorFast) &&
    ev.getDesc() !== hdesc.YOM_KIPPUR
  ) {
    ev = fastEv = makeFastStartEnd(ev, options);
    if (
      fastEv.startEvent &&
      (isMajorFast || (isMinorFast && !options.noMinorFast))
    ) {
      events.push(fastEv.startEvent);
    }
  }
  if (eFlags & Number(options.mask) || (!eFlags && !hasUserMask)) {
    if (options.candlelighting && hasCandles) {
      const hd = ev.getDate();
      candlesEv = makeCandleEvent(ev, hd, options, isFriday, isSaturday);
      if (isChanukah && candlesEv && !options.noHolidays) {
        // Replace Chanukah event with a clone that includes candle lighting time.
        // For clarity, allow a "duplicate" candle lighting event to remain for Shabbat
        const chanukahEv = makeWeekdayChanukahCandleLighting(
          ev as ChanukahEvent,
          options
        );
        if (chanukahEv) {
          if (isFriday || isSaturday) {
            chanukahEv.eventTime = candlesEv.eventTime;
            chanukahEv.eventTimeStr = candlesEv.eventTimeStr;
          }
          ev = chanukahEv;
        }
        candlesEv = undefined;
      }
    }
    if (
      !options.noHolidays ||
      (options.yomKippurKatan && isYomKippurKatan) ||
      (options.behab && isBehab)
    ) {
      events.push(ev); // the original event itself
    }
  }
  if ((isMajorFast || (isMinorFast && !options.noMinorFast)) && fastEv?.endEvent) {
    events.push(fastEv.endEvent);
  }
  return candlesEv;
}

function makeMoladAndMevarchimChodesh(hd: HDate, options: CalOptions): Event[] {
  const evts: Event[] = [];
  const hmonth = hd.getMonth();
  const hdate = hd.getDate();
  if (hmonth !== ELUL && hdate >= 23 && hdate <= 29) {
    const hyear = hd.getFullYear();
    const monNext = hmonth === monthsInYear(hyear) ? NISAN : hmonth + 1;
    if (options.molad) {
      evts.push(new MoladEvent(hd, hyear, monNext, options));
    }
    if (options.shabbatMevarchim) {
      const nextMonthName = getMonthName(monNext, hyear);
      const molad = new Molad(hyear, monNext);
      const memo = molad.render(options.locale, options);
      evts.push(new MevarchimChodeshEvent(hd, nextMonthName, memo, options.locale));
    }
  }
  return evts;
}

function dailyLearningName(key: string, val: DailyLearningValue): string {
  if (key === 'yerushalmi') {
    return val === 2 ? 'yerushalmi-schottenstein' : 'yerushalmi-vilna';
  }
  return key;
}

function makeDailyLearning(
  hd: HDate,
  dailyLearning: Record<string, DailyLearningValue>,
  il: boolean
): Event[] {
  const evts: Event[] = [];
  for (const [key, val] of Object.entries(dailyLearning)) {
    if (val) {
      const name = dailyLearningName(key, val);
      const learningEv = DailyLearning.lookup(name, hd, il);
      if (learningEv) {
        evts.push(learningEv);
      }
    }
  }
  return evts;
}

/**
 * Returns an `OmerEvent` for a Hebrew date during the Omer, else `null`.
 * With candle-lighting enabled, the event's alarm is set to the previous
 * evening's tzeit, when the count is said.
 */
function makeOmerEvent(hd: HDate, options: CalOptions): OmerEvent | null {
  const omerDay = getOmerDay(hd);
  if (!omerDay) {
    return null;
  }
  const omerEv = new OmerEvent(hd, omerDay);
  if (options.candlelighting) {
    const location = options.location!;
    const zmanim = new Zmanim(location, hd.prev(), false);
    const tzeit = zmanim.tzeit(DEG_7_POINT_083);
    if (!Number.isNaN(tzeit.getTime())) {
      omerEv.alarm = tzeit;
    }
  }
  return omerEv;
}

function makeErevPesachChametzEvents(
  erevPesachEv: Event,
  options: CalOptions
): TimedEvent[] {
  const evts: TimedEvent[] = [];
  const location = options.location!;
  const useElevation = Boolean(options.useElevation);
  const hd = erevPesachEv.getDate();
  const zmanim = new Zmanim(location, hd, useElevation);
  const zmanAchilas = zmanim.sofZmanTfilla(); // Gra
  if (Number.isNaN(zmanAchilas.getTime())) {
    return [];
  }
  const zmanAchilasEv = new TimedEvent(
    hd,
    hdesc.SOF_ZMAN_ACHILAT_CHAMETZ,
    0,
    zmanAchilas,
    location,
    undefined,
    options
  );
  zmanAchilasEv.emoji = '🍞';
  evts.push(zmanAchilasEv);
  // When Erev Pesach falls on Shabbat, chametz cannot be burned on Shabbat,
  // so Biur Chametz is emitted on the Friday before (see makeBiurChametzEvent
  // called from the main calendar loop). Skip it here in that case.
  if (hd.getDay() !== SAT) {
    const biurEv = makeBiurChametzEvent(hd, options);
    if (biurEv) {
      evts.push(biurEv);
    }
  }
  return evts;
}

function makeBiurChametzEvent(
  hd: HDate,
  options: CalOptions
): TimedEvent | undefined {
  const location = options.location!;
  const useElevation = Boolean(options.useElevation);
  const zmanim = new Zmanim(location, hd, useElevation);
  const time = zmanim.sofZmanBiurChametzGRA();
  if (Number.isNaN(time.getTime())) {
    return undefined;
  }
  const biurChametzEv = new TimedEvent(
    hd,
    hdesc.BIUR_CHAMETZ,
    0,
    time,
    location,
    undefined,
    options
  );
  biurChametzEv.emoji = '🔥';
  return biurChametzEv;
}
