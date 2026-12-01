# DeepSeek Harness — job search plugins

Two plugins that add job-search tools to [DeepSeek Harness](https://www.deepseek.com)
(DSH): one finds job offers, the other manages your applications. They read the same CV
folder, and they work together.

- **Veille emploi** (Job Radar) — paste a job-site address and get a scored shortlist.
- **Candidatures** (Career Studio) — keep track of every application and generate a
  tailored CV and cover letter.

The interface is in French. The code and this documentation are in English.

![Job radar panel: a searched site, a radar sweep and offers scored against the CV](plugins/job-radar/docs/preview.svg)

## What each plugin does

| Plugin | Sidebar entry | What it does |
| --- | --- | --- |
| [Job Radar](plugins/job-radar) | **Veille emploi** | Reads your CVs, explores a job site with a web-enabled agent, finds current offers, and scores each one from 0 to 100 against your profile. |
| [Career Studio](plugins/career-studio) | **Candidatures** | Keeps a board of your applications (status, notes, follow-up dates) and generates a CV and cover letter tailored to one offer, as LaTeX and PDF. |
| [Automations](https://github.com/syncended/deepseek-harness-automations) *(external)* | **Automations** | Runs an agent on a schedule (cron). Useful for a weekly search. Separate project, installed from npm. |

**How they work together:** find offers in **Veille emploi**, click **Ajouter aux
candidatures** to send one to **Candidatures**, then generate the documents there.

## Quick start

1. Install DeepSeek Harness and open the app.
2. Create one folder for your job search, for example `~/job-search`, and put your CVs in
   it (see [Your CV folder](#your-cv-folder)).
3. Install the two plugins (see [Installation](#installation)).
4. Tell the plugins where that folder is (see [Configuration](#configuration)).
5. Restart the app. **Veille emploi** and **Candidatures** appear in the sidebar.

## Requirements

- DeepSeek Harness with the Web UI (the desktop app, or `dsh web`).
- Node.js 22 or newer.
- A provider and model configured in DeepSeek Harness — the plugins run agents with your
  default model.
- Your CVs in LaTeX (`.tex`). PDF-only CVs are not read.
- Optional: [Tectonic](https://tectonic-typesetting.github.io/) for PDF output. Without a
  LaTeX engine, Career Studio still writes the `.tex` files, but the PDF buttons stay
  disabled. Install it with `brew install tectonic` (macOS) or `cargo install tectonic`.

## Your CV folder

Both plugins read `.tex` files from two sub-folders. Create this layout once:

```
job-search/
  CV_FR/            # French CVs: cv-*.tex, plus LM_*.tex cover letters
  CV_EN/            # English CVs: same convention
  Applications/     # created by Career Studio
  .career-studio/   # created by Career Studio (state, LaTeX cache)
  .job-radar/       # created by Job Radar (searches, results)
```

You can start with a single CV in `CV_FR/` and a copy in `CV_EN/`. The agent picks the
file closest to the offer and adapts it; it is instructed never to invent a fact.

## Installation

### From the app (recommended)

1. Download or clone this repository.
2. In DeepSeek Harness, open **Plugins** and choose **Add plugin**.
3. Select the folder `plugins/job-radar`, then repeat with `plugins/career-studio`.
4. Enable both plugins if they show as disabled, then restart the app.

### From the command line

```bash
git clone <this repository>
cd deepseek-harness-job-search

dsh plugin --profile desktop add link:"$PWD/plugins/job-radar"
dsh plugin --profile desktop add link:"$PWD/plugins/career-studio"
```

Replace `desktop` with `web` if you use `dsh web`. Then restart the app and check
**Plugins** to confirm both are enabled.

## Configuration

Each plugin needs to know where your CV folder is. Open your profile patch
(`~/.dsh/profiles/desktop/cordis.patch.yml` on the desktop app) and add:

```yaml
- insert:
    - id: career-studio
      name: "@ali/dsh-career-studio"
      config:
        root: "/home/you/job-search"
        maxRunMinutes: 15
    - id: job-radar
      name: "@ali/dsh-job-radar"
      config:
        root: "/home/you/job-search"
        maxRunMinutes: 10
        maxOffers: 12
```

Use an absolute path. If `root` is omitted, the plugin uses the Harness working
directory, which is usually not what you want.

| Option | Plugin | Default | Meaning |
| --- | --- | --- | --- |
| `root` | both | working directory | Folder that holds `CV_FR/` and `CV_EN/` |
| `maxRunMinutes` | both | `15` / `10` | Time limit for one background agent run |
| `maxOffers` | Job Radar | `12` | Maximum offers kept per search |
| `versionTag` | Career Studio | `dev` | Free label shown in the panel |

## Using Job Radar

1. Sidebar → **Veille emploi**.
2. Paste the address of a job site or careers page, or pick a shortcut. Add keywords, a
   location, the summary language and a period if you want.
3. Click **Chercher les offres**. The search runs in the background for 2 to 5 minutes;
   you can keep working.
4. Filter by period, score or **Nouvelles seulement**, then open an offer.
5. Click **Ajouter aux candidatures** to send it to Career Studio.

Scores are estimates from the model, not a hiring decision. Pages behind a login are not
bypassed: the plugin uses public pages and search results, and says so in its notes.

## Using Career Studio

1. Sidebar → **Candidatures**.
2. Add an offer manually, or send one over from Job Radar.
3. Pick a language, then click **Générer**. The agent reads your CVs and writes three
   files in `Applications/<Company>_<Title>/`: `cv.tex`, `cover-letter.tex` and
   `generation-notes.md`.
4. The plugin compiles them to PDF when a LaTeX engine is available.
5. Use **Actualiser l'offre** to check whether the offer is still open. The agent searches
   the web and records the verdict, deadline, changes and sources.
6. Update the status as you go: *À postuler*, *Postulé*, *Entretien*, *Offre reçue*…

## Where your data lives

| Path | Written by | Content |
| --- | --- | --- |
| `<root>/.job-radar/state.json` | Job Radar | Search history and seen offers |
| `<root>/.job-radar/runs/<id>/offers.json` | Job Radar | Offers from one search |
| `<root>/.career-studio/offers.json` | Career Studio | Applications, runs and history |
| `<root>/Applications/<Company>_<Title>/` | Career Studio | Generated CV, cover letter and notes |

Nothing leaves your machine except the model calls made through your configured provider.

## Troubleshooting

| Problem | Try |
| --- | --- |
| No sidebar entry after install | Open **Plugins**, enable the plugin, restart the app. |
| Nothing is generated, or the CV list is empty | Check `root` points to the folder that contains `CV_FR/` and `CV_EN/`, and that it is an absolute path. |
| “No LaTeX engine” | Install Tectonic (`brew install tectonic`) or `pdflatex`, then restart. |
| A search finds no offers | The site may block automated access. Try another job site, or check the search notes in the panel. |
| A run takes too long | It stops after `maxRunMinutes`; increase the value or try a smaller site. |
| A run shows *interrupted* | The app restarted during the run. Start it again. |

## Project structure

```
deepseek-harness-job-search/
├── plugins/
│   ├── career-studio/
│   │   ├── src/index.js      # host half: HTTP API, agents, LaTeX, storage
│   │   ├── lib/client.js     # browser half: sidebar entry and panel
│   │   ├── cordis.patch.yml  # plugin entry inserted into the profile
│   │   └── README.md
│   └── job-radar/
│       ├── src/index.js
│       ├── lib/client.js
│       ├── cordis.patch.yml
│       ├── docs/             # detail page and preview image
│       ├── locale/           # panel title and description
│       └── README.md
├── .github/workflows/ci.yml  # syntax check
├── LICENSE
└── README.md
```

Every plugin has two halves. The **host** half runs in the Harness process: it serves the
panel's HTTP API, stores data, spawns agents and compiles LaTeX. The **browser** half is
loaded by the Web UI: it draws the sidebar entry and the panel, and calls the host API.
There is no build step — both files are plain JavaScript, checked in as-is.

## Development

```bash
pnpm check     # syntax-check every entry point
```

Edit `lib/client.js` and reload the Harness page to see UI changes. Changes to
`src/index.js` need a plugin reload or an app restart.

## Related plugin

Scheduling is handled by a separate, already-public project:

- Source: <https://github.com/syncended/deepseek-harness-automations>
- npm: `@syncended/dsh-automations`

```bash
dsh plugin --profile desktop add @syncended/dsh-automations
```

It is not bundled here because it has its own repository, tests and release cycle.

## Credits

Created by Ali Harit. Released under the MIT license — see [LICENSE](LICENSE).
