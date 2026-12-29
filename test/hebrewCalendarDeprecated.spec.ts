import {expect, test} from 'vitest';
import * as hdate from '@hebcal/hdate';
import * as core from '../src/index.js';

// Every method of the deprecated class needs a replacement that can be
// imported from the package index, or from @hebcal/hdate.
const replacements: Record<string, unknown> = {
  calendar: core.calendar,
  getBirthdayOrAnniversary: hdate.birthdayOrAnniversary,
  getYahrzeit: hdate.yahrzeit,
  getHolidaysForYear: core.getHolidaysForYearArray,
  getHolidaysForYearArray: core.getHolidaysForYearArray,
  getHolidaysOnDate: core.getHolidaysOnDate,
  eruvTavshilin: core.eruvTavshilin,
  reformatTimeStr: core.reformatTimeStr,
  version: core.version,
  getSedra: core.getSedra,
  hallel: core.hallel,
  tachanun: core.tachanun,
};

test('every HebrewCalendar method has a standalone replacement', () => {
  const builtin = new Set(['length', 'name', 'prototype']);
  const methods = Object.getOwnPropertyNames(core.HebrewCalendar).filter(
    name => !builtin.has(name)
  );
  expect(methods.sort()).toEqual(Object.keys(replacements).sort());
  for (const name of Object.keys(replacements)) {
    expect(replacements[name], name).toBeDefined();
  }
});
