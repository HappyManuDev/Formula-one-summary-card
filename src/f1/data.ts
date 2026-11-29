import type { HomeAssistant } from '../ha-types';
import type { ResolvedConfig } from '../types';
import type {
  DriverStanding,
  F1Data,
  LastRace,
  QualifiedRace,
  QualifyingResult,
  Race,
  RaceResult,
  Schedule,
  Standings,
} from './types';

const attributes = <T>(hass: HomeAssistant, entityId: string): T =>
  (hass.states[entityId]?.attributes ?? {}) as T;

const hasDriver = (item: unknown): boolean =>
  typeof (item as { Driver?: { familyName?: unknown } } | null)?.Driver?.familyName === 'string';

const arrayOf = <T>(value: unknown, keep: (item: unknown) => boolean): T[] =>
  Array.isArray(value) ? (value.filter(keep) as T[]) : [];

/** Reads the F1 sensors. Missing or malformed data gives empty values, never an error. */
export function readF1Data(hass: HomeAssistant, config: ResolvedConfig): F1Data {
  return buildF1Data(
    attributes<Race>(hass, config.next_race_entity),
    attributes<LastRace>(hass, config.last_results_entity),
    attributes<Standings>(hass, config.standings_entity),
    attributes<Schedule>(hass, config.schedule_entity),
    attributes<QualifiedRace>(hass, config.qualifying_entity),
  );
}

/** Card data from the Jolpica objects (sensor attributes or API answers). */
export function buildF1Data(
  next: Race = {},
  last: LastRace = {},
  standings: Standings = {},
  schedule: Schedule = {},
  qualifying: QualifiedRace = {},
): F1Data {
  // The qualifying of an earlier race (stale cache or sensor) is ignored.
  const sameRace =
    !!qualifying.round && qualifying.round === next.round && qualifying.season === next.season;
  return {
    next,
    last,
    standings,
    schedule,
    qualifying,
    results: arrayOf<RaceResult>(last.Results, hasDriver),
    // The API does not always list the drivers in order.
    qualifyingResults: sameRace
      ? arrayOf<QualifyingResult>(qualifying.QualifyingResults, hasDriver).sort(
          (a, b) => toNumber(a.position) - toNumber(b.position),
        )
      : [],
    driverStandings: arrayOf<DriverStanding>(standings.DriverStandings, hasDriver),
    races: arrayOf<Race>(schedule.Races, (race) => !!race && typeof race === 'object'),
  };
}

/** Short driver label: three-letter code when known, family name otherwise. */
export const driverCode = (driver: { code?: string; familyName: string }): string =>
  driver.code || driver.familyName;

export const fullName = (driver: { givenName?: string; familyName: string }): string =>
  [driver.givenName, driver.familyName].filter(Boolean).join(' ');

export const toNumber = (value: string | undefined): number => {
  const number = parseFloat(value ?? '');
  return Number.isFinite(number) ? number : 0;
};
