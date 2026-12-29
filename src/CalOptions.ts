import {HDate} from '@hebcal/hdate';
import type {Location} from './location.js';

/**
 * Value for an entry in `CalOptions.dailyLearning`. Use `true` to enable a
 * daily study calendar with its default schedule; a `number` or `string`
 * selects a variant (for example the cycle number for Daf Yomi Yerushalmi).
 * The calendars themselves are provided by the
 * {@link https://github.com/hebcal/hebcal-learning @hebcal/learning} package
 * via {@link DailyLearning.addCalendar}.
 */
export type DailyLearningValue = boolean | number | string;

/**
 * Options to configure which events are returned
 */
export type CalOptions = {
  /**
   * latitude/longitude/tzid used for candle-lighting
   */
  location?: Location;
  /**
   * Gregorian or Hebrew year
   */
  year?: number;
  /**
   * to interpret year as Hebrew year
   */
  isHebrewYear?: boolean;
  /**
   * Gregorian or Hebrew month (to filter results to a single month).
   * A Gregorian month must be a number from 1 to 12, or a string of digits such
   * as `'4'`. A Hebrew month can also be a name such as `'Iyyar'`.
   */
  month?: number | string;
  /**
   * generate calendar for multiple years (default 1, maximum 2000).
   * A value other than 1 cannot be combined with `month`.
   */
  numYears?: number;
  /**
   * use specific start date (requires end date, and must not be after it)
   */
  start?: number | HDate | Date;
  /**
   * use specific end date (requires start date)
   */
  end?: number | HDate | Date;
  /**
   * calculate candle-lighting and havdalah times
   */
  candlelighting?: boolean;
  /**
   * minutes before sundown to light candles. Defaults to 18 minutes in the
   * Diaspora and 20 minutes in Israel (40 minutes for Jerusalem, 30 minutes
   * for Haifa and Zikhron Ya'akov). Any value given here is used as is,
   * including `18` in Israel. The default depends on where `location` is, not
   * on `il`.
   */
  candleLightingMins?: number;
  /**
   * minutes after sundown for Havdalah (typical values are 42, 50, or 72).
   * If `undefined` (the default), calculate Havdalah according to Tzeit Hakochavim -
   * Nightfall (the point when 3 small stars are observable in the night time sky with
   * the naked eye). If `0`, Havdalah times are suppressed.
   */
  havdalahMins?: number;
  /**
   * degrees for solar depression for Havdalah.
   * Default is 8.5 degrees for 3 small stars. use 7.083 degrees for 3 medium-sized stars.
   * If `0`, Havdalah times are suppressed.
   */
  havdalahDeg?: number;
  /**
   * degrees for solar depression for the end of minor fasts.
   * When set to a nonzero value, minor fasts (including Yom Kippur Katan) end at
   * this many degrees below the horizon. Commonly-used values include 7.083
   * degrees for 3 medium-sized stars and 6.45 degrees, as calculated by
   * Rabbi Yechiel Michel Tucazinsky. Mutually exclusive with `fastEndMins`.
   * If neither is specified, minor fasts end at 7.083 degrees in the Diaspora,
   * or 15 minutes after sunset in Israel (Rabbi Deblitzky's practice).
   * Note: Tish'a B'Av is not affected by this option; see `tishaBavEndDeg`.
   */
  fastEndDeg?: number;
  /**
   * minutes after sunset for the end of minor fasts.
   * When set to a nonzero value, minor fasts (including Yom Kippur Katan) end
   * this many minutes after sunset. Mutually exclusive with `fastEndDeg`.
   * Note: Tish'a B'Av is not affected by this option; see `tishaBavEndMins`.
   */
  fastEndMins?: number;
  /**
   * degrees for solar depression for the start of minor fasts.
   * When set to a nonzero value, minor fasts (including Yom Kippur Katan) begin
   * when the sun is this many degrees below the horizon in the morning.
   * Mutually exclusive with `fastStartMins`.
   * If neither is specified, minor fasts begin at Alot HaShachar, 16.1 degrees.
   * Note: Tish'a B'Av begins at sunset on the previous day and is not affected
   * by this option.
   */
  fastStartDeg?: number;
  /**
   * minutes before sunrise for the start of minor fasts (typical values are
   * 72 or 90). When set to a nonzero value, minor fasts (including
   * Yom Kippur Katan) begin this many minutes before sunrise.
   * Mutually exclusive with `fastStartDeg`.
   * Note: Tish'a B'Av begins at sunset on the previous day and is not affected
   * by this option.
   */
  fastStartMins?: number;
  /**
   * degrees for solar depression for the end of Tish'a B'Av.
   * When set to a nonzero value, Tish'a B'Av ends when the sun is this many
   * degrees below the horizon in the evening. Mutually exclusive with
   * `tishaBavEndMins`. If neither is specified, Tish'a B'Av ends at 6.45 degrees,
   * as calculated by Rabbi Yechiel Michel Tucazinsky.
   */
  tishaBavEndDeg?: number;
  /**
   * minutes after sunset for the end of Tish'a B'Av.
   * When set to a nonzero value, Tish'a B'Av ends this many minutes after sunset.
   * Mutually exclusive with `tishaBavEndDeg`.
   */
  tishaBavEndMins?: number;
  /**
   * use elevation for calculations (default `false`).
   * If `true`, use elevation to affect the calculation of all sunrise/sunset based zmanim.
   * Note: there are some zmanim such as degree-based zmanim that are driven by the amount
   * of light in the sky and are not impacted by elevation.
   * These zmanim intentionally do not support elevation adjustment.
   */
  useElevation?: boolean;
  /**
   * calculate Parashat HaShavua on Saturdays
   */
  sedrot?: boolean;
  /**
   * Israeli holiday and sedra schedule. If omitted, defaults to the schedule
   * of `location` (or the Diaspora if there is no location). Set to `false` to
   * use the Diaspora schedule for a location in Israel. This also selects the
   * default end time of minor fasts; see `fastEndDeg`.
   */
  il?: boolean;
  /**
   * suppress minor fasts
   */
  noMinorFast?: boolean;
  /**
   * suppress modern holidays
   */
  noModern?: boolean;
  /**
   * suppress Rosh Chodesh
   */
  noRoshChodesh?: boolean;
  /**
   * add Shabbat Mevarchim
   */
  shabbatMevarchim?: boolean;
  /**
   * suppress Special Shabbat
   */
  noSpecialShabbat?: boolean;
  /**
   * suppress regular holidays
   */
  noHolidays?: boolean;
  /**
   * include Days of the Omer
   */
  omer?: boolean;
  /**
   * include event announcing the molad
   */
  molad?: boolean;
  /**
   * include the latest time for Kiddush Levana each month, calculated as
   * halfway between one _molad_ and the next (the Maharil's opinion).
   * Requires `options.location`. See {@link KiddushLevanaEvent}.
   */
  kiddushLevanaMaharil?: boolean;
  /**
   * translate event titles according to a locale
   * Default value is `en`, also built-in are `he` and `ashkenazi`.
   * Additional locales (such as `ru` or `fr`) are provided by the
   * {@link https://github.com/hebcal/hebcal-locales @hebcal/locales} package
   */
  locale?: string;
  /**
   * print the Hebrew date for the entire date range
   */
  addHebrewDates?: boolean;
  /**
   * print the Hebrew date for dates with some events
   */
  addHebrewDatesForEvents?: boolean;
  /**
   * use bitmask from `flags` to filter events
   */
  mask?: number;
  /**
   * include Yom Kippur Katan (default `false`).
   * יוֹם כִּפּוּר קָטָן is a minor day of atonement occurring monthly on the day preceeding each Rosh Chodesh.
   * Yom Kippur Katan is omitted in Elul (on the day before Rosh Hashanah),
   * Tishrei (Yom Kippur has just passed), Kislev (due to Chanukah)
   * and Nisan (fasting not permitted during Nisan).
   * When Rosh Chodesh occurs on Shabbat or Sunday, Yom Kippur Katan is observed on the preceding Thursday.
   * See {@link https://en.wikipedia.org/wiki/Yom_Kippur_Katan#Practices Wikipedia Yom Kippur Katan practices}
   */
  yomKippurKatan?: boolean;
  /**
   * include BeHaB fast days on Monday, Thursday and Monday after Pesach and Sukkot (default `false`).
   */
  behab?: boolean;
  /**
   * Whether to use 12-hour time (as opposed to 24-hour time).
   * Possible values are `true` and `false`; the default is locale dependent.
   */
  hour12?: boolean;
  /**
   * map of options to enable daily study calendars
   * such as `dafYomi`, `mishnaYomi`, `nachYomi` with value `true`. For `yerushalmi`
   * the value should be a `number` for edition (`1` for Vilna, `2` for Schottenstein).
   */
  dailyLearning?: Record<string, DailyLearningValue>;
  /**
   * Yizkor (Hebrew: יִזְכּוֹר) is an Ashkenazi Jewish memorial prayer service
   * for the dead. Yizkor is recited in synagogue as part of the service
   * during four holidays each year:
   * 1. Yom Kippur
   * 2. Shmini Atzeret
   * 3. The final day of Passover (8th day Pesach in Diaspora, 7th day
   *    Pesach in Israel)
   * 4. Shavuot (2nd day Shavuot in Diaspora)
   */
  yizkor?: boolean;
};
