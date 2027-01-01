# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

- **Build:** `npm run build` (generates translation files from .po, wraps `src/*.json`
  as `src/*.json.ts`, version constant, then rollup)
- **Test:** `npm test` (builds first via pretest, then runs vitest)
- **Run single test:** `npx vitest run test/somefile.spec.ts`
- **Lint:** `npm run lint` (`oxlint`, `prettier --check .`, then `npm run check:types`)
- **Typecheck:** `npm run check:types` (`tsc -p tsconfig.nodenext.json`)
- **Fix lint:** `npm run fix` (runs `oxlint --fix`, then `prettier --write .`)
- **Coverage:** `npm run coverage`
- **API docs:** `npm run docs` (runs `typedoc` into `docs/`)
  - **Expected baseline: 0 warnings. Any warning is a regression.** CI does not
    enforce it; check it when you touch doc comments, the README or the exports in
    `src/index.ts` (re-exporting an `@hebcal/hdate` symbol also brings in its
    comments, whose `{@link}`s may not resolve here).

## Architecture

**@hebcal/core** is a perpetual Jewish Calendar library targeting both browser and Node.js (ESM only, no CommonJS).

### Key layers

1. **`calendar()`** (`src/calendar.ts`) — primary entry point, for event generation. The public API is standalone functions exported from `src/index.ts`. **`HebrewCalendar`** (`src/hebcal.ts`) is a deprecated class of static wrappers over them; don't add methods to it. Holiday lookups in `calendar()` and `getHolidaysOnDate()` use the internal LRU-cached `getHolidaysForYearByRd()` map, keyed by R.D. day number; Torah readings use `Sedra`.

2. **Event system** — `Event` base class (`src/event.ts`) with subclasses: `HolidayEvent`, `TimedEvent`, `CandleLightingEvent`, `HavdalahEvent`, `ParshaEvent`, `OmerEvent`, `MoladEvent`, `MevarchimChodeshEvent`, `HebrewDateEvent`, `YomKippurKatanEvent`. Events are classified via the `flags` bitmask enum.

3. **`CalOptions`** (`src/CalOptions.ts`) — configuration interface (~30 fields) controlling which events `calendar()` generates. The `mask` field filters by `flags`.

4. **`Zmanim`** (`src/zmanim.ts`) — wraps `NOAACalculator` from `@hebcal/noaa` for halachic times (sunrise, sunset, candle-lighting).

5. **`Molad`** (`src/molad.ts`) — new moon calculations using traditional chalakim arithmetic, with Kiddush Levana timing methods.

6. **`Location`** (`src/location.ts`) — extends `GeoLocation` from `@hebcal/noaa`, includes 65 built-in "classic" city definitions (`cities.json`).

7. **`DailyLearning`** (`src/DailyLearning.ts`) — plugin registration system for daily study calendars (implementations in separate `@hebcal/learning` package).

### Key dependencies

- `@hebcal/hdate` — Hebrew date primitives (HDate, months, gematriya, locale)
- `@hebcal/noaa` — NOAA solar calculator, GeoLocation

### Localization

Gettext `.po` files in `po/` (Hebrew, Ashkenazi) are compiled to JSON via `npm run po2json` and loaded at runtime.
`he-x-NoNikud` is built in `src/locale.ts` in two layers: `Locale.copyLocaleNoNikud`
first derives it from `he` by stripping nikud, then `po/he-x-NoNikud.po` is applied
on top as an override. Add every new Hebrew string (with nikud) to `po/he.po`; that
alone is enough for most strings.

Add an entry to `po/he-x-NoNikud.po` only when stripping nikud would leave the word
ambiguous. Without vowel marks, a cholam or chirik can imply a letter (a vav or yud)
that has to be written out as a _mater lectionis_ to distinguish the word from other
Hebrew words. That is the reason the override file exists.

### Build outputs

- `dist/esm/` — per-file ES modules (tree-shakeable, with sourcemaps)
- `dist/bundle.js` / `dist/bundle.min.js` — IIFE bundle for standalone browser use

For tree-shaking, prefer deep imports: `import {getHolidaysOnDate} from '@hebcal/core/dist/esm/holidays'`

## Code Style

- **Formatter:** Prettier (`.prettierrc.cjs`) — no bracket spacing, single quotes, trailing commas (es5), no parens on single-arg arrows
- **Linter:** Oxlint (`.oxlintrc.json`)
- **Tests:** Vitest with `.spec.ts` suffix in `test/` directory. Tests import directly from `../src/` modules.
- **Translation files** (`*.po.ts`) are generated — do not edit by hand
- **Every relative import needs an explicit `.js` extension**, in `test/` as well as
  `src/` — write `../src/omer.js`, which resolves to `omer.ts`. TypeScript copies
  specifiers verbatim into the `.d.ts`, so an extensionless `./foo` makes the
  published declarations unresolvable for any consumer on `moduleResolution: node16`
  or `nodenext` (`TS2835`), even though rollup writes correct extensions into the
  `.js`. The build tsconfig uses `bundler` resolution, which does _not_ catch this —
  `tsconfig.nodenext.json` exists to enforce it, and runs as part of `npm run lint`.
  That config also covers `test/`, which is otherwise never typechecked at all
  (vitest transpiles without checking), so it is the only thing type-checking the
  tests. Use `@ts-expect-error` for deliberately-wrong arguments in negative tests.
- **Import JSON as `./foo.json.js`, not `./foo.json`.** `build:json2js` wraps each
  `src/*.json` into a generated `src/*.json.ts` (`export default` + the JSON), the
  same trick used for `*.po.ts`. Direct `.json` imports would need a
  `with {type: 'json'}` attribute under `nodenext`; this sidesteps that. Generated
  `src/*.json.ts` files are gitignored — edit the `.json`.
- **Don't use `const enum`; use plain `const` numbers** (e.g. `const SAT = 6;`).
  Because `tsconfig.json` sets `isolatedModules`, a `const enum` is _not_ inlined:
  it compiles to a runtime enum object with a reverse mapping, and each use becomes
  a property lookup. Plain `const`s are inlined by terser and bundle smaller.

## Documentation conventions

- **Never write an `@example` you haven't executed.** An audit found 16 examples
  whose stated output was plausible and wrong. `test/docexamples.spec.ts` asserts
  the documented output of the runnable ones — add a case there when you add an
  example, and when one fails, fix whichever is wrong rather than deleting the test.
- **Don't duplicate long doc comments across a function and its wrapper.**
  `HebrewCalendar.calendar` and `calendar()` drifted apart while duplicated. The
  canonical prose lives on the standalone function; the wrapper carries a short
  summary plus `{@link}`. Note that TypeDoc's `{@inheritDoc}` discards sibling
  tags, so an inherited comment loses its `@example`.
- **Markdown, not HTML,** in comments (`[text](url)`, `_em_`, `°`) — much of this
  file tree was ported from KosherJava's Javadoc and still carries `<a href>`,
  `<code>` and `&deg;` in places.
- **`@private` on a member that ships in the `.d.ts` is a lie to consumers** — use
  the TypeScript `private` keyword or `@internal`.
- JSDoc type annotations (`@enum`, `@readonly`, `@type`) are ignored by TypeDoc in
  a TS codebase; let the types speak.
- Most Zmanim methods yield an **`Invalid Date`** when a time can't be computed.
  Those typed `Date | null` (`tzeit72`, `getZmanMolad` and the
  Kiddush Levana methods) yield **`null`**. Don't describe either as the other.
- A `Date` has no time zone. To read an hour or find midnight, use the location's zone
  (`location.getTimeZoneOffset()`, `NOAACalculator.getStartOfDay()`), never local
  getters or setters, which use the process's zone.

## Merging pull requests

- **Single commit:** rebase and merge (`merge_method=rebase`), not squash.
- **Multiple commits:** squash merge is fine.
