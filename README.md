# project-dashboard

Private project tracking dashboard for Jalen ("Waiting on you" + project cards).
Static HTML/CSS/vanilla JS: `index.html`, `style.css`, `app.js`, and the data in `data/`.

> **This repo is private. Do not make it public, and do not enable GitHub Pages, until someone has reviewed everything in it, including `data/` and the git history.**

## Updating the data

The page only shows what is in these two files. Edit them, commit on a branch, and open a PR.

- `data/waiting.json`: the "Waiting on you" block.
  - `source`, `asOf` (ISO 8601 with offset, e.g. `2026-11-29T09:14:00-06:00`), `notes`
  - `items`: `{ "project", "urgency" ("Blocking now" or "Can wait"), "text", "note" }`
- `data/projects.json`: one card per entry in `projects`.
  - `name`, `owner`, `status` (`done`, `in progress`, `review`, `planning`, `paused`, `blocked`; leave it out for "No status yet"), `asOf`, `source`, `summary`, `next`, `link` (https only)
  - Optional: `legal` (`RED`/`YELLOW`/`GREEN`), `done` (list), `updates` (list)

A waiting item shows on a project's card and detail view when its `project` matches the card name exactly, or the part before ` / ` matches (e.g. `Pinch / Clutch-Cart` goes with `Pinch`).

Times are shown in Central Time. A card whose `asOf` is older than the time the page was opened is marked "Not live".

Never put account balances, financial figures, secrets/API keys, passwords, transcripts, or local file paths in the JSON. Use real data only; don't fill gaps with guesses.

## Viewing locally

The page loads the JSON with `fetch`, so it must be served over HTTP:

```
python3 -m http.server 8000
# open http://localhost:8000/
```
