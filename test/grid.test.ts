import { describe, expect, it } from 'vitest';

import { API_REFRESH_MS } from '../src/const';
import { qualifyingInterval } from '../src/f1/api';
import { buildF1Data } from '../src/f1/data';
import { gridTime, lapTime, startingGrid } from '../src/f1/grid';
import { qualifyingSpoilerWindow } from '../src/f1/spoiler';
import { makeData, NEXT_RACE, NEXT_RACE_START, QUALIFYING, QUALIFYING_START } from './helpers';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const at = (date: Date, offset = 0) => new Date(date.getTime() + offset);
const QUALIFYING_END = at(QUALIFYING_START, HOUR);

describe('qualifying data', () => {
  it('is sorted by position', () => {
    const qualifying = QUALIFYING();
    qualifying.QualifyingResults!.reverse();
    const codes = makeData({ qualifying }).qualifyingResults.map((result) => result.Driver.code);
    expect(codes.slice(0, 3)).toEqual(['ANT', 'VER', 'RUS']);
    expect(codes).toHaveLength(22);
  });

  it('is ignored when it belongs to another race', () => {
    const qualifying = { ...QUALIFYING(), round: '20' };
    expect(makeData({ qualifying }).qualifyingResults).toEqual([]);
    expect(buildF1Data(NEXT_RACE()).qualifyingResults).toEqual([]);
  });
});

describe('startingGrid', () => {
  const data = makeData({ qualifying: QUALIFYING() });

  it('shows the qualifying order until the race starts', () => {
    expect(startingGrid(data, at(QUALIFYING_END, 2 * HOUR))).toHaveLength(22);
    expect(startingGrid(data, NEXT_RACE_START)).toEqual([]);
  });

  it('is empty before the qualifying is published', () => {
    expect(startingGrid(makeData(), QUALIFYING_END)).toEqual([]);
  });
});

describe('lapTime', () => {
  it.each([
    ['1:33.893', 93_893],
    ['59.5', 59_500],
    ['', undefined],
    ['DNF', undefined],
    [undefined, undefined],
  ])('%s', (time, ms) => {
    expect(lapTime(time)).toBe(ms);
  });
});

describe('gridTime', () => {
  const grid = makeData({ qualifying: QUALIFYING() }).qualifyingResults;
  const pole = grid[0];
  const byCode = (code: string) => grid.find((result) => result.Driver.code === code)!;

  it('shows the pole time, then the gap to it in Q3', () => {
    expect(gridTime(pole, pole)).toBe('1:33.893');
    expect(gridTime(byCode('VER'), pole)).toBe('+0.258');
    expect(gridTime(byCode('COL'), pole)).toBe('+1.421');
  });

  it('shows the best time of the last session reached when knocked out', () => {
    expect(gridTime(byCode('LEC'), pole)).toBe('1:35.197');
    expect(gridTime(byCode('BEA'), pole)).toBe('1:48.005');
  });

  it('gives nothing without a time', () => {
    expect(gridTime({ Driver: { familyName: 'Nobody' } }, pole)).toBeUndefined();
  });
});

describe('qualifyingSpoilerWindow', () => {
  const data = makeData();

  it('starts with the qualifying and lasts the chosen delay after its end', () => {
    expect(qualifyingSpoilerWindow(data, at(QUALIFYING_START, -MINUTE), 6)).toBeUndefined();
    const window = qualifyingSpoilerWindow(data, at(QUALIFYING_END, HOUR), 6);
    expect(window?.until).toEqual(at(QUALIFYING_END, 6 * HOUR));
    expect(window?.key).toBe(`qualifying:${QUALIFYING_START.toISOString()}`);
    expect(qualifyingSpoilerWindow(data, at(QUALIFYING_END, 6 * HOUR), 6)).toBeUndefined();
  });
});

describe('qualifyingInterval', () => {
  const waiting = makeData();
  const published = makeData({ qualifying: QUALIFYING() });

  it.each([
    ['before the end of the qualifying', waiting, at(QUALIFYING_END, -MINUTE), undefined],
    ['until the classification is published', waiting, QUALIFYING_END, API_REFRESH_MS.results],
    ['when it is very late', waiting, at(QUALIFYING_END, 4 * HOUR), API_REFRESH_MS.weekend],
    ['once published', published, at(QUALIFYING_END, HOUR), API_REFRESH_MS.weekend],
    ['after the race start', published, NEXT_RACE_START, undefined],
  ])('%s', (_, data, now, interval) => {
    expect(qualifyingInterval(data, now)).toBe(interval);
  });
});
