# Formula One Summary Card

[![HACS Default](https://img.shields.io/badge/HACS-Default-41BDF5.svg)](https://hacs.xyz/)
[![GitHub release](https://img.shields.io/github/v/release/HappyManuDev/Formula-one-summary-card)](https://github.com/HappyManuDev/Formula-one-summary-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A [Home Assistant](https://www.home-assistant.io/) Lovelace card that summarises the **Formula 1 season** and adapts to the calendar: countdown to the next Grand Prix, live schedule during the race weekend, podium after the race, and the mathematical state of the **title fight**.

|                                                                              Next Grand Prix                                                                              |                                                                           Race weekend                                                                            |
| :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| ![Countdown to the next Grand Prix, title fight and standings](https://raw.githubusercontent.com/HappyManuDev/Formula-one-summary-card/main/docs/images/preview-week.png) |    ![Race weekend schedule with a live session](https://raw.githubusercontent.com/HappyManuDev/Formula-one-summary-card/main/docs/images/preview-weekend.png)     |
|                                                                                **Results**                                                                                |                                                                          **Off-season**                                                                           |
|  ![Podium, race highlights and clinched title, in French](https://raw.githubusercontent.com/HappyManuDev/Formula-one-summary-card/main/docs/images/preview-results.png)   | ![Season champion and final standings, in French](https://raw.githubusercontent.com/HappyManuDev/Formula-one-summary-card/main/docs/images/preview-offseason.png) |

> [!NOTE]
> **Early version (0.x).** Options may still change before 1.0. Feedback is welcome in the [issues](https://github.com/HappyManuDev/Formula-one-summary-card/issues).

---

## Table of contents

- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Data source](#data-source)
  - [Jolpica API (default)](#jolpica-api-default)
  - [Home Assistant sensors (optional)](#home-assistant-sensors-optional)
- [Configuration](#configuration)
- [Layouts](#layouts)
- [Starting grid](#starting-grid)
- [Title fight](#title-fight)
- [Spoiler protection](#spoiler-protection)
- [Styling](#styling)
- [Localization](#localization)
- [Troubleshooting / FAQ](#troubleshooting--faq)
- [Development](#development)
- [Contributing](#contributing)
- [Credits](#credits)
- [License](#license)

---

## Features

- 🗓️ **Automatic layouts**: next Grand Prix, race weekend, results and off-season. The card switches by itself following the calendar.
- ⏱️ **Countdowns**: to the race start and to the next session, refreshed every minute.
- 🔴 **Live schedule**: during the weekend, every session (practice, sprint, qualifying, race) is shown as finished, live, or with its countdown.
- 🚦 **Starting grid**: between the qualifying and the race, the qualifying order with the pole time and the gaps replaces the standings.
- 🏆 **Podium and highlights**: top three with team colors, fastest lap, biggest climb from the grid, retirements.
- 🧮 **Title fight**: points still available, drivers still in contention, match point at the next event and clinched title, with the 2026 points system.
- 🙈 **Spoiler protection**: watching the race later? The results stay blurred until you tap the card, or for a delay you choose.
- 📊 **Championship standings**: with team colors and gap to the leader.
- 🕐 **Respects your profile**: dates and times follow your Home Assistant language, 12 h / 24 h clock and time zone.
- 🌍 **Localized**: English and French.
- 🖱️ **Visual editor**: every option can be set without writing YAML.
- 🔌 **No setup**: the card fetches the free [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) by itself, more often on race weekends. No sensor, no `configuration.yaml`, no API key.
- ⚡ **Lightweight**: about 20 kB gzipped, and only a few API requests per day outside race weekends.

---

## Requirements

- Home Assistant **2024.8** or newer.
- A browser with Internet access, to reach `api.jolpi.ca`. Or, if you prefer, the [Home Assistant sensors](#home-assistant-sensors-optional).

---

## Installation

### HACS (recommended)

The card is available in the default HACS store: no repository to add.

[![Open your Home Assistant instance and open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=HappyManuDev&repository=Formula-one-summary-card&category=plugin)

1. Click the button above, or open **HACS** in Home Assistant and search for **Formula One Summary Card**.
2. Open it and click **Download**.
3. **Reload your browser** (clear the cache if needed).

<details>
<summary>The card does not show up in the HACS search?</summary>

Add the repository by hand as a custom repository:

1. Open **HACS** in Home Assistant.
2. Click the **⋮** menu (top right) → **Custom repositories**.
3. Repository: `https://github.com/HappyManuDev/Formula-one-summary-card`. Type: **Dashboard**. Click **Add**.
4. Search for **Formula One Summary Card** in HACS, open it and click **Download**.
5. **Reload your browser** (clear the cache if needed).

</details>

### Manual

1. Download `formula-one-summary-card.js` from the [latest release](https://github.com/HappyManuDev/Formula-one-summary-card/releases/latest).
2. Copy it to `<config>/www/formula-one-summary-card.js`.
3. Add the resource in **Settings → Dashboards → ⋮ → Resources → Add resource**. URL: `/local/formula-one-summary-card.js`. Type: **JavaScript module**.
4. Reload your browser.

To check that the card is loaded, open the browser console: a `FORMULA ONE SUMMARY CARD vX.Y.Z` banner is printed.

Then add the card to a dashboard: that's it.

---

## Data source

### Jolpica API (default)

By default (`source: api`), the card fetches the [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) straight from your browser. Nothing to set up.

The answers are cached in the browser (`localStorage`): every card and every tab of the same browser share them, and a reload does not query the API again. How often the data is refreshed follows the calendar:

| When                                                                                                               | Refresh           |
| ------------------------------------------------------------------------------------------------------------------ | ----------------- |
| Between race weekends                                                                                              | every 3 hours     |
| Race weekend, from 24 hours before the first session                                                               | every 30 minutes  |
| After the qualifying (up to 3 h), the sprint (up to 2 h) or the race (up to 12 h), until the results are published | every 5 minutes   |
| Season calendar (only used for the title fight)                                                                    | every 12 hours    |
| After a failed request                                                                                             | retry after 5 min |

Countdowns and live sessions do not depend on these refreshes: the card computes them from the session times every minute (`update_interval`). Practice results are not shown by the card, so they are not awaited. The qualifying is only fetched between its end and the start of the race, for the [starting grid](#starting-grid).

That is a few requests per day and per browser, far below the Jolpica limit of about 500 requests per hour. If the API cannot be reached, the card keeps showing the last data it received.

### Home Assistant sensors (optional)

Prefer that Home Assistant fetches the data, once for every dashboard? Or need the F1 data in automations? Create the [RESTful sensors](https://www.home-assistant.io/integrations/sensor.rest/) and set `source: sensors`:

1. Copy [`examples/f1-sensors.yaml`](examples/f1-sensors.yaml) into a [package](https://www.home-assistant.io/docs/configuration/packages/), or paste its `rest:` block into `configuration.yaml`.
2. Restart Home Assistant.
3. Check that `sensor.f1_next_race`, `sensor.f1_last_results`, `sensor.f1_driver_standings`, `sensor.f1_schedule` and `sensor.f1_qualifying` exist in **Developer tools → States**. The qualifying sensor is optional: without it, the card shows the standings instead of the starting grid.

> [!TIP]
> These sensors have large attributes (full results, standings and schedule). Exclude them from the recorder, as shown at the end of the example file, to keep your database small and avoid a warning in the logs.

#### Refresh intervals

The example file refreshes the sensors slowly on purpose:

| Sensor                       | `scan_interval` | Why                                                                            |
| ---------------------------- | --------------- | ------------------------------------------------------------------------------ |
| `sensor.f1_next_race`        | `21600` (6 h)   | The next race and its session times only change once per Grand Prix weekend.   |
| `sensor.f1_last_results`     | `21600` (6 h)   | Results change once per race, a few hours after the finish.                    |
| `sensor.f1_driver_standings` | `21600` (6 h)   | Standings change after a sprint or a Grand Prix only.                          |
| `sensor.f1_schedule`         | `86400` (24 h)  | The season calendar almost never changes. It is only used for the title fight. |
| `sensor.f1_qualifying`       | `21600` (6 h)   | The qualifying changes once per Grand Prix weekend.                            |

Earlier versions refreshed every hour (every 6 hours for the schedule). It worked, but most of these requests returned the same data:

- **Fewer requests to Jolpica.** The API is free, run by volunteers and limited to about 500 requests per hour. It is shared by every user, so polling it more than needed is not polite.
- **Less work for Home Assistant.** These sensors carry large attributes: every refresh parses several kB of JSON, and writes a new state if the recorder is not excluded.
- **No visible impact on the card.** Countdowns and live sessions are computed in the browser from the session times, and refreshed every minute by the card itself (`update_interval`). They do not depend on how often the sensors are polled.

The only drawback: results and standings can show up to 6 hours after Jolpica publishes them. If you want them sooner on race days, refresh them yourself, for example with this automation:

```yaml
automation:
  - alias: Refresh F1 results on race weekends
    triggers:
      - trigger: time_pattern
        minutes: 0
    conditions:
      - condition: time
        weekday: [sat, sun, mon]
    actions:
      - action: homeassistant.update_entity
        target:
          entity_id:
            - sensor.f1_last_results
            - sensor.f1_driver_standings
            - sensor.f1_qualifying
```

You can of course set any `scan_interval` you like; the card works the same.

---

## Configuration

Edit a dashboard, click **Add card** and search for **Formula One Summary Card**. Every option is available in the visual editor, which only saves the options you changed.

### Minimal configuration

```yaml
type: custom:formula-one-summary-card
```

Nothing else is needed: the card fetches the Jolpica API by itself.

### Full example

```yaml
type: custom:formula-one-summary-card
source: sensors
mode: auto
show_title_fight: true
show_standings: true
standings_rows: 10
show_grid: true
update_interval: 60
spoiler_protection: true
spoiler_hours: 6
next_race_entity: sensor.f1_next_race
last_results_entity: sensor.f1_last_results
standings_entity: sensor.f1_driver_standings
schedule_entity: sensor.f1_schedule
qualifying_entity: sensor.f1_qualifying
tap_action:
  action: navigate
  navigation_path: /lovelace/f1
```

### Options

| Option                | Type                                                        | Default                      | Description                                                                                                            |
| --------------------- | ----------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `type`                | string                                                      | **required**                 | `custom:formula-one-summary-card`                                                                                      |
| `source`              | `api` \| `sensors`                                          | `api`                        | Where the data comes from. See [Data source](#data-source). The `*_entity` options only apply to `sensors`.            |
| `mode`                | `auto` \| `week` \| `weekend` \| `results` \| `off`         | `auto`                       | Layout. `auto` follows the calendar, the other values force a layout (handy for testing).                              |
| `show_title_fight`    | boolean                                                     | `true`                       | Show the [title fight](#title-fight) block.                                                                            |
| `show_standings`      | boolean                                                     | `true`                       | Show the drivers' championship standings.                                                                              |
| `standings_rows`      | number (1–30)                                               | 5 or 3                       | Drivers shown in the standings and on the starting grid. By default 5 in the week and off-season layouts, 3 otherwise. |
| `show_grid`           | boolean                                                     | `true`                       | Show the [starting grid](#starting-grid) between the qualifying and the race, in place of the standings.               |
| `update_interval`     | number (10–3600)                                            | `60`                         | Refresh interval of countdowns and live sessions, in seconds.                                                          |
| `spoiler_protection`  | boolean                                                     | `false`                      | Blur the results after a race until you tap the card. See [Spoiler protection](#spoiler-protection).                   |
| `spoiler_hours`       | number (0–168)                                              | `6`                          | Hours after the end of the race after which the results show by themselves.                                            |
| `next_race_entity`    | string                                                      | `sensor.f1_next_race`        | Next race sensor.                                                                                                      |
| `last_results_entity` | string                                                      | `sensor.f1_last_results`     | Last race results sensor.                                                                                              |
| `standings_entity`    | string                                                      | `sensor.f1_driver_standings` | Driver standings sensor.                                                                                               |
| `schedule_entity`     | string                                                      | `sensor.f1_schedule`         | Season schedule sensor, used by the title fight.                                                                       |
| `qualifying_entity`   | string                                                      | `sensor.f1_qualifying`       | Qualifying sensor, used by the starting grid. Optional.                                                                |
| `tap_action`          | [action](https://www.home-assistant.io/dashboards/actions/) | `action: none`               | Action on tap. `more-info` opens the next race sensor.                                                                 |
| `hold_action`         | [action](https://www.home-assistant.io/dashboards/actions/) | `action: none`               | Action on long press (500 ms).                                                                                         |

An invalid option shows a clear error message in the dashboard instead of the card.

---

## Layouts

With `mode: auto`, the card picks its layout from the race calendar:

| Layout              | When                                                  | Content                                                                              |
| ------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Results**         | Up to 50 hours after the start of the last race       | Podium, fastest lap, biggest climb, retirements, standings, next race                |
| **Race weekend**    | From 24 hours before the first session of the next GP | Session schedule with finished / live / countdown status, standings or starting grid |
| **Next Grand Prix** | The rest of the season                                | Countdown to the race start, first session, standings                                |
| **Off-season**      | No next race in the calendar                          | Champion, last race winner, final standings                                          |

Session times use approximate durations (60 minutes for practice, qualifying and sprint, 45 for sprint qualifying, 120 for the race) to show a session as live.

---

## Starting grid

![Starting grid after the qualifying, in French](https://raw.githubusercontent.com/HappyManuDev/Formula-one-summary-card/main/docs/images/preview-grid.png)

During the race weekend, once the qualifying classification is published, the card shows the **starting grid** in place of the championship standings, until the race starts. The pole sitter shows their pole time, the other Q3 drivers their gap to it, and the drivers knocked out in Q1 or Q2 their best time in that session.

The grid is **provisional**: the API gives the qualifying order, without the grid penalties applied by the stewards before the race. Only the Grand Prix grid is shown, not the sprint grid.

It shows as many drivers as the standings (`standings_rows`, 3 by default in this layout). Set `show_grid: false` to keep the standings instead.

---

## Title fight

The title fight block uses the **2026 points system**: 25 points for a Grand Prix win, 8 for a sprint win, no fastest lap point. It shows:

- the **points still available** and the remaining Grands Prix and sprints;
- the drivers **still in contention**, with their gap to the leader;
- a **match point** when the leader can clinch the title at the next event, with the lead they need after that weekend;
- a **champion** banner, and a 🏆 tag in the header, as soon as the title is mathematically decided.

The tie-break on number of wins is not taken into account: a tie on points is never shown as clinched.

---

## Spoiler protection

Watching the Grand Prix later? With `spoiler_protection: true`, the card hides everything that gives the result away from the start of the race: podium, race highlights, standings and title fight are blurred and lose their team colors, and the "Title decided" tag is hidden. The name and date of the Grand Prix stay visible.

![Results hidden behind a blurred veil, in French](https://raw.githubusercontent.com/HappyManuDev/Formula-one-summary-card/main/docs/images/preview-spoiler.png)

- **Tap the veil** to show the results. The card remembers it for that race, on this browser, and the tap does not trigger the card's `tap_action`.
- **Or wait**: the results show by themselves `spoiler_hours` after the end of the race, estimated 2 hours after the start (6 hours by default).

The protection also covers the last race of the season, whose champion the off-season layout would otherwise reveal, and the [starting grid](#starting-grid), which gives the qualifying away: it stays blurred under a "Grid hidden" veil from the start of the qualifying until `spoiler_hours` after its end (estimated 1 hour after the start). Revealing the grid does not reveal the race.

To hide the results again on a browser, run `localStorage.removeItem('formula-one-summary-card:revealed')` in its developer console and reload the page.

---

## Styling

The card follows your Home Assistant theme for texts, background and dividers. The header color can be changed with CSS variables, in a theme or with [card-mod](https://github.com/thomasloven/lovelace-card-mod):

| Variable                   | Default   | Applies to                                      |
| -------------------------- | --------- | ----------------------------------------------- |
| `--f1sc-accent-color`      | `#e10600` | Header, live session pill, countdown background |
| `--f1sc-accent-dark-color` | `#9e0400` | End of the header gradient                      |

```yaml
card_mod:
  style: |
    :host {
      --f1sc-accent-color: #00594f;
      --f1sc-accent-dark-color: #003b34;
    }
```

---

## Localization

The card uses the language of your Home Assistant profile.

| Language | Code |
| -------- | ---- |
| English  | `en` |
| French   | `fr` |

Race and circuit names come from the API, in English. To add a language, see [CONTRIBUTING.md](CONTRIBUTING.md#adding-a-language).

---

## Troubleshooting / FAQ

**"Entity not found: sensor.f1_next_race"**: with `source: sensors`, the sensors are missing. Create them as described in [Home Assistant sensors](#home-assistant-sensors-optional), set the `*_entity` options if your sensors have other names, or remove `source: sensors` to use the API directly.

**"Could not reach the Jolpica API"**: the browser could not reach `api.jolpi.ca` (no Internet access, firewall, ad blocker, or the API is down). The card retries every 5 minutes. Details are in the browser console.

**The flags show as two letters (US, BR…)**: Windows does not include flag emojis. This is a limitation of the operating system, not of the card.

**The data is late after a race**: Jolpica publishes the results a little while after the race. With the API source, the card checks every 5 minutes after the race. With sensors, they refresh every 6 hours: refresh them right away with the `homeassistant.update_entity` action, or automate it, see [Refresh intervals](#refresh-intervals).

**A session is shown at the wrong time**: times are converted to the time zone of your Home Assistant profile (**Profile → Time zone**: browser or server).

---

## Development

```bash
npm install
npm test             # unit tests (Vitest)
npm run lint         # ESLint
npm run build        # type check and production bundle in dist/
npm run dev          # rebuild on change
npm run screenshots  # README images, needs Chrome
```

| Path                   | Content                                                                |
| ---------------------- | ---------------------------------------------------------------------- |
| `src/f1/`              | Pure functions: sensor data, sessions, layout, title fight, race facts |
| `src/render/blocks.ts` | Lit templates of each block                                            |
| `src/editor.ts`        | Visual editor                                                          |
| `src/localize/`        | Translations                                                           |
| `test/fixtures/`       | Real Jolpica API answers used by the tests and the screenshots         |

---

## Contributing

Bug reports, translations and features are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Credits

- F1 data from the [Jolpica F1 API](https://github.com/jolpica/jolpica-f1).
- Built with [Lit](https://lit.dev/).

This project is unofficial and is not associated in any way with the Formula 1 companies. F1, FORMULA ONE, FORMULA 1 and related marks are trade marks of Formula One Licensing B.V.

---

## License

[MIT](LICENSE)
