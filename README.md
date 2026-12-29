# @hebcal/core

Hebcal is a perpetual Jewish Calendar. This library converts between
Hebrew and Gregorian dates, and generates lists of Jewish holidays for
any year (past, present or future). Shabbat and holiday candle
lighting and havdalah times are approximated based on location. Torah
readings (Parashat HaShavua), Daf Yomi, and counting of the Omer can
also be specified. Hebcal also includes algorithms to calculate
yahrzeits, birthdays and anniversaries.

[![Build Status](https://github.com/hebcal/hebcal-es6/actions/workflows/node.js.yml/badge.svg)](https://github.com/hebcal/hebcal-es6/actions/workflows/node.js.yml)

`@hebcal/core` targets both browser-based JavaScript and server-side Node.js.

Most work starts with the [`calendar()`](https://hebcal.github.io/api/core/functions/calendar.html)
function and the [`HDate`](https://hebcal.github.io/api/hdate/classes/HDate.html) class.

The calculations are standalone functions — `calendar()`, `getHolidaysOnDate()`,
`getSedra()`, `tachanun()`, `hallel()` and so on — since importing only
what you need is what lets a bundler drop the rest. The `HebrewCalendar` class, which
offers the same functions as static methods, is
[deprecated](#hebrewcalendar-is-deprecated).

Yahrzeits and birthdays are standalone functions too, but they live in
`@hebcal/hdate` rather than here — import `yahrzeit()` and
`birthdayOrAnniversary()` from there directly.

## Installation

```bash
npm install @hebcal/core
```

## Synopsis

```javascript
import {calendar, Location} from '@hebcal/core';

const events = calendar({
  year: 1981,
  isHebrewYear: false,
  candlelighting: true,
  location: Location.lookup('San Francisco'),
  sedrot: true,
  omer: true,
});

for (const ev of events) {
  const hd = ev.getDate();
  const date = hd.greg();
  console.log(date.toLocaleDateString(), ev.render('en'), hd.toString());
}
```

## Events and flags

Everything `calendar()` returns is an [`Event`](https://hebcal.github.io/api/core/classes/Event.html):
a Hebrew date, a description, a `flags` bitmask, and optional extras. Subclasses add
detail — `HolidayEvent`, `ParshaEvent`, `OmerEvent`, `CandleLightingEvent` and
`HavdalahEvent` (both `TimedEvent`s, carrying an `eventTime`), `MoladEvent`,
`HebrewDateEvent`, and others.

Rather than testing `instanceof`, classify events by their [`flags`](https://hebcal.github.io/api/core/variables/flags.html)
using `hasFlag()` (or `flagNames()` to list them all):

```javascript
import {calendar} from '@hebcal/core';

const events = calendar({year: 5784, isHebrewYear: true});

for (const ev of events) {
  if (ev.hasFlag('MAJOR_FAST')) {
    console.log('fast day:', ev.render('en'));
  }
}
```

You can also push the filter down into generation, which is cheaper than filtering
afterwards, via `options.mask`:

```javascript
const roshChodesh = calendar({
  year: 5784,
  isHebrewYear: true,
  mask: flags.ROSH_CHODESH,
});
```

`Event.getCategories()` gives a coarser, string-based classification
(`['holiday', 'major', 'fast']`) that is handy for CSS classes or grouping.
See the [flags API docs](https://hebcal.github.io/api/core/variables/flags.html)
for the full list.

## Looking up a single date

`calendar()` is built for generating a _range_. When you only need to know what
falls on one day, `getHolidaysOnDate()` is much more direct — it reads from an
internally cached per-year map instead of running the full generator:

```javascript
import {getHolidaysOnDate, HDate, months} from '@hebcal/core';

const events = getHolidaysOnDate(new HDate(15, months.NISAN, 5784), false);
console.log(events?.map(ev => ev.getDesc())); // ['Pesach I']
```

Three things to know:

- It returns `undefined` — not an empty array — when nothing falls on that date, so
  use `events?.map(...)` or check before indexing.
- The `il` argument is optional, and **omitting it is not the same as passing
  `false`**. With `il` omitted you get both the Israel and Diaspora events for that
  date, unfiltered; pass `true` or `false` to get one schedule.
- It accepts an `HDate`, a `Date`, or an absolute R.D. day number.

It returns only holidays. Candle-lighting times, Torah readings and Omer days come
from `calendar()`, which is what `options.candlelighting`, `options.sedrot` and
`options.omer` drive.

## Daily learning (Daf Yomi and friends)

`@hebcal/core` ships **no** learning schedules itself. `DailyLearning` is a plug-in
registry; the schedules live in the separate
[`@hebcal/learning`](https://github.com/hebcal/hebcal-learning) package, which
registers them by calling `DailyLearning.addCalendar()` when you import it. This
keeps the daily-study tables — which are large and grow as new cycles are added —
out of the core bundle for the many users who don't need them.

Import `@hebcal/learning` once for its side effects, then request calendars through
`options.dailyLearning`:

```javascript
import '@hebcal/learning';
import {calendar} from '@hebcal/core';

const events = calendar({
  year: 5784,
  isHebrewYear: true,
  noHolidays: true,
  dailyLearning: {dafYomi: true},
});

for (const ev of events) {
  if (ev.hasFlag('DAF_YOMI')) {
    console.log(ev.getDate().toString(), ev.render('en'));
  }
}
```

Daf Yomi (Babylonian Talmud) is by far the most widely used. `@hebcal/learning` also
provides Yerushalmi Yomi, Mishna Yomi, Nach Yomi, Daf Weekly, Chofetz Chaim, Rambam,
929 and more. Most take `true`; `yerushalmi` takes a number selecting the edition
(`1` for Vilna, `2` for Schottenstein):

```javascript
dailyLearning: {dafYomi: true, mishnaYomi: true, yerushalmi: 1}
```

To query a single day without generating a calendar, use `DailyLearning.lookup()`:

```javascript
import '@hebcal/learning';
import {DailyLearning, HDate, months} from '@hebcal/core';

const ev = DailyLearning.lookup(
  'dafYomi',
  new HDate(15, months.CHESHVAN, 5784),
  false
);
console.log(ev?.render('en')); // 'Daf Yomi: Kiddushin 78'
```

`DailyLearning.getCalendars()` returns the authoritative list of what the installed
version of `@hebcal/learning` actually registered; `has()` and `getStartDate()` report
whether a given calendar is available and from what date. You can register your own
schedule with `addCalendar()` — the same entry point `@hebcal/learning` uses.

## Candle lighting, Havdalah, and fast times

Set `options.candlelighting = true` and supply an `options.location` to get timed
events. Times are computed from latitude and longitude via NOAA solar equations. If
you ever have any doubts about Hebcal's times, consult your local halachic authority —
and note that coordinates above the Arctic or below the Antarctic circle are
guaranteed to be wrong.

```javascript
import {calendar, Location} from '@hebcal/core';

const events = calendar({
  year: 2024,
  candlelighting: true,
  location: Location.lookup('Jerusalem'),
});

for (const ev of events) {
  if (ev.hasFlag('LIGHT_CANDLES')) {
    console.log(ev.getDate().toString(), ev.eventTimeStr); // '24 Tevet 5784' '16:08'
  }
}
```

**Candle lighting** defaults to 18 minutes before sunset in the Diaspora and 20
minutes in Israel, with 40 minutes for Jerusalem and 30 for Haifa and Zikhron
Ya'akov. Override with `options.candleLightingMins`.

**Havdalah** defaults to Tzeit Hakochavim — nightfall, when 3 small stars are
visible — calculated at 8.5° of solar depression. Two mutually exclusive overrides:

- `options.havdalahDeg` — a different solar depression angle (7.083° is the common
  alternative, for 3 medium-sized stars). Set to `0` to suppress Havdalah times.
- `options.havdalahMins` — a fixed number of minutes after sunset instead (42, 50
  and 72 are typical). Set to `0` to suppress Havdalah times.

**Minor fasts** begin at Alot HaShachar (16.1° in the morning). They end at 7.083°
in the Diaspora, or 15 minutes after sunset in Israel (Rabbi Deblitzky's practice).
Each end has a pair of mutually exclusive overrides:

- `options.fastStartDeg` — a different solar depression angle for the start, or
  `options.fastStartMins` — a fixed number of minutes before sunrise (72 and 90
  are typical).
- `options.fastEndDeg` — a different solar depression angle for the end, or
  `options.fastEndMins` — a fixed number of minutes after sunset.

When a minor fast falls on a Friday, the end time is suppressed, because
Shabbat begins before nightfall.

**Tish'a B'Av** does not follow those rules: it always begins at sunset the
previous day, and by default ends at 6.45° (Rabbi Yechiel Michel Tucazinsky),
ignoring the minor fast options. Override its end with `options.tishaBavEndDeg` or
`options.tishaBavEndMins` (mutually exclusive).

**Chanukah** candle-lighting, also generated when `candlelighting` and `location`
are set, is at Bein HaShmashos (13.5 minutes before 7.083°) on weekdays, regular
candle-lighting time on Friday, and regular Havdalah time on Saturday night.

Set `options.useElevation = true` to factor a location's elevation into sunrise and
sunset. Note that degree-based zmanim estimate the amount of light in the sky and
so are unaffected by elevation by design; `chatzot` is also always computed at sea
level.

`Zmanim.visibleSunrise()` and `visibleSunset()` (_netz ha-nireh_ / _shkiah
nireit_) return when the sun's upper limb clears the real terrain skyline rather
than the flat sea-level horizon — the time many printed Israeli calendars list
for mountainous locations. They take a horizon profile describing the apparent
altitude of the skyline in each direction: a constant angle, a list of
`{azimuth, elevation}` samples, or a function of azimuth. Refraction follows the
Chai Tables (Sinclair/Bennett at standard atmosphere) and no safety cushion is
added. Building a profile from terrain or digital-elevation-model data is outside
this library.

```javascript
import {GeoLocation, Zmanim} from '@hebcal/core';
const gloc = new GeoLocation('Jerusalem', 31.78, 35.22, 0, 'Asia/Jerusalem');
const zmanim = new Zmanim(gloc, new Date(2026, 9, 29), false);
// a 5° ridge to the east (azimuth 90° = due east), flat elsewhere
const skyline = [
  {azimuth: 60, elevation: 0},
  {azimuth: 80, elevation: 5},
  {azimuth: 100, elevation: 5},
  {azimuth: 120, elevation: 0},
];
zmanim.visibleSunrise(skyline); // about 17 minutes after zmanim.sunrise()
zmanim.visibleSunset(0); // flat horizon: matches zmanim.sunset() to the second
```

For zmanim outside the calendar-generation flow, use the
[`Zmanim`](https://hebcal.github.io/api/core/classes/Zmanim.html) class directly.

## Yahrzeits, birthdays, and anniversaries

These are two different calculations, not one function with a flag, because the
customs genuinely differ. Both follow "Calendrical Calculations" by Reingold and
Dershowitz.

Both live in `@hebcal/hdate`.

```javascript
import {birthdayOrAnniversary, yahrzeit} from '@hebcal/hdate';

const dt = new Date(2014, 2, 2); // 30 Adar I 5774

birthdayOrAnniversary(5785, dt)?.toString(); // '1 Nisan 5785'
yahrzeit(5785, dt)?.toString(); // '30 Sh'vat 5785'
```

The short version: **a birthday moves forward, a yahrzeit moves back.** When the
original day doesn't exist in the target year, a birthday is postponed to the first
of the following month, whereas a yahrzeit is observed on the day _before_ that — so
in the example above the two land a month apart.

A yahrzeit has one more wrinkle: for a death on 30 Marcheshvan or 30 Kislev, the
date in later years depends on what happened at the **first** anniversary, so the
observance is fixed by precedent rather than recomputed independently each year.

They also differ at the boundary, and for a reason: asking for the original year
gives you the original date back from `birthdayOrAnniversary()`, because a "0th
birthday" is a meaningful thing to ask for. `yahrzeit()` returns `undefined` there,
because a yahrzeit only has meaning from the first anniversary onward. Both return
`undefined` for years before the original.

Neither function modifies the date you pass in, so a single original date can be
reused to generate a run of years.

## Displaying the current Shabbat

`ParshaEvent` is designed for regular weekly parsha readings. On Shabbatot
with holiday readings, such as Shabbat Chol HaMoed, use holiday events or the
`@hebcal/leyning` package instead.

For a lightweight holiday title from `@hebcal/core`:

```javascript
import {HDate, getHolidaysOnDate, getSedra, ParshaEvent} from '@hebcal/core';

const hdate = new HDate(new Date(2025, 9, 11));
const sedra = getSedra(hdate.getFullYear(), true).lookup(hdate);
const event = sedra.chag
  ? getHolidaysOnDate(hdate, true)[0]
  : new ParshaEvent(sedra);

console.log(event.render('he'));
```

For full Torah reading metadata and Shabbat/holiday leyning titles:

```javascript
import {HDate} from '@hebcal/hdate';
import {getLeyningOnDate} from '@hebcal/leyning';

const hdate = new HDate(new Date(2025, 9, 11));
const reading = getLeyningOnDate(hdate, true, false, 'he');

console.log(reading.name.he);
console.log(reading.summary);
```

## Dates, times and time zones

Every time in this library is a native `Date`. A `Date` is a moment, and carries no
time zone, so supply the location's zone when you display one:

```javascript
import {HDate, Location, Zmanim} from '@hebcal/core';

const location = Location.lookup('Jerusalem');
const tzid = location.getTzid();
const zmanim = new Zmanim(location, new HDate(new Date(2024, 3, 8)), false);

Zmanim.formatISOWithTimeZone(tzid, zmanim.tzeit()); // '2024-04-08T19:40:30+03:00'
zmanim.tzeit().toLocaleTimeString('en-US', {timeZone: tzid}); // '7:40:30 PM'
```

Avoid `getHours()`, `setHours()` and other local-time methods on these values: they use
the time zone of the computer running the code, not that of the location.

Where a time can't be computed — far enough north or south that the sun doesn't cross
the relevant angle — most `Zmanim` methods return an `Invalid Date`, so check
`Number.isNaN(dt.getTime())`. `tzeit72()`, `getZmanMolad()` and
the Kiddush Levana methods of `Zmanim` return `null` instead.

## Upgrading from version 6

Version 7 calculates solar times with `@hebcal/noaa` 0.50, a new port of KosherJava's
calculator, and no longer uses `Temporal`. It requires Node.js 24 or later.

**Methods that returned a `Temporal.ZonedDateTime` now return a `Date`.** Their names are
the same, and those that could return `null` still do:

- `Zmanim`: `tzeit72()`, `getZmanMolad()`,
  `getTchilasZmanKidushLevana3Days()`, `getTchilasZmanKidushLevana7Days()`,
  `getSofZmanKidushLevanaBetweenMoldos()` and `getSofZmanKidushLevana15Days()`. The last
  four also take `Date` arguments for `alos` and `tzais`.
- `Molad`: `getInstant()` and the four Kiddush Levana methods
- `getMoladAsDate()`

| Version 6                              | Version 7                                        |
| -------------------------------------- | ------------------------------------------------ |
| `zdt.epochMilliseconds`                | `dt.getTime()`                                   |
| `zdt.toInstant().toString()`           | `dt.toISOString()`                               |
| `zdt.toString()`                       | `Zmanim.formatISOWithTimeZone(tzid, dt)`         |
| `zdt.hour`                             | format with `Intl.DateTimeFormat` and `timeZone` |
| `Temporal.ZonedDateTime.compare(a, b)` | `a.getTime() - b.getTime()`                      |

**`Zmanim.alotHaShachar72zdt()` is gone.** Use `alotHaShachar72()`, which returns a `Date`
without the milliseconds, and an `Invalid Date` instead of `null` if there is no sunrise.
You can pass it straight to the Kiddush Levana methods, which ignore an `Invalid Date`.

`Date.toISOString()` and `Date.toJSON()` always print three digits of milliseconds, so
`12:45:40.17Z` becomes `12:45:40.170Z`.

This package no longer installs a global `Temporal`. If your code relied on that, import a
polyfill yourself.

**`GeoLocation` cannot be changed after it is created.** It has the properties `name`,
`latitude`, `longitude`, `elevation` and `timeZone` in place of getters and setters.
`Location` still has `getLatitude()`, `getLongitude()` and `getElevation()`, but its
setters are gone too. The JSON from
`Location.toString()` has the new property names, so `locationName` is now `name` and
`timeZoneId` is now `timeZone`.

**`NOAACalculator` has a different API.** See
[its upgrade notes](https://github.com/hebcal/noaa#upgrading-from-012).

**Some times change slightly:**

- Sunrise and sunset move by up to about 4 seconds at most latitudes, and by more than a
  minute on some days in the polar regions. Times based on them, such as candle lighting
  and `chatzot()`, move to match, so a displayed time is sometimes a minute different.
- In the far north and south, a few times that used to be missing are now found, on days
  when the sun only just reaches the angle around midnight. This can add a
  candle-lighting or Havdalah event.
- `visibleSunrise()` and `visibleSunset()` use a more accurate compass bearing for the
  sun. Results change only for a horizon that varies by direction: usually by seconds, but
  by a minute or more for a steep horizon at high latitude.
- Times based on degrees, such as `tzeit()`, and the molad are the same.

**`HebrewCalendar.getHolidaysForYear()` is gone**, along with the `HolidayYearMap` type.
It returned a `Map` keyed by `HDate.toString()`. To look up one date, use
`getHolidaysOnDate(hd)`, which also returns the events of both schedules when you omit
`il`. For a whole year, use `getHolidaysForYearArray(year, il)`, which returns one
schedule in date order.

**`greg`, `gematriya()` and `gematriyaStrToNum()` are no longer exported.** Import them
from `@hebcal/hdate` instead. `HDate`, `months` and `Locale` are still exported from
`@hebcal/core`.

```javascript
import {calendar} from '@hebcal/core';
import {gematriya} from '@hebcal/hdate';
```

If you load `dist/bundle.js` or `dist/bundle.min.js` with a `<script>` tag,
`hebcal.greg`, `hebcal.gematriya` and `hebcal.gematriyaStrToNum` are gone too.
`@hebcal/hdate` has no bundle of its own, only ES modules, so import it from a
`<script type="module">` or with a bundler if you need them.

**These are also gone:**

| Version 6                    | Version 7                                                  |
| ---------------------------- | ---------------------------------------------------------- |
| `Event.getFlags()`           | `hasFlag()`, `flagNames()`, or the `mask` property         |
| `options.ashkenazi: true`    | `options.locale: 'ashkenazi'`                              |
| `Location.getLocationName()` | `getName()`                                                |
| `Location.getTimeZone()`     | `getTzid()`                                                |
| `Location.legacyTzToTzid()`  | none; its `Etc/GMT` results had the wrong sign             |
| `Location.getUsaTzid()`      | none; copy it from version 6 if you use Zip-Codes.com data |

`options.ashkenazi` is now ignored with a console warning, like any unknown option.

**Some `calendar()` options that used to be ignored now take effect:**

- `candleLightingMins: 18` means 18 minutes in Israel too. It used to be replaced by the
  default for the city (20, 30 or 40 minutes). Leave the option out to get that default. **If
  your app always passes 18, for example from a form, candle lighting in Jerusalem moves
  22 minutes later.**
- `il: false` uses the Diaspora schedule even if `location` is in Israel, including the
  Diaspora end time for minor fasts. Leave `il` out to let the location decide. If your
  code always passes a boolean, such as `il: Boolean(x)`, check that you mean it.
- `month` must be valid. A Gregorian month is a number from 1 to 12 or a string of digits
  such as `'4'`. A name such as `'April'`, and `0`, used to return the whole year, and now
  throw a `RangeError`. Hebrew month names still work when `isHebrewYear` is `true`.

**`calendar()` now throws in three more cases:**

- `numYears` greater than 1 together with `month`. `numYears` used to be ignored. Call
  `calendar()` once per year to get the same month of several years.
- `start` after `end`. This used to return an empty array or throw an unclear error,
  depending on the other options.
- a negative `numYears`. This also used to return an empty array or throw an unclear error.

**`memo`, `emoji` and `alarm` are `readonly` on `HolidayEvent`.** Holiday events are
cached and shared, so a change such as `ev.memo = '...'` shows up in later calls too.
TypeScript now reports it as an error; nothing is enforced at runtime. A subclass that set
these fields in its constructor should pass them to `super()` in `attrs`. To change one of
these events, make a copy:

```javascript
const copy = Object.assign(Object.create(Object.getPrototypeOf(ev)), ev, {
  memo: 'Seder at 7pm',
});
```

### `HebrewCalendar` is deprecated

It still works in version 7. Replace each static method with the function of the same
name, imported from `@hebcal/core`. These are the exceptions:

| Deprecated                                  | Use instead                                     |
| ------------------------------------------- | ----------------------------------------------- |
| `HebrewCalendar.getYahrzeit()`              | `yahrzeit()` from `@hebcal/hdate`               |
| `HebrewCalendar.getBirthdayOrAnniversary()` | `birthdayOrAnniversary()` from `@hebcal/hdate`  |
| `HebrewCalendar.version()`                  | `version`, which is a string and not a function |

## Usage

This package exports two categories of output:

- `dist/bundle.min.js`: This includes all dependencies in a single JS file. It's quite large (114KB minified), and should only be used if you aren't using a bundler.
- `dist/esm/`: This directory contains ES modules for each source file in the package. If you're using Rollup, Vite, or another bundler, you should import from here to reduce output sizes.
  - These files do not include polyfills; if you want to support older browsers, use <https://github.com/rollup/plugins/tree/master/packages/babel#babelhelpers>
  - To make tree-shaking work better, import from the most specific file possible; avoid importing from `index` or `hebcal`. Some APIs may still need to be moved to specific files. For example:

    ```ts
    import {getHolidaysOnDate} from '@hebcal/core/dist/esm/holidays';
    ```

  - This can save hundreds of kilobytes by dropping Zmanim dependencies if your code doesn't use them.

  - You will need to include `@rollup/plugin-node-resolve` in your Rollup config.

## [API Documentation](https://hebcal.github.io/api/core/modules.html)

## History

Hebcal was created in 1992 by Danny Sadinoff as a Unix/Linux program
written in C, inspired by similar functionality written in Emacs
Lisp.

The initial JavaScript port was released in 2014 by Eyal
Schachter (age 15). It was updated to ES6 in 2020 by Michael J. Radwin.

This TypeScript native implementation was released in 2024,
developed by Michael J. Radwin and Yisroel Yakovson.

Version 4 (April 2023) moved daily learning schedules such as Daf Yomi
to a separate @hebcal/learning package to reduce the size of the core
package and ease extensibility for adding new calendars of daily text
study.

Version 5 (December 2023) added elevation support for zmanim
and candle-lighting times, and improved ES module support.

Version 6 (October 2025) removed support for CommonJS and Node.js 16.x.

Version 7 replaced `Temporal` with native `Date`, adopted a new port of KosherJava's
solar calculator, and removed support for Node.js 22.x. See
[Upgrading from version 6](#upgrading-from-version-6).
