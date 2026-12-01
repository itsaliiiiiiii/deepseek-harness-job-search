# Job radar — a “Veille emploi” (job watch) section for DeepSeek Harness

Adds a **Veille emploi** panel to DeepSeek Harness. Paste the address of a job site (or a
company careers page) and the plugin:

- extracts the candidate profile from a selection of `.tex` CVs (`CV_FR/`, `CV_EN/`) and
  shows which files were read;
- runs a web-enabled agent that explores the site, opens public offer pages and falls
  back to `site:domain` web searches when the page is blocked or paginated;
- scores every offer from 0 to 100 against the profile (skills covered, gaps, seniority,
  location) and writes a factual summary;
- filters by **period** (last day, 7 days, 30 days) and marks offers **Nouveau**
  compared with previous searches;
- pushes an offer to the **Candidatures** plugin (Career Studio) in one click, when it is
  installed.

The panel UI is in French.

![Job radar panel: a searched site, a radar sweep and offers scored against the CV](docs/preview.svg)

## Usage

1. Sidebar → **Veille emploi**.
2. Paste an address (Rekrute, Emploi.ma, LinkedIn Jobs, Indeed, a company careers page…)
   or pick a shortcut.
3. Optionally add keywords, a location, the summary language and the **period**: all
   dates, last day, 7 days or 30 days (30 days by default). Dated offers outside the
   period are dropped; an offer with no known date is kept and the panel shows how many
   are out of period.
4. **Chercher les offres**: the search runs in the background (2 to 5 minutes, one at a
   time) and you can keep working. The progress banner stays visible even when you open
   another entry of the history.
5. Filter by **Nouvelles seulement**, period or minimum score, open an offer, and click
   **Ajouter aux candidatures** to find it in Career Studio.

## What the plugin does not do

- It does not invent offers: when a page is unreachable or behind a login, it relies on
  public pages and search results and says so in the search notes.
- It never bypasses authentication and never applies on your behalf.
- Scores are model estimates, not a hiring guarantee.

## Storage and configuration

- State, history and reports: `<root>/.job-radar/state.json` and
  `<root>/.job-radar/runs/<id>/offers.json`.
- Configuration in the profile patch or in this package's `cordis.patch.yml`
  (`job-radar` entry):

| Option | Default | Meaning |
| --- | --- | --- |
| `root` | process working directory | Folder containing `CV_FR/` and `CV_EN/` |
| `maxRunMinutes` | `10` | Timeout for one search (2–45) |
| `maxOffers` | `12` | Maximum number of offers kept per search (3–25) |

## How a search works

1. The host half builds the candidate profile by reading the `.tex` files in `CV_FR/`
   and `CV_EN/` (LaTeX is stripped, the profile is capped in size and the panel shows
   which files were used).
2. A DSH agent is created with the default agent preset, the profile's default model,
   the `danger-full-access` permission preset, and a working directory under
   `<root>/.job-radar/runs/<id>/`.
3. The agent explores the site with `web_fetch`, verifies offers on their public pages,
   and writes `offers.json` in the exact shape requested by the prompt.
4. The host validates and normalises the JSON (scores clamped, URLs and dates cleaned,
   duplicates removed), merges it into `state.json`, and marks offers that were never
   seen before as **Nouveau**.

The prompt is built in `promptSearch()` in [`src/index.js`](src/index.js).

## Installation

```bash
dsh plugin --profile desktop add link:/path/to/plugins/job-radar
```

A restart may be needed after the first install; searches that were running are marked
`interrupted`. After editing panel files, just reload the Harness page (Cmd+R).

See the [repository README](../../README.md) for the expected folder layout and the
shared configuration.

## Notes

- Only public data is used; offers behind an account are described from public snippets.
- Unlike Career Studio, this plugin needs no LaTeX engine.
