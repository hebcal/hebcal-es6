import {HDate, months} from '@hebcal/hdate';

// Kept apart from `modern.ts` so that `tachanun()` and `hallel()` can use
// these dates without bundling `HolidayEvent`, `staticHolidays` and the
// translations that `event.ts` loads.

const SUN = 0;
const TUE = 2;
const FRI = 5;
const SAT = 6;

const {NISAN, IYYAR} = months;

/**
 * Yom HaShoah first observed in 1951.
 * When the actual date of Yom Hashoah falls on a Friday, the
 * state of Israel observes Yom Hashoah on the preceding
 * Thursday. When it falls on a Sunday, Yom Hashoah is observed
 * on the following Monday.
 * http://www.ushmm.org/remembrance/dor/calendar/
 * @internal
 */
export function dateYomHaShoah(year: number): HDate | null {
  if (year < 5711) {
    return null;
  }
  let nisan27dt = new HDate(27, NISAN, year);
  if (nisan27dt.getDay() === FRI) {
    nisan27dt = new HDate(26, NISAN, year);
  } else if (nisan27dt.getDay() === SUN) {
    nisan27dt = new HDate(28, NISAN, year);
  }
  return nisan27dt;
}

/**
 * Yom HaAtzma'ut only celebrated after 1948
 * @internal
 */
export function dateYomHaZikaron(year: number): HDate | null {
  if (year < 5708) {
    return null;
  }
  let day: number;
  const pesach = new HDate(15, NISAN, year);
  const pdow = pesach.getDay();
  if (pdow === SUN) {
    day = 2;
  } else if (pdow === SAT) {
    day = 3;
  } else if (year < 5764) {
    day = 4;
  } else if (pdow === TUE) {
    day = 5;
  } else {
    day = 4;
  }
  return new HDate(day, IYYAR, year);
}
