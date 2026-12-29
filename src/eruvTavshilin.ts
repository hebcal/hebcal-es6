import {HDate} from '@hebcal/hdate';
import {isYomTov} from './isYomTov.js';

/**
 * Returns `true` if Eruv Tavshilin should be prepared on the given date.
 *
 * Eruv Tavshilin is prepared when a Yom Tov falls on Friday (so cooking
 * for Shabbat that begins Friday night may continue from Yom Tov into
 * Shabbat). It is prepared on the weekday before Yom Tov begins: Wednesday
 * for a Thursday-Friday Yom Tov, or Thursday when only Friday is Yom Tov.
 * @example
 * import {eruvTavshilin} from '@hebcal/core';
 * // Wednesday October 16, 2024 is Erev Sukkot 5785. In the Diaspora,
 * // Sukkot I falls on Thursday and Sukkot II on Friday, so Eruv
 * // Tavshilin is prepared on Wednesday:
 * eruvTavshilin(new Date(2024, 9, 16), false); // true
 * // In Israel there is only one day of Yom Tov, so Friday is a weekday:
 * eruvTavshilin(new Date(2024, 9, 16), true); // false
 * @param date Gregorian or Hebrew date to test
 * @param il use the Israeli holiday schedule
 */
export function eruvTavshilin(date: Date | HDate, il: boolean): boolean {
  const dow = date.getDay();
  if (dow < 3 || dow > 4) {
    return false;
  }
  const today = new HDate(date);
  const friday = today.after(5);
  const tomorrow = today.next();
  return isYomTov(friday, il) && !isYomTov(today, il) && isYomTov(tomorrow, il);
}
