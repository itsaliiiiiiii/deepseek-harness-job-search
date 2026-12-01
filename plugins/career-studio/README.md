# Career Studio — a “Candidatures” (applications) section for DeepSeek Harness

Adds a **Candidatures** panel to DeepSeek Harness that lets you:

- track every job offer (status, notes, next follow-up, history);
- generate a **CV** and a **cover letter** tailored to the offer, in **French or
  English**, starting from your existing CVs (`CV_FR/`, `CV_EN/`);
- **refresh the offer**: DeepSeek searches the web, checks whether the offer is still
  open, records the deadline and any change, with sources;
- recompile the generated `.tex` files to PDF in one click.

The panel UI is in French; the generated documents follow the language you pick.

## What it produces

```
Applications/
  Orange-Business_Developpeur-Fullstack-Java-JEE-Junior/
    cv.tex
    cv.pdf
    cover-letter.tex
    cover-letter.pdf
    generation-notes.md
    offer-update.json      (after “Actualiser l'offre”)
    offer-update.md
    photo.jpg
```

The `.tex` files reuse the look of your existing CVs (Computer Modern, small-caps blue
headings, rule, photo) because the agent is told to read one of your CVs and adapt it.
It is explicitly instructed not to invent facts: it reorders and rephrases only what is
in the CVs and cover letters you provide.

## What the agent is asked to do

The prompt is built in `promptGeneration()` in [`src/index.js`](src/index.js). In short:

1. read the `.tex` CVs in `CV_FR/` (or `CV_EN/`) and pick the variant closest to the
   offer (backend, fullstack, DevOps, QA, Java, .NET, Node.js…);
2. write exactly three files in the application folder: `cv.tex`, `cover-letter.tex`,
   `generation-notes.md`;
3. never add a fact that is not in the source CVs;
4. keep it ATS-friendly and one page per document;
5. compile with Tectonic to check the page count, then stop — the app recompiles the
   final PDFs itself.

## The “Refresh offer” button

Runs an agent with the `web_search` / `web_fetch` tools. It writes `offer-update.json`:

```json
{
  "verdict": "open | closed | unknown",
  "confidence": "high | medium | low",
  "deadline": "YYYY-MM-DD or null",
  "location": "...",
  "contract": "...",
  "summary": "2 to 4 sentences",
  "changes": ["..."],
  "sources": [{ "title": "...", "url": "https://..." }]
}
```

The **Veille de l'offre** tab shows the verdict, the changes and the sources.

## Configuration

In your profile patch, or in this package's `cordis.patch.yml`:

```yaml
- insert:
    - id: career-studio
      name: "@ali/dsh-career-studio"
      config:
        root: "/home/you/job-search"   # folder containing CV_FR/ and CV_EN/
        maxRunMinutes: 15
```

| Option | Default | Meaning |
| --- | --- | --- |
| `root` | process working directory | Folder holding `CV_FR/` and `CV_EN/`; `Applications/` and `.career-studio/` are created there |
| `maxRunMinutes` | `15` | Timeout for one generation or refresh run (1–60) |
| `versionTag` | `dev` | Free-form label shown in the panel |

## Storage

- Offers, runs and history: `<root>/.career-studio/offers.json`
- Tectonic cache: `<root>/.career-studio/tex-cache/`
- Generated files: `<root>/Applications/<Company>_<Title>/`

## LaTeX engine

The plugin looks for Tectonic, in this order:

1. `$DSH_TECTONIC`
2. `<package>/bin/tectonic` (for a locally vendored binary)
3. `~/.local/bin/tectonic`, `/opt/homebrew/bin/tectonic`, `/usr/local/bin/tectonic`
4. `tectonic` on `PATH`
5. `pdflatex` on `PATH`

Tectonic is the recommended engine. If neither is found, generation still works and only
the PDF buttons are disabled. During compilation the plugin rewrites
`expansion=true` to `expansion=false` in `microtype`, because XeTeX (Tectonic) does not
support font expansion.

## Installation

```bash
dsh plugin --profile desktop add link:/path/to/plugins/career-studio
```

Then restart DeepSeek Harness. See the [repository README](../../README.md) for the
expected folder layout and the shared configuration.

## Notes

- Runs use the default agent preset, the profile's default model and the
  `danger-full-access` permission preset, so they work unattended in the background.
- A run interrupted by a restart is marked `interrupted` the next time state is loaded.
- Very large CVs are passed as file paths, not inlined, so the agent reads only what it
  needs.
