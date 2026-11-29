import {HDate, months} from '@hebcal/hdate';

/**
 * Returns `true` if the given Hebrew date is a _Yom Tov_ with a _melacha_
 * (work) prohibition: Rosh Hashana, Yom Kippur, the first and last days of
 * Sukkot/Pesach, Shmini Atzeret, Simchat Torah (Diaspora) and Shavuot.
 *
 * These are exactly the days that carry the `CHAG` flag. Shabbat is not
 * considered, and neither is Chol HaMoed.
 *
 * The result is computed directly from the Hebrew month and day,
 * without generating holiday events.
 * @example
 * import {isYomTov, HDate, months} from '@hebcal/core';
 * isYomTov(new HDate(10, months.TISHREI, 5785), false); // true (Yom Kippur)
 * isYomTov(new HDate(16, months.NISAN, 5784), false);   // true (Pesach II)
 * isYomTov(new HDate(16, months.NISAN, 5784), true);    // false (Chol HaMoed)
 * isYomTov(new HDate(25, months.KISLEV, 5784), false);  // false (Chanukah)
 * @param hdate Hebrew date to test
 * @param il use the Israeli holiday schedule
 */
export function isYomTov(hdate: HDate, il: boolean): boolean {
  const dd = hdate.getDate();
  switch (hdate.getMonth()) {
    case months.TISHREI:
      return (
        dd === 1 || // Rosh Hashana I
        dd === 2 || // Rosh Hashana II
        dd === 10 || // Yom Kippur
        dd === 15 || // Sukkot I
        dd === 22 || // Shmini Atzeret
        (!il && (dd === 16 || dd === 23)) // Sukkot II, Simchat Torah
      );
    case months.NISAN:
      // Pesach I and VII, plus Pesach II and VIII in the Diaspora
      return dd === 15 || dd === 21 || (!il && (dd === 16 || dd === 22));
    case months.SIVAN:
      // Shavuot, plus a second day in the Diaspora
      return dd === 6 || (!il && dd === 7);
    default:
      return false;
  }
}
