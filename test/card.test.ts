import { afterEach, describe, expect, it, vi } from 'vitest';

import { CARD_TAG } from '../src/const';
import '../src/formula-one-summary-card';
import type { FormulaOneSummaryCard } from '../src/formula-one-summary-card';
import type { HomeAssistant } from '../src/ha-types';
import {
  FIRST_PRACTICE,
  LAST_RACE_START,
  makeHass,
  NEXT_RACE_START,
  QUALIFYING,
  QUALIFYING_START,
  STANDINGS,
} from './helpers';

const HOUR = 3_600_000;

async function renderCard(
  hass: HomeAssistant,
  now: Date,
  config: Record<string, unknown> = {},
): Promise<{ card: FormulaOneSummaryCard; text: string; root: ShadowRoot }> {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  const card = document.createElement(CARD_TAG) as FormulaOneSummaryCard;
  card.setConfig({ type: `custom:${CARD_TAG}`, source: 'sensors', ...config });
  card.hass = hass;
  document.body.appendChild(card);
  await card.updateComplete;
  const root = card.shadowRoot!;
  const text = (root.textContent ?? '').replace(/\s+/g, ' ');
  return { card, text, root };
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('card', () => {
  it('registers itself in the card picker', () => {
    expect(customElements.get(CARD_TAG)).toBeDefined();
    expect(window.customCards?.some((card) => card.type === CARD_TAG)).toBe(true);
  });

  it('warns when the next race sensor is missing', async () => {
    const { text } = await renderCard(makeHass({ next: null }, 'en'), LAST_RACE_START);
    expect(text).toContain('Entity not found: sensor.f1_next_race');
  });

  it('shows the results after a race', async () => {
    const { text, root } = await renderCard(
      makeHass(),
      new Date(LAST_RACE_START.getTime() + 3 * HOUR),
    );
    expect(root.querySelector('.tag')?.textContent).toContain('Titre joué');
    expect(text).toContain('Brazilian Grand Prix');
    expect(text).toContain('Manche 20');
    expect(root.querySelectorAll('.podium .step')).toHaveLength(3);
    expect(root.querySelector('.p1 .who')?.textContent).toBe('NOR');
    expect(text).toContain('Meilleur tour');
    expect(text).toContain('STR, BOT');
    expect(text).toContain('Kimi Antonelli, champion du monde !');
    expect(root.querySelectorAll('.row.standing')).toHaveLength(3);
    expect(text).toContain('Prochain : Las Vegas Grand Prix');
  });

  it('shows the countdown during the week', async () => {
    const { text, root } = await renderCard(
      makeHass({}, 'en'),
      new Date(NEXT_RACE_START.getTime() - 5 * 24 * HOUR),
    );
    expect(root.querySelector('.tag')?.textContent).toContain('Title decided');
    expect(text).toContain('Las Vegas Grand Prix');
    expect(text).toContain('Race start');
    expect(root.querySelector('.countdown .value')?.textContent).toBe('5d 0h');
    expect(text).toContain('First session: Practice 1');
    expect(root.querySelectorAll('.row.standing')).toHaveLength(5);
  });

  it('shows the schedule during the race weekend', async () => {
    const { root } = await renderCard(
      makeHass({}, 'en'),
      new Date(FIRST_PRACTICE.getTime() + 30 * 60_000),
    );
    const sessions = [...root.querySelectorAll('.row.session')];
    expect(sessions).toHaveLength(5);
    expect(sessions[0].querySelector('.pill.live')).not.toBeNull();
    expect(sessions[1].querySelector('.pill.next')?.textContent).toBe('in 3h 00');
  });

  it('shows the title fight while it is open', async () => {
    const standings = STANDINGS();
    standings.DriverStandings![0].points = '300';
    standings.DriverStandings![1].points = '250';
    const { text, root } = await renderCard(
      makeHass({ standings }, 'en'),
      new Date(NEXT_RACE_START.getTime() - 5 * 24 * HOUR),
    );
    expect(root.querySelector('.tag')?.textContent).toContain('Next Grand Prix');
    expect(text).toContain('75 points still available (3 Grands Prix)');
    expect(text).toContain('Still in contention: Antonelli, Verstappen');
    expect(root.querySelector('.match-point')).not.toBeNull();
  });

  it('shows the champion in the off-season', async () => {
    const { text } = await renderCard(makeHass({ next: {} }, 'en'), new Date('2026-12-20'));
    expect(text).toContain('Season 2026 is over');
    expect(text).toContain('Kimi Antonelli');
    expect(text).toContain('Last race: Brazilian Grand Prix · won by Norris');
  });

  it('can force a layout and hide blocks', async () => {
    const { root } = await renderCard(makeHass(), LAST_RACE_START, {
      mode: 'week',
      show_standings: false,
      show_title_fight: false,
    });
    expect(root.querySelector('.countdown')).not.toBeNull();
    expect(root.querySelector('.row.standing')).toBeNull();
    expect(root.querySelector('.champion')).toBeNull();
  });

  it('shows as many drivers as requested', async () => {
    const { root } = await renderCard(makeHass(), LAST_RACE_START, { standings_rows: 10 });
    expect(root.querySelectorAll('.row.standing')).toHaveLength(10);
  });

  describe('starting grid', () => {
    const evening = new Date(QUALIFYING_START.getTime() + 4 * HOUR);
    const withGrid = () => makeHass({ qualifying: QUALIFYING() });

    afterEach(() => localStorage.clear());

    it('replaces the standings between the qualifying and the race', async () => {
      const { text, root } = await renderCard(withGrid(), evening);
      const rows = [...root.querySelectorAll('.row.grid-slot')];
      expect(rows).toHaveLength(3);
      expect(root.querySelector('.row.standing')).toBeNull();
      expect(text).toContain('Grille de départ · provisoire');
      expect(rows[0].textContent).toContain('Antonelli');
      expect(rows[0].querySelector('.lap.pole')?.textContent).toBe('1:33.893');
      expect(rows[1].querySelector('.lap')?.textContent).toBe('+0.258');
    });

    it('shows as many drivers as the standings', async () => {
      const { root } = await renderCard(withGrid(), evening, { standings_rows: 22 });
      expect(root.querySelectorAll('.row.grid-slot')).toHaveLength(22);
    });

    it('gives way to the standings when turned off or once the race starts', async () => {
      const off = await renderCard(withGrid(), evening, { show_grid: false });
      expect(off.root.querySelector('.row.grid-slot')).toBeNull();
      expect(off.root.querySelectorAll('.row.standing')).toHaveLength(3);

      document.body.innerHTML = '';
      const race = await renderCard(withGrid(), new Date(NEXT_RACE_START.getTime() + 10 * 60_000));
      expect(race.root.querySelector('.row.grid-slot')).toBeNull();
    });

    it('waits for the qualifying classification', async () => {
      const { root } = await renderCard(makeHass(), evening);
      expect(root.querySelector('.row.grid-slot')).toBeNull();
      expect(root.querySelectorAll('.row.standing')).toHaveLength(3);
    });

    it('hides only the grid with the spoiler protection, until tapped', async () => {
      const { card, text, root } = await renderCard(withGrid(), evening, {
        spoiler_protection: true,
      });
      expect(root.querySelector('.spoiler.hidden .row.grid-slot')).not.toBeNull();
      expect(text).toContain('Grille masquée');
      expect(text).toContain('Affichés automatiquement dans 3 h 00');
      expect(text).toContain('Programme');

      (root.querySelector('.veil') as HTMLButtonElement).click();
      await card.updateComplete;
      expect(root.querySelector('.spoiler.hidden')).toBeNull();
    });
  });

  describe('spoiler protection', () => {
    const SPOILER = { spoiler_protection: true };
    const afterRace = new Date(LAST_RACE_START.getTime() + 3 * HOUR);

    afterEach(() => localStorage.clear());

    it('is off by default', async () => {
      const { root } = await renderCard(makeHass(), afterRace);
      expect(root.querySelector('.spoiler')).toBeNull();
    });

    it('blurs the results and hides the title fight', async () => {
      const { text, root } = await renderCard(makeHass(), afterRace, SPOILER);
      expect(root.querySelector('.spoiler.hidden .podium')).not.toBeNull();
      expect(root.querySelector('.spoiler-content')?.getAttribute('aria-hidden')).toBe('true');
      expect(root.querySelector('.champion')).toBeNull();
      expect(root.querySelector('.tag')?.textContent).toContain('Résultats');
      expect(text).toContain('Brazilian Grand Prix');
      expect(text).toContain('Résultats masqués');
      expect(text).toContain('Affichés automatiquement dans 5 h 00');
    });

    it('reveals the results on tap and remembers it for that race', async () => {
      const { card, root } = await renderCard(makeHass(), afterRace, SPOILER);
      (root.querySelector('.veil') as HTMLButtonElement).click();
      await card.updateComplete;
      expect(root.querySelector('.spoiler.hidden')).toBeNull();
      expect(root.querySelector('.champion')).not.toBeNull();

      document.body.innerHTML = '';
      const again = await renderCard(makeHass(), afterRace, SPOILER);
      expect(again.root.querySelector('.spoiler.hidden')).toBeNull();
    });

    it('does not trigger the tap action when revealing', async () => {
      const { card, root } = await renderCard(makeHass(), afterRace, {
        ...SPOILER,
        tap_action: { action: 'more-info' },
      });
      const actions: Event[] = [];
      card.addEventListener('hass-action', (event) => actions.push(event));
      const veil = root.querySelector('.veil') as HTMLButtonElement;
      veil.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      veil.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true }));
      veil.click();
      expect(actions).toHaveLength(0);
    });

    it('shows the results by themselves after the delay', async () => {
      const { root } = await renderCard(
        makeHass(),
        new Date(LAST_RACE_START.getTime() + 9 * HOUR),
        SPOILER,
      );
      expect(root.querySelector('.spoiler')).toBeNull();
      expect(root.querySelector('.champion')).not.toBeNull();
    });
  });

  it('only re-renders for its own sensors', async () => {
    const hass = makeHass();
    const { card } = await renderCard(hass, LAST_RACE_START);
    const other = { ...hass, states: { ...hass.states, 'light.kitchen': {} as never } };
    const ownSensor = {
      ...hass,
      states: { ...hass.states, 'sensor.f1_schedule': { ...hass.states['sensor.f1_schedule'] } },
    };
    const shouldUpdate = (next: HomeAssistant) =>
      (card as unknown as { shouldUpdate(c: Map<string, unknown>): boolean }).shouldUpdate.call(
        Object.assign(Object.create(card), { hass: next }),
        new Map([['hass', hass]]),
      );
    expect(shouldUpdate(other)).toBe(false);
    expect(shouldUpdate(ownSensor)).toBe(true);
  });
});
