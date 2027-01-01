import {expect, test} from 'vitest';
import {HDate, isoDateString, months} from '@hebcal/hdate';
import {CalOptions} from '../src/CalOptions.js';
import {HebrewCalendar} from '../src/hebcal.js';
import {calendar} from '../src/calendar.js';
import {getHolidaysOnDate} from '../src/holidays.js';
import {version} from '../src/pkgVersion.js';
import {reformatTimeStr} from '../src/reformatTimeStr.js';
import {getSedra} from '../src/sedra.js';
import {tachanun} from '../src/tachanun.js';
import {Event, flags} from '../src/event.js';
import {Location} from '../src/location.js';
import {OmerEvent} from '../src/omer.js';
import {YomKippurKatanEvent} from '../src/YomKippurKatanEvent.js';
import {FastDayEvent} from '../src/candles.js';
import {TimedEvent} from '../src/TimedEvent.js';

function gregDtString(ev: Event): string {
  return ev.greg().toLocaleDateString('en-US');
}

test('heb-month', () => {
  const options: CalOptions = {
    year: 5780,
    isHebrewYear: true,
    month: 'Iyyar',
  };
  const events = calendar(options);
  expect(events).toHaveLength(6);
  expect(events[0].getDesc()).toBe('Rosh Chodesh Iyyar');
  expect(gregDtString(events[0])).toBe('4/25/2020');
  expect(events[4].getDesc()).toBe('Lag BaOmer');
  expect(gregDtString(events[4])).toBe('5/12/2020');
  // Rosh Chodesh Sivan (5/24/2020) belongs to the next month
  expect(events.map(ev => ev.getDesc())).not.toContain('Rosh Chodesh Sivan');
});

test('greg-month', () => {
  const options: CalOptions = {
    year: 2017,
    isHebrewYear: false,
    month: 3,
  };
  const events = calendar(options);
  expect(events).toHaveLength(8);
  expect(events[0].getDesc()).toBe("Ta'anit Esther");
  expect(gregDtString(events[0])).toBe('3/9/2017');
  expect(events[7].getDesc()).toBe('Rosh Chodesh Nisan');
  expect(gregDtString(events[7])).toBe('3/28/2017');
});

test('greg-year', () => {
  const options: CalOptions = {
    year: 1993,
  };
  const events = calendar(options);
  expect(events).toHaveLength(85);
  expect(events[0].getDesc()).toBe("Asara B'Tevet");
  expect(gregDtString(events[0])).toBe('1/3/1993');
  expect(events[72].getDesc()).toBe('Chanukah: 1 Candle');
  expect(gregDtString(events[72])).toBe('12/8/1993');
  expect(events[events.length - 1].getDesc()).toBe("Asara B'Tevet");
  expect(gregDtString(events[events.length - 1])).toBe('12/24/1993');
});

test('greg-2digit-year', () => {
  const options: CalOptions = {
    year: 50,
  };
  const events = calendar(options);
  expect(events[0].greg().getFullYear()).toBe(50);
  expect(events[events.length - 1].greg().getFullYear()).toBe(50);

  const opts2 = {
    addHebrewDates: true,
    year: 88,
  };
  const events2 = calendar(opts2);
  expect(events2[0].greg().getFullYear()).toBe(88);
  expect(events2[events2.length - 1].greg().getFullYear()).toBe(88);
});

test('heb-year', () => {
  const options: CalOptions = {
    year: 5749,
    isHebrewYear: true,
  };
  const events = calendar(options);
  expect(events).toHaveLength(87);
  expect(events[0].getDesc()).toBe('Erev Rosh Hashana');
  expect(gregDtString(events[0])).toBe('9/11/1988');
  expect(events[1].getDesc()).toBe('Rosh Hashana 5749');
  expect(gregDtString(events[1])).toBe('9/12/1988');
  expect(events[2].getDesc()).toBe('Rosh Hashana II');
  expect(gregDtString(events[2])).toBe('9/13/1988');
  expect(events[5].getDesc()).toBe('Erev Yom Kippur');
  expect(gregDtString(events[5])).toBe('9/20/1988');
  expect(events[events.length - 1].getDesc()).toBe('Erev Rosh Hashana');
  expect(gregDtString(events[events.length - 1])).toBe('9/29/1989');
});

test('no-options', () => {
  const now = new Date();
  const events = calendar({});
  expect(events[0].greg().getFullYear()).toBe(now.getFullYear());
  expect(events[events.length - 1].greg().getFullYear()).toBe(now.getFullYear());
});

test('no-holidays', () => {
  const events = calendar({noHolidays: true});
  expect(events).toHaveLength(0);
});

test('sedrot-only', () => {
  const options: CalOptions = {
    year: 1993,
    noHolidays: true,
    sedrot: true,
    il: true,
  };
  const events = calendar(options);
  expect(events).toHaveLength(49);
  expect(events[0].flagNames()).toEqual(['PARSHA_HASHAVUA']);
  expect(events[48].flagNames()).toEqual(['PARSHA_HASHAVUA']);
});

test('omer-only', () => {
  const options: CalOptions = {
    year: 5728,
    isHebrewYear: true,
    month: 'Iyyar',
    noHolidays: true,
    omer: true,
  };
  const events = calendar(options);
  expect(events).toHaveLength(29);
  const ev0 = events[0] as OmerEvent;
  expect(gregDtString(ev0)).toBe('4/29/1968');
  expect(ev0.flagNames()).toEqual(['OMER_COUNT']);
  expect(ev0.omer).toBe(16);
  expect(ev0.render('en')).toBe('16th day of the Omer');
  const ev25 = events[25] as OmerEvent;
  expect(gregDtString(ev25)).toBe('5/24/1968');
  expect(ev25.flagNames()).toEqual(['OMER_COUNT']);
  expect(ev25.omer).toBe(41);
  expect(ev25.render('en')).toBe('41st day of the Omer');
});

test('molad-only', () => {
  const options: CalOptions = {
    year: 1975,
    isHebrewYear: false,
    noHolidays: true,
    molad: true,
  };
  const events = calendar(options);
  expect(events).toHaveLength(12);
  expect(events[0].getDesc().startsWith('Molad')).toBe(true);
  expect(events[0].flagNames()).toEqual(['MOLAD']);
});

test('multi-year', () => {
  const options: CalOptions = {
    year: 1944,
    isHebrewYear: false,
    numYears: 7,
  };
  const events = calendar(options);
  let numRoshHashanaII = 0;
  for (const ev of events) {
    if (ev.getDesc() == 'Rosh Hashana II') {
      numRoshHashanaII++;
    }
  }
  expect(numRoshHashanaII).toBe(7);
});

test('ashkenazi', () => {
  const options: CalOptions = {year: 2020, month: 4, locale: 'ashkenazi'};
  const ev = calendar(options)[0];
  expect(ev.render('ashkenazi')).toBe('Shabbos HaGadol');
});

test('locale-he', () => {
  const options: CalOptions = {year: 2020, month: 4, locale: 'he'};
  const ev = calendar(options)[0];
  expect(ev.render('he')).toBe('שַׁבַּת הַגָּדוֹל');
});

test('locale-he-rosh-hashana', () => {
  const RH = new HDate(1, months.TISHREI, 5749);
  const options: CalOptions = {start: RH, end: RH};
  const ev = calendar(options)[0];
  expect(ev.render('en')).toBe('Rosh Hashana 5749');
  expect(ev.render('he')).toBe('רֹאשׁ הַשָּׁנָה 5749');
});

test('addHebrewDatesForEvents', () => {
  const options0 = {
    year: 2017,
    month: 3,
    noHolidays: true,
    addHebrewDatesForEvents: true,
  };
  const ev0 = calendar(options0);
  expect(ev0).toHaveLength(0);

  const options1 = {year: 2017, month: 3};
  const ev1 = calendar(options1);
  expect(ev1).toHaveLength(8);

  const options: CalOptions = {
    year: 2017,
    month: 3,
    addHebrewDatesForEvents: true,
  };
  const ev = calendar(options);
  expect(ev).toHaveLength(15);
});

test('addHebrewDates', () => {
  const options0 = {
    year: 2017,
    month: 3,
    noHolidays: true,
    addHebrewDates: true,
  };
  const events = calendar(options0);
  expect(events).toHaveLength(31);
  expect(events[0].flagNames()).toEqual(['HEBREW_DATE']);
  expect(gregDtString(events[0])).toBe('3/1/2017');
  expect(events[0].getDesc()).toBe('3 Adar 5777');
  expect(events[0].render('en')).toBe('3rd of Adar, 5777');

  expect(events[1].flagNames()).toEqual(['HEBREW_DATE']);
  expect(gregDtString(events[1])).toBe('3/2/2017');
  expect(events[1].getDesc()).toBe('4 Adar 5777');
  expect(events[1].render('en')).toBe('4th of Adar, 5777');

  expect(events[2].flagNames()).toEqual(['HEBREW_DATE']);
  expect(gregDtString(events[2])).toBe('3/3/2017');
  expect(events[2].getDesc()).toBe('5 Adar 5777');
  expect(events[2].render('en')).toBe('5th of Adar, 5777');

  const options: CalOptions = {
    addHebrewDates: true,
    omer: true,
    candlelighting: true,
    sedrot: true,
    year: 2020,
    havdalahMins: 50,
    candleLightingMins: 18,
    isHebrewYear: false,
    month: 4,
    locale: 's',
    location: Location.lookup('Providence'),
  };
  const ev = calendar(options);
  expect(ev.length).toBeGreaterThanOrEqual(80);
  expect(ev[0].flagNames()).toEqual(['HEBREW_DATE']);
  expect(gregDtString(ev[0])).toBe('4/1/2020');
  expect(ev[0].getDesc()).toBe('7 Nisan 5780');
  expect(ev[0].render('en')).toBe('7th of Nisan, 5780');

  expect(gregDtString(ev[1])).toBe('4/2/2020');
  expect(ev[1].getDesc()).toBe('8 Nisan 5780');

  expect(gregDtString(ev[2])).toBe('4/3/2020');
  expect(ev[2].getDesc()).toBe('9 Nisan 5780');

  expect(gregDtString(ev[3])).toBe('4/3/2020');
  expect(ev[3].getDesc()).toBe('Candle lighting');

  expect(gregDtString(ev[4])).toBe('4/4/2020');
  expect(ev[4].getDesc()).toBe('10 Nisan 5780');

  expect(gregDtString(ev[5])).toBe('4/4/2020');
  expect(ev[5].getDesc()).toBe('Parashat Tzav');

  expect(gregDtString(ev[6])).toBe('4/4/2020');
  expect(ev[6].getDesc()).toBe('Shabbat HaGadol');
});

test('addHebrewDates-locale', () => {
  const options: CalOptions = {
    year: 2017,
    month: 3,
    noHolidays: true,
    addHebrewDates: true,
    locale: 'he',
  };
  const ev = calendar(options)[0];
  expect(ev.flagNames()).toEqual(['HEBREW_DATE']);
  expect(ev.getDesc()).toBe('3 Adar 5777');
  expect(ev.render('he')).toBe('ג׳ אֲדָר תשע״ז');
});

test('startAndEnd', () => {
  const ev1 = calendar({
    addHebrewDates: true,
    start: new Date(2018, 6, 4),
    end: new Date(2018, 6, 19),
  });
  expect(gregDtString(ev1[0])).toBe('7/4/2018');
  expect(gregDtString(ev1[ev1.length - 1])).toBe('7/19/2018');
  expect(ev1).toHaveLength(17);

  const eventsHDate = calendar({
    addHebrewDates: true,
    start: new HDate(25, 'Tishrei', 5769),
    end: new HDate(9, 'Cheshvan', 5769),
  });
  expect(gregDtString(eventsHDate[0])).toBe('10/24/2008');
  expect(gregDtString(eventsHDate[eventsHDate.length - 1])).toBe('11/7/2008');
  expect(eventsHDate).toHaveLength(17);

  const eventsAbsDate = calendar({
    addHebrewDates: true,
    start: 733319,
    end: 733359,
  });
  expect(gregDtString(eventsAbsDate[0])).toBe('10/4/2008');
  expect(gregDtString(eventsAbsDate[eventsAbsDate.length - 1])).toBe('11/13/2008');
  expect(eventsAbsDate).toHaveLength(56);
});

test('renderBrief', () => {
  const options: CalOptions = {
    year: 2020,
    month: 3,
    location: Location.lookup('Helsinki'),
    candlelighting: true,
    sedrot: true,
  };
  const events = calendar(options);
  const expected = [
    ['Candle lighting', 'הַדְלָקַת נֵרוֹת'],
    ['Parashat Tetzaveh', 'פָּרָשַׁת תְּצַוֶּה'],
    ['Shabbat Zachor', 'שַׁבַּת זָכוֹר'],
    ['Havdalah', 'הַבְדָּלָה'],
    ['Fast begins', 'תְּחִילַּת הַצוֹם'],
    ['Ta’anit Esther', 'תַּעֲנִית אֶסְתֵּר'],
    ['Erev Purim', 'עֶרֶב פּוּרִים'],
    ['Fast ends', 'סִיּוּם הַצוֹם'],
    ['Purim', 'פּוּרִים'],
    ['Shushan Purim', 'שׁוּשָׁן פּוּרִים'],
    ['Candle lighting', 'הַדְלָקַת נֵרוֹת'],
    ['Parashat Ki Tisa', 'פָּרָשַׁת כִּי תִשָּׂא'],
    ['Shabbat Parah', 'שַׁבַּת פָּרָה'],
    ['Havdalah', 'הַבְדָּלָה'],
    ['Candle lighting', 'הַדְלָקַת נֵרוֹת'],
    ['Parashat Vayakhel-Pekudei', 'פָּרָשַׁת וַיַּקְהֵל־פְקוּדֵי'],
    ['Shabbat HaChodesh', 'שַׁבַּת הַחֹדֶשׁ'],
    ['Havdalah', 'הַבְדָּלָה'],
    ['Rosh Chodesh Nisan', 'רֹאשׁ חוֹדֶשׁ נִיסָן'],
    ['Candle lighting', 'הַדְלָקַת נֵרוֹת'],
    ['Parashat Vayikra', 'פָּרָשַׁת וַיִּקְרָא'],
    ['Havdalah', 'הַבְדָּלָה'],
  ];
  for (let i = 0; i < events.length; i++) {
    expect(events[i].renderBrief('en')).toBe(expected[i][0]);
    expect(events[i].renderBrief('he')).toBe(expected[i][1]);
  }
});

function makeLocation(countryCode: string): Location {
  return new Location(0, 0, false, 'UTC', undefined, countryCode);
}

test('reformatTimeStr', () => {
  expect(reformatTimeStr('20:30', 'pm', {})).toBe('8:30pm');
  expect(reformatTimeStr('20:30', ' P.M.', {})).toBe('8:30 P.M.');
  expect(
    reformatTimeStr('20:30', ' PM', {
      location: makeLocation('BR'),
    })
  ).toBe('8:30 PM');
  expect(
    reformatTimeStr('20:30', ' PM', {
      location: makeLocation('MX'),
    })
  ).toBe('20:30');

  expect(reformatTimeStr('11:45', 'pm', {})).toBe('11:45am');
  expect(
    reformatTimeStr('11:45', ' PM', {
      location: makeLocation('BR'),
    })
  ).toBe('11:45 AM');
  expect(
    reformatTimeStr('11:45', ' PM', {
      location: makeLocation('MX'),
    })
  ).toBe('11:45');

  expect(reformatTimeStr('00:07', 'pm', {})).toBe('12:07am');
  expect(reformatTimeStr('00:07', ' P.M.', {})).toBe('12:07 A.M.');
  expect(
    reformatTimeStr('00:07', ' PM', {
      location: makeLocation('BR'),
    })
  ).toBe('12:07 AM');
  expect(
    reformatTimeStr('00:07', ' PM', {
      location: makeLocation('MX'),
    })
  ).toBe('00:07');
});

test('reformatTimeStr-hour12', () => {
  expect(reformatTimeStr('23:56', '', {locale: 'fr', hour12: true})).toBe('11:56');
  expect(
    reformatTimeStr('23:56', ' PM', {
      location: makeLocation('BR'),
      hour12: true,
    })
  ).toBe('11:56 PM');
  expect(
    reformatTimeStr('23:56', ' PM', {
      location: makeLocation('MX'),
      hour12: true,
    })
  ).toBe('11:56 PM');

  expect(reformatTimeStr('23:56', '', {locale: 'fr', hour12: false})).toBe('23:56');
  expect(
    reformatTimeStr('23:56', ' PM', {
      location: makeLocation('BR'),
      hour12: false,
    })
  ).toBe('23:56');
  expect(
    reformatTimeStr('23:56', ' PM', {
      location: makeLocation('MX'),
      hour12: false,
    })
  ).toBe('23:56');
});

test('no-rosh-chodesh', () => {
  const events = calendar({year: 2020, noRoshChodesh: true});
  const ev = events.find(ev => ev.getDesc() == 'Rosh Chodesh Sivan');
  expect(ev).toBeUndefined();
});

// eslint-disable-next-line require-jsdoc
function eventDateDesc(ev: Event) {
  return {date: gregDtString(ev), desc: ev.getDesc()};
}

test('rosh-chodesh-only', () => {
  const events = calendar({
    year: 2020,
    mask: flags.ROSH_CHODESH,
  });
  const actual = events.map(eventDateDesc);
  const expected = [
    {date: '1/27/2020', desc: "Rosh Chodesh Sh'vat"},
    {date: '2/25/2020', desc: 'Rosh Chodesh Adar'},
    {date: '2/26/2020', desc: 'Rosh Chodesh Adar'},
    {date: '3/26/2020', desc: 'Rosh Chodesh Nisan'},
    {date: '4/24/2020', desc: 'Rosh Chodesh Iyyar'},
    {date: '4/25/2020', desc: 'Rosh Chodesh Iyyar'},
    {date: '5/24/2020', desc: 'Rosh Chodesh Sivan'},
    {date: '6/22/2020', desc: 'Rosh Chodesh Tamuz'},
    {date: '6/23/2020', desc: 'Rosh Chodesh Tamuz'},
    {date: '7/22/2020', desc: 'Rosh Chodesh Av'},
    {date: '8/20/2020', desc: 'Rosh Chodesh Elul'},
    {date: '8/21/2020', desc: 'Rosh Chodesh Elul'},
    {date: '10/18/2020', desc: 'Rosh Chodesh Cheshvan'},
    {date: '10/19/2020', desc: 'Rosh Chodesh Cheshvan'},
    {date: '11/17/2020', desc: 'Rosh Chodesh Kislev'},
    {date: '12/16/2020', desc: 'Rosh Chodesh Tevet'},
  ];
  expect(actual).toEqual(expected);
});

test('fasts-only', () => {
  const events = calendar({
    year: 2020,
    mask: flags.MINOR_FAST | flags.MAJOR_FAST,
  });
  const actual = events.map(eventDateDesc);
  const expected = [
    {date: '1/7/2020', desc: "Asara B'Tevet"},
    {date: '3/9/2020', desc: "Ta'anit Esther"},
    {date: '4/8/2020', desc: "Ta'anit Bechorot"},
    {date: '7/9/2020', desc: 'Tzom Tammuz'},
    {date: '7/29/2020', desc: "Erev Tish'a B'Av"},
    {date: '7/30/2020', desc: "Tish'a B'Av"},
    {date: '9/21/2020', desc: 'Tzom Gedaliah'},
    {date: '9/28/2020', desc: 'Yom Kippur'},
    {date: '12/25/2020', desc: "Asara B'Tevet"},
  ];
  expect(actual).toEqual(expected);
});

test('no-minor-fast', () => {
  const events = calendar({year: 2020, noMinorFast: true});
  const ev = events.find(ev => ev.getDesc() == 'Tzom Gedaliah');
  expect(ev).toBeUndefined();
});

test('no-modern', () => {
  const events = calendar({year: 2020, noModern: true});
  const ev = events.find(ev => ev.getDesc() == 'Yom HaZikaron');
  expect(ev).toBeUndefined();
});

test('no-modern-il', () => {
  const events = calendar({
    il: true,
    noRoshChodesh: true,
    noModern: true,
    noMinorFast: true,
    noSpecialShabbat: true,
    candleLightingMins: 18,
    isHebrewYear: false,
    year: 2022,
    locale: 's',
  });
  const ev = events.find(ev => ev.getDesc() == 'Family Day');
  expect(ev).toBeUndefined();
});

test('shabbat-mevarchim', () => {
  const events = calendar({year: 2020, shabbatMevarchim: true});
  const ev = events.find(ev => ev.getDesc() == 'Shabbat Mevarchim Chodesh Sivan');
  expect(ev).toBeDefined();
  expect((ev as Event).getDate().toString()).toBe('29 Iyyar 5780');
});

test('shabbat-mevarchim renders in the requested locale', () => {
  const hd = new HDate(26, months.KISLEV, 5781);
  const options = {start: hd, end: hd, shabbatMevarchim: true};
  const [ev] = calendar({...options, locale: 'ashkenazi'});
  expect(ev.render('he-x-NoNikud')).toBe('שבת מברכים חודש טבת');
  const [ev2] = calendar({...options, locale: 'he'});
  expect(ev2.render('en')).toBe('Shabbat Mevarchim Chodesh Tevet');
});

test('shabbat order: parsha, molad, mevarchim, then holidays', () => {
  const hd = new HDate(26, months.KISLEV, 5781);
  const events = calendar({
    start: hd,
    end: hd,
    shabbatMevarchim: true,
    molad: true,
    sedrot: true,
    candlelighting: true,
    location: Location.lookup('Boston')!,
  });
  expect(events.map(ev => ev.render('en'))).toEqual([
    'Parashat Vayeshev',
    'Molad Tevet: Tuesday, 4:51am and 2 chalakim',
    'Shabbat Mevarchim Chodesh Tevet',
    'Chanukah: 3 Candles',
    'Havdalah: 4:59pm',
  ]);
  const hd2 = new HDate(29, months.ADAR_I, 5781);
  const events2 = calendar({
    start: hd2,
    end: hd2,
    shabbatMevarchim: true,
    molad: true,
    sedrot: true,
    candlelighting: true,
    location: Location.lookup('Boston')!,
  });
  expect(events2.map(ev => ev.render('en'))).toEqual([
    'Parashat Vayakhel-Pekudei',
    'Shabbat HaChodesh',
    'Molad Nisan: Saturday, 7:03pm and 5 chalakim',
    'Shabbat Mevarchim Chodesh Nisan',
    'Havdalah: 6:30pm',
  ]);
});

test('molad', () => {
  const events = calendar({
    year: 5769,
    isHebrewYear: true,
    molad: true,
  });
  const ev = events.find(ev => ev.getDesc() == 'Molad Tevet 5769');
  expect(ev).toBeDefined();
  expect((ev as Event).getDate().toString()).toBe('23 Kislev 5769');
});

test('molad-via-flag', () => {
  const events = calendar({
    year: 5787,
    isHebrewYear: true,
    mask: flags.MOLAD,
  });
  const ev = events.find(ev => ev.getDesc() == "Molad Sh'vat 5787");
  expect(ev).toBeDefined();
  expect((ev as Event).getDate().toString()).toBe('23 Tevet 5787');
});

test('year2', () => {
  const events = calendar({year: 2});
  expect(events).toHaveLength(84);
  const events2 = events.slice(0, 3);
  const actual = events2.map(eventISODateDesc);
  const expected = [
    {date: '0002-01-01', desc: "Rosh Chodesh Sh'vat"},
    {date: '0002-01-12', desc: 'Shabbat Shirah'},
    {date: '0002-01-15', desc: 'Tu BiShvat'},
  ];
  expect(actual).toEqual(expected);
});

test('year0', () => {
  const events = calendar({year: 0});
  expect(events).toHaveLength(83);
});

test('version', () => {
  // the bare export is a string constant; HebrewCalendar.version() is a method
  expect(version.substring(0, version.indexOf('.'))).toBe('7');
  expect(HebrewCalendar.version()).toBe(version);
});

test('candlelighting-no-location-throw', () => {
  expect(() => {
    calendar({candlelighting: true});
  }).toThrow('options.candlelighting requires valid options.location');
});

test('havdalahDeg-havdalahMin-throw', () => {
  const location = new Location(0, 0, false, 'UTC');
  expect(() => {
    calendar({
      candlelighting: true,
      location,
      havdalahDeg: 8.5,
      havdalahMins: 50,
    });
  }).toThrow('options.havdalahMins and options.havdalahDeg are mutually exclusive');
});

/**
 * @private
 */
function eventISODateDesc(ev: Event): any {
  const date = isoDateString(ev.greg());
  return {date, desc: ev.getDesc()};
}

test('bce', () => {
  const options: CalOptions = {
    year: 2222,
    isHebrewYear: true,
  };
  const events = calendar(options).slice(0, 25);
  const actual = events.map(eventISODateDesc);
  const expected = [
    {date: '-001539-09-07', desc: 'Erev Rosh Hashana'},
    {date: '-001539-09-08', desc: 'Rosh Hashana 2222'},
    {date: '-001539-09-09', desc: 'Rosh Hashana II'},
    {date: '-001539-09-10', desc: 'Shabbat Shuva'},
    {date: '-001539-09-11', desc: 'Tzom Gedaliah'},
    {date: '-001539-09-16', desc: 'Erev Yom Kippur'},
    {date: '-001539-09-17', desc: 'Yom Kippur'},
    {date: '-001539-09-21', desc: 'Erev Sukkot'},
    {date: '-001539-09-22', desc: 'Sukkot I'},
    {date: '-001539-09-23', desc: 'Sukkot II'},
    {date: '-001539-09-24', desc: "Sukkot III (CH''M)"},
    {date: '-001539-09-25', desc: "Sukkot IV (CH''M)"},
    {date: '-001539-09-26', desc: "Sukkot V (CH''M)"},
    {date: '-001539-09-27', desc: "Sukkot VI (CH''M)"},
    {date: '-001539-09-28', desc: 'Sukkot VII (Hoshana Raba)'},
    {date: '-001539-09-29', desc: 'Shmini Atzeret'},
    {date: '-001539-09-30', desc: 'Simchat Torah'},
    {date: '-001539-10-07', desc: 'Rosh Chodesh Cheshvan'},
    {date: '-001539-10-08', desc: 'Rosh Chodesh Cheshvan'},
    {date: '-001539-11-06', desc: 'Rosh Chodesh Kislev'},
    {date: '-001539-11-07', desc: 'Rosh Chodesh Kislev'},
    {date: '-001539-11-30', desc: 'Chanukah: 1 Candle'},
    {date: '-001539-12-01', desc: 'Chanukah: 2 Candles'},
    {date: '-001539-12-02', desc: 'Chanukah: 3 Candles'},
    {date: '-001539-12-03', desc: 'Chanukah: 4 Candles'},
  ];
  expect(actual).toEqual(expected);
});

test('omer-alarm', () => {
  const dt = new Date(2022, 3, 26);
  const events = calendar({
    start: dt,
    end: dt,
    omer: true,
    candlelighting: true,
    location: Location.lookup('San Francisco'),
    noHolidays: true,
  });
  const alarm = events[0].alarm;
  expect(alarm).toBeDefined();
  expect(alarm).toBeInstanceOf(Date);
  expect((alarm as Date).toISOString()).toBe('2022-04-26T03:28:34.000Z');
});

test('omer-alarm-alaska', () => {
  const location = new Location(
    63.780185,
    -145.36958,
    false,
    'America/Anchorage',
    'Delta Junction, AK 99737',
    'US'
  );
  const events = calendar({
    start: new Date(2022, 4, 13),
    end: new Date(2022, 4, 20),
    omer: true,
    candlelighting: true,
    location,
    noHolidays: true,
  }).filter(ev => ev.hasFlag('OMER_COUNT'));
  const alarms = events.map(ev => {
    const alarm = ev.alarm && ev.alarm instanceof Date && ev.alarm.toISOString();
    return {dt: gregDtString(ev), alarm: alarm};
  });
  const expected = [
    {dt: '5/13/2022', alarm: '2022-05-13T08:41:45.000Z'},
    {dt: '5/14/2022', alarm: '2022-05-14T08:52:15.000Z'},
    {dt: '5/15/2022', alarm: '2022-05-15T09:05:43.000Z'},
    {dt: '5/16/2022', alarm: '2022-05-16T09:35:23.000Z'},
    {dt: '5/17/2022', alarm: undefined},
    {dt: '5/18/2022', alarm: undefined},
    {dt: '5/19/2022', alarm: undefined},
    {dt: '5/20/2022', alarm: undefined},
  ];
  expect(alarms).toEqual(expected);
});

test('ykk-only', () => {
  const events = calendar({
    yomKippurKatan: true,
    noHolidays: true,
    year: 5782,
    isHebrewYear: true,
  });
  expect(events).toHaveLength(9);
  const ev = events[0];
  expect(ev).toBeInstanceOf(YomKippurKatanEvent);
  expect(ev.url()).toBeUndefined();
  expect(ev.memo).toBe(
    'Minor Day of Atonement on the day preceeding Rosh Chodesh Kislev'
  );
  expect(ev.render('en')).toBe('Yom Kippur Katan Kislev');
  expect(ev.render('he')).toBe('יוֹם כִּפּוּר קָטָן כִּסְלֵו');
});

test('ykk with location copies attributes from src', () => {
  const dt = new Date(2025, 1, 27);
  const events = calendar({
    start: dt,
    end: dt,
    yomKippurKatan: true,
    noHolidays: true,
    location: Location.lookup('Providence'),
    candlelighting: true,
  });
  const actual = events.map(eventISODateDesc);
  const expected = [
    {date: '2025-02-27', desc: 'Fast begins'},
    {date: '2025-02-27', desc: 'Yom Kippur Katan Adar'},
    {date: '2025-02-27', desc: 'Fast ends'},
  ];
  expect(actual).toEqual(expected);
  // Yom Kippur Katan is a minor fast; in the Diaspora it ends at tzeit 7.083
  const fastEnds = events[2] as TimedEvent;
  expect(fastEnds.getDesc()).toBe('Fast ends');
  expect(fastEnds.eventTimeStr).toBe('18:08');
  const ev = events[1];
  expect(ev).toBeInstanceOf(FastDayEvent);
  expect(ev.url()).toBeUndefined();
  expect(ev.memo).toBe(
    'Minor Day of Atonement on the day preceeding Rosh Chodesh Adar'
  );
  expect(ev.render('en')).toBe('Yom Kippur Katan Adar');
  expect(ev.render('he')).toBe('יוֹם כִּפּוּר קָטָן אֲדָר');
});

test('behab is omitted by default', () => {
  const events = calendar({
    year: 5784,
    isHebrewYear: true,
  });
  const ev = events.find(ev => ev.getDesc() === "Ta'anit BeHaB");
  expect(ev).toBeUndefined();
});

test('behab-only', () => {
  const events = calendar({
    behab: true,
    noHolidays: true,
    year: 5784,
    isHebrewYear: true,
  });
  const actual = events.map(eventISODateDesc);
  const expected = [
    {date: '2023-10-23', desc: "Ta'anit BeHaB"},
    {date: '2023-10-26', desc: "Ta'anit BeHaB"},
    {date: '2023-10-30', desc: "Ta'anit BeHaB"},
    {date: '2024-05-13', desc: "Ta'anit BeHaB"},
    {date: '2024-05-16', desc: "Ta'anit BeHaB"},
    {date: '2024-05-20', desc: "Ta'anit BeHaB"},
  ];
  expect(actual).toEqual(expected);
  for (const ev of events) {
    expect(ev.flagNames()).toEqual(['MINOR_FAST', 'BEHAB']);
    expect(ev.getCategories()).toEqual(['holiday', 'fast']);
    expect(ev.url()).toBeUndefined();
  }
  expect(events[0].render('he')).toBe('תַּעֲנִית בה״ב');
  expect(events[0].render('he-x-NoNikud')).toBe('תענית בה״ב');
  expect(events[0].render('ashkenazi')).toBe('Ta’anis BeHaB');
});

test('behab mask', () => {
  const events = calendar({
    mask: flags.BEHAB,
    year: 5784,
    isHebrewYear: true,
  });
  expect(events.map(eventISODateDesc)).toEqual([
    {date: '2023-10-23', desc: "Ta'anit BeHaB"},
    {date: '2023-10-26', desc: "Ta'anit BeHaB"},
    {date: '2023-10-30', desc: "Ta'anit BeHaB"},
    {date: '2024-05-13', desc: "Ta'anit BeHaB"},
    {date: '2024-05-16', desc: "Ta'anit BeHaB"},
    {date: '2024-05-20', desc: "Ta'anit BeHaB"},
  ]);
});

test('behab skips Pesach Sheni', () => {
  const events = calendar({
    behab: true,
    noHolidays: true,
    year: 5785,
    isHebrewYear: true,
    month: 'Iyyar',
  });
  expect(events.map(eventISODateDesc)).toEqual([
    {date: '2025-05-05', desc: "Ta'anit BeHaB"},
    {date: '2025-05-08', desc: "Ta'anit BeHaB"},
    {date: '2025-05-15', desc: "Ta'anit BeHaB"},
  ]);
});

test('hallel', () => {
  expect(HebrewCalendar.hallel(new HDate(25, months.KISLEV, 5780), false)).toBe(2);
  expect(HebrewCalendar.hallel(new HDate(26, months.KISLEV, 5780), true)).toBe(2);
});

test('tachanun', () => {
  const erevRch = new HDate(29, months.CHESHVAN, 5787);
  expect(tachanun(erevRch, false)).toEqual({
    shacharit: true,
    mincha: false,
    allCongs: true,
  });
  const rch = new HDate(1, months.KISLEV, 5787);
  expect(tachanun(rch, true)).toEqual({
    shacharit: false,
    mincha: false,
    allCongs: false,
  });
});

test('year1', () => {
  const events = calendar({
    isHebrewYear: true,
    year: 1,
  });
  expect(events).toHaveLength(80);
});

test('year5786-sedrot', () => {
  const events = calendar({
    isHebrewYear: true,
    year: 5786,
    sedrot: true,
    noHolidays: true,
  });
  const actual = events.slice(0, 6).map(eventISODateDesc);
  const expected = [
    {date: '2025-09-27', desc: 'Parashat Vayeilech'},
    {date: '2025-10-04', desc: "Parashat Ha'azinu"},
    {date: '2025-10-18', desc: 'Parashat Bereshit'},
    {date: '2025-10-25', desc: 'Parashat Noach'},
    {date: '2025-11-01', desc: 'Parashat Lech-Lecha'},
    {date: '2025-11-08', desc: 'Parashat Vayera'},
  ];
  expect(actual).toEqual(expected);
});

test('mevarchim-only', () => {
  const events = calendar({
    year: 5784,
    isHebrewYear: true,
    mask: flags.SHABBAT_MEVARCHIM,
  });
  const actual = events.map(eventDateDesc);
  const expected = [
    {date: '10/14/2023', desc: 'Shabbat Mevarchim Chodesh Cheshvan'},
    {date: '11/11/2023', desc: 'Shabbat Mevarchim Chodesh Kislev'},
    {date: '12/9/2023', desc: 'Shabbat Mevarchim Chodesh Tevet'},
    {date: '1/6/2024', desc: "Shabbat Mevarchim Chodesh Sh'vat"},
    {date: '2/3/2024', desc: 'Shabbat Mevarchim Chodesh Adar I'},
    {date: '3/9/2024', desc: 'Shabbat Mevarchim Chodesh Adar II'},
    {date: '4/6/2024', desc: 'Shabbat Mevarchim Chodesh Nisan'},
    {date: '5/4/2024', desc: 'Shabbat Mevarchim Chodesh Iyyar'},
    {date: '6/1/2024', desc: 'Shabbat Mevarchim Chodesh Sivan'},
    {date: '6/29/2024', desc: 'Shabbat Mevarchim Chodesh Tamuz'},
    {date: '8/3/2024', desc: 'Shabbat Mevarchim Chodesh Av'},
    {date: '8/31/2024', desc: 'Shabbat Mevarchim Chodesh Elul'},
  ];
  expect(actual).toEqual(expected);
});

test('Shabbat Mevarchim follows hour12 and locale', () => {
  const dt = new Date(2011, 4, 28);
  const events = calendar({
    start: dt,
    end: dt,
    shabbatMevarchim: true,
    hour12: true,
  });
  expect(events).toHaveLength(1);
  expect(events[0].memo).toBe('Molad Sivan: Wednesday, 2:12pm and 10 chalakim');

  const events2 = calendar({
    start: dt,
    end: dt,
    shabbatMevarchim: true,
    hour12: false,
  });
  expect(events2).toHaveLength(1);
  expect(events2[0].memo).toBe('Molad Sivan: Wednesday, 14:12 and 10 chalakim');

  const events3 = calendar({
    start: dt,
    end: dt,
    shabbatMevarchim: true,
    locale: 'he-x-NoNikud',
  });
  expect(events3).toHaveLength(1);
  expect(events3[0].memo).toBe(
    'מולד הלבנה סיון יהיה ביום רביעי בשבוע, בשעה 14 בצהריים, ו-12 דקות ו-10 חלקים'
  );
});

test('Eruv Tavshilin', () => {
  expect(HebrewCalendar.eruvTavshilin(new HDate(13, 'Nisan', 5782), false)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(14, 'Nisan', 5782), false)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(15, 'Nisan', 5782), false)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(20, 'Nisan', 5782), false)).toBe(
    true
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(20, 'Nisan', 5782), true)).toBe(
    true
  );

  expect(HebrewCalendar.eruvTavshilin(new HDate(13, 'Nisan', 5785), true)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(14, 'Nisan', 5785), true)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(15, 'Nisan', 5785), true)).toBe(
    false
  );

  expect(HebrewCalendar.eruvTavshilin(new HDate(20, 'Nisan', 5783), false)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(20, 'Nisan', 5783), true)).toBe(
    false
  );

  expect(HebrewCalendar.eruvTavshilin(new HDate(5, 'Sivan', 5785), false)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(5, 'Sivan', 5785), true)).toBe(
    false
  );

  expect(HebrewCalendar.eruvTavshilin(new HDate(5, 'Sivan', 5786), false)).toBe(
    true
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(5, 'Sivan', 5786), true)).toBe(
    true
  );

  expect(HebrewCalendar.eruvTavshilin(new HDate(19, 'Cheshvan', 5785), false)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(19, 'Cheshvan', 5785), true)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(20, 'Cheshvan', 5785), false)).toBe(
    false
  );
  expect(HebrewCalendar.eruvTavshilin(new HDate(20, 'Cheshvan', 5785), true)).toBe(
    false
  );
});

test('yikzor', () => {
  const options: CalOptions = {
    isHebrewYear: true,
    year: 5786,
    noHolidays: true,
    yizkor: true,
    il: true,
  };
  const events = calendar(options);
  expect(events).toHaveLength(4);
  const summarize = (ev: Event) => {
    const date = isoDateString(ev.greg());
    return {date, desc: ev.getDesc(), l: (ev as any).linkedEvent.getDesc()};
  };
  const actualIL = events.map(summarize);
  const expectedIL = [
    {date: '2025-10-02', desc: 'Yizkor', l: 'Yom Kippur'},
    {date: '2025-10-14', desc: 'Yizkor', l: 'Shmini Atzeret'},
    {date: '2026-04-08', desc: 'Yizkor', l: 'Pesach VII'},
    {date: '2026-05-22', desc: 'Yizkor', l: 'Shavuot'},
  ];
  expect(actualIL).toEqual(expectedIL);

  options.il = false;
  const diaspora = calendar(options);
  expect(diaspora).toHaveLength(4);
  const actualD = diaspora.map(summarize);
  const expectedD = [
    {date: '2025-10-02', desc: 'Yizkor', l: 'Yom Kippur'},
    {date: '2025-10-14', desc: 'Yizkor', l: 'Shmini Atzeret'},
    {date: '2026-04-09', desc: 'Yizkor', l: 'Pesach VIII'},
    {date: '2026-05-23', desc: 'Yizkor', l: 'Shavuot II'},
  ];
  expect(actualD).toEqual(expectedD);
  const ev = diaspora[0];
  expect(ev.render('en')).toBe('Yizkor');
  expect(ev.render('he')).toBe('יִזְכּוֹר');
  expect(ev.render('he-x-NoNikud')).toBe('יזכור');
  expect(ev.getCategories()).toEqual(['yizkor']);
});

test('getBirthdayOrAnniversary', () => {
  const dt = new Date(1978, 5, 8);
  const hd = HebrewCalendar.getBirthdayOrAnniversary(5760, dt);
  expect(hd).toBeDefined();
  expect(hd!.toString()).toBe('3 Sivan 5760');
  const hd2 = HebrewCalendar.getBirthdayOrAnniversary(5730, dt);
  expect(hd2).toBeUndefined();
});

test('getYahrzeit', () => {
  const dt = new Date(1995, 10, 24);
  const hd = HebrewCalendar.getYahrzeit(5760, dt);
  expect(hd).toBeDefined();
  expect(hd!.toString()).toBe('1 Kislev 5760');
  const hd2 = HebrewCalendar.getYahrzeit(5750, dt);
  expect(hd2).toBeUndefined();
});

test('getHolidaysForYearArray', () => {
  const holidays = HebrewCalendar.getHolidaysForYearArray(5781, false);
  expect(Array.isArray(holidays)).toBe(true);
  expect(holidays).toHaveLength(99);
});

test('getHolidaysOnDate', () => {
  const holidays = getHolidaysOnDate(new Date(2020, 4, 29), false);
  expect(holidays).toBeDefined();
  expect(Array.isArray(holidays)).toBe(true);
  expect(holidays!).toHaveLength(1);
  expect(holidays![0].render('en')).toBe('Shavuot I');
});

test('getSedra', () => {
  const sedra = getSedra(5781, false);
  const parsha = sedra.lookup(new HDate(13, 'Cheshvan', 5781)).parsha;
  expect(parsha).toEqual(['Lech-Lecha']);
});
